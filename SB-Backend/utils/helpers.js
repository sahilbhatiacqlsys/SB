const pool = require("../db/pool");

function formatINR(num) {
  const n = Number(num) || 0;
  const sign = n < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
}

function formatDateDDMMYYYY(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return formatDateDDMMYYYY(new Date());
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatDateTimeDDMMYYYY(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return formatDateTimeDDMMYYYY(new Date());
  const datePart = formatDateDDMMYYYY(d);
  const timeStr = d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart}, ${timeStr}`;
}

function getTodayFormatted() {
  const d = new Date();
  const ddmm = formatDateDDMMYYYY(d);
  return {
    rawDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    dateLabel: ddmm,
    webDateLabel: ddmm,
  };
}

async function logActivity(action, actor = "Admin (John Doe)", target = "", details = "", category = "system") {
  try {
    await pool.query(
      `INSERT INTO activity_logs (action, actor, target, details, category) VALUES (?, ?, ?, ?, ?)`,
      [action, actor, target, details, category]
    );
  } catch (err) {
    console.error("Activity log error:", err.message);
  }
}

module.exports = { formatINR, formatDateDDMMYYYY, formatDateTimeDDMMYYYY, getTodayFormatted, logActivity };
