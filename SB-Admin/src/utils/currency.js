function formatIndianNumber(num) {
  const safe = Number.isFinite(num) ? num : 0;
  const rounded = Math.round(safe * 100) / 100;
  const hasDecimals = Math.round((Math.abs(rounded) % 1) * 100) !== 0;
  return rounded.toLocaleString("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
}

/**
 * Format a numeric value (or numeric string) to Indian locale with up to 2 decimal places.
 * Omits ".00" when the fractional part is zero (e.g. "1,234", "1,234.50").
 */
export function formatAmountNumber(value) {
  const num = typeof value === "number" ? value : Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return formatIndianNumber(num);
}

/**
 * Format a numeric value as INR currency, omitting ".00" when fractional part is zero
 * (e.g. "₹18", "₹18.50", "-₹18.50").
 */
export function formatINR(value, { showPlus = false } = {}) {
  const num = typeof value === "number" ? value : Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  const safe = Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
  const absFormatted = formatIndianNumber(Math.abs(safe));
  if (safe < 0) return `-₹${absFormatted}`;
  if (showPlus && safe > 0) return `+₹${absFormatted}`;
  return `₹${absFormatted}`;
}

/**
 * Normalize an existing currency string (like "₹8,450.00", "+₹8,450", "-₹12,200.5", "Sell Price ₹9,999.00")
 * so every ₹ amount inside it omits ".00" when whole and shows 2 decimals otherwise.
 */
export function formatCurrencyString(str) {
  if (str === null || str === undefined) return "₹0";
  const text = String(str).trim();
  if (!text) return "₹0";
  return text
    .replace(/([+-]?)₹\s*([0-9,]+(?:\.[0-9]+)?)/g, (_, sign, numStr) => {
      const num = Number(numStr.replace(/,/g, ""));
      if (!Number.isFinite(num)) return `${sign}₹0`;
      return `${sign}₹${formatIndianNumber(num)}`;
    })
    .replace(/([A-Za-z0-9])(₹)/g, "$1 $2");
}

/**
 * Sanitize user input in an amount/decimal text field so only digits, at most one '.',
 * and at most 2 digits after '.' can be entered.
 */
export function sanitizeDecimalInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^0-9.]/g, "");
  const dotIdx = cleaned.indexOf(".");
  if (dotIdx === -1) return cleaned;
  const intPart = cleaned.slice(0, dotIdx);
  const decPart = cleaned.slice(dotIdx + 1).replace(/\./g, "").slice(0, 2);
  return `${intPart}.${decPart}`;
}

/**
 * Format a decimal input string on blur: up to 2 decimal places, omitting ".00" when whole
 * (e.g. "18.00" -> "18", "18.5" -> "18.50"). Returns "" if empty or invalid.
 */
export function formatDecimalOnBlur(raw) {
  const cleaned = sanitizeDecimalInput(raw);
  if (!cleaned || cleaned === ".") return "";
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return "";
  const rounded = Math.round(num * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
