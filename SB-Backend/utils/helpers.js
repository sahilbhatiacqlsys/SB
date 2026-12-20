const pool = require("../db/pool");

function formatINR(num) {
  const n = Number(num) || 0;
  const sign = n < 0 ? "-" : "";
  return `${sign}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;
}

function getTodayFormatted() {
  const d = new Date();
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dd = String(d.getDate()).padStart(2, "0");
  return {
    rawDate: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    dateLabel: `${dd} ${months[d.getMonth()]}, ${d.getFullYear()}`,
    webDateLabel: `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`,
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

module.exports = { formatINR, getTodayFormatted, logActivity };
