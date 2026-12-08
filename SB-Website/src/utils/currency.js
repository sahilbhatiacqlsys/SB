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
 * Format a numeric value as INR currency, omitting ".00" when fractional part is zero
 * (e.g. "₹18", "₹18.50").
 */
export function formatINR(value) {
  const num = typeof value === "number" ? value : Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  const safe = Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
  const absFormatted = formatIndianNumber(Math.abs(safe));
  return safe < 0 ? `-₹${absFormatted}` : `₹${absFormatted}`;
}

/**
 * Format a numeric value to Indian locale with up to 2 decimal places (without ₹ symbol),
 * omitting ".00" when fractional part is zero.
 */
export function formatAmountNumber(value) {
  const num = typeof value === "number" ? value : Number(String(value ?? "").replace(/[^0-9.-]/g, ""));
  return formatIndianNumber(num);
}
