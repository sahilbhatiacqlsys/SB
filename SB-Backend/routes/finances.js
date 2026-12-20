const express = require("express");
const pool = require("../db/pool");
const { formatINR, formatDateTimeDDMMYYYY, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

// GET all finance transactions
router.get("/finances", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM finance_transactions ORDER BY raw_date DESC, created_at DESC`);
    const formatLocalYMD = (val) => {
      const d = val instanceof Date ? val : new Date(val);
      if (Number.isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    res.json(
      rows.map((t) => {
        const amt = Number(t.amount);
        const fee = Number(t.fee);
        const net = Number(t.net);
        return {
          id: t.id,
          date: t.created_at ? formatDateTimeDDMMYYYY(t.created_at) : t.date_label,
          rawDate: t.raw_date ? formatLocalYMD(t.raw_date) : "",
          type: t.type,
          title: t.title,
          amount: amt >= 0 ? `+${formatINR(amt)}` : formatINR(amt),
          fee: fee === 0 ? "₹0" : formatINR(fee),
          net: formatINR(net),
          status: t.status,
          channel: t.channel,
        };
      })
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET configured gateway fee (% or ₹)
router.get("/finances/gateway-fee", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT setting_value FROM app_settings WHERE setting_key = 'gatewayFee' LIMIT 1`
    );
    if (rows.length === 0 || rows[0].setting_value == null) {
      return res.json({ type: "percent", value: 2 });
    }
    const parsed = JSON.parse(rows[0].setting_value);
    res.json({
      type: parsed?.type === "amount" ? "amount" : "percent",
      value: Math.max(0, Number(parsed?.value ?? 2) || 0),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT save gateway fee (% or ₹) and recalculate existing non-COD Sale transactions
router.put("/finances/gateway-fee", async (req, res) => {
  try {
    const { type, value } = req.body || {};
    const gfType = type === "amount" ? "amount" : type === "percent" ? "percent" : null;
    if (!gfType) {
      return res.status(400).json({ error: "Please select either Percent (%) or Rupees (₹)" });
    }
    if (value === "" || value === null || value === undefined) {
      return res.status(400).json({ error: `Please enter gateway fee in ${gfType === "percent" ? "%" : "₹"}` });
    }
    const rawVal = Number(value);
    if (!Number.isFinite(rawVal) || rawVal < 0) {
      return res.status(400).json({ error: "Gateway fee must be a valid non-negative number" });
    }
    if (gfType === "percent" && rawVal > 100) {
      return res.status(400).json({ error: "Percentage fee cannot exceed 100%" });
    }

    const payload = { type: gfType, value: rawVal };
    await pool.query(
      `INSERT INTO app_settings (setting_key, setting_value)
       VALUES ('gatewayFee', ?)
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [JSON.stringify(payload)]
    );

    // Recalculate existing non-COD Sale transactions
    const [sales] = await pool.query(
      `SELECT id, amount, channel, status FROM finance_transactions WHERE type = 'Sale'`
    );
    for (const t of sales) {
      const ch = String(t.channel || "").toLowerCase();
      const st = String(t.status || "").toLowerCase();
      if (ch.includes("cod") || st === "cancelled" || st === "cancel") continue;
      const amt = Number(t.amount) || 0;
      const fee = gfType === "amount"
        ? Math.round(Math.min(Math.max(0, amt), rawVal))
        : Math.round(Math.max(0, amt) * (rawVal / 100));
      const net = amt - fee;
      await pool.query(
        `UPDATE finance_transactions SET fee = ?, net = ? WHERE id = ?`,
        [-fee, net, t.id]
      );
    }

    await logActivity(
      "Gateway Fee Updated",
      "Admin",
      "gatewayFee",
      gfType === "percent" ? `Set to ${rawVal}%` : `Set to ₹${rawVal}`,
      "finances"
    );

    res.json({ success: true, ...payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add finance transaction
router.post("/finances", async (req, res) => {
  try {
    const { type, title, amount, fee, channel, status } = req.body;
    const id = `TXN-${Math.floor(9100 + Math.random() * 899)}`;
    const { rawDate } = getTodayFormatted();
    const dateLabel = formatDateTimeDDMMYYYY();
    const numAmt = Number(amount) || 0;
    const numFee = Number(fee) || 0;
    const numNet = numAmt + numFee;

    await pool.query(
      `INSERT INTO finance_transactions (id, date_label, raw_date, type, title, amount, fee, net, status, channel)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, dateLabel, rawDate, type || "Expense", title || "Manual Entry", numAmt, numFee, numNet, status || "completed", channel || "Bank Transfer"]
    );

    await logActivity("Finance Entry Added", "Admin (John Doe)", id, `${type}: ${title}`, "finances");
    res.status(201).json({ id, date: dateLabel, rawDate, type, title, amount: formatINR(numAmt), fee: formatINR(numFee), net: formatINR(numNet), status: status || "completed", channel: channel || "Bank Transfer" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all Khatabook entries
router.get("/khatabook", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM khatabook_transactions ORDER BY raw_date DESC, created_at DESC`);
    const formatLocalYMD = (val) => {
      const d = val instanceof Date ? val : new Date(val);
      if (Number.isNaN(d.getTime())) return "";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    res.json(
      rows.map((k) => ({
        id: k.id,
        date: k.created_at ? formatDateTimeDDMMYYYY(k.created_at) : k.date_label,
        rawDate: k.raw_date ? formatLocalYMD(k.raw_date) : "",
        type: k.type,
        amount: Number(k.amount),
        note: k.note || "",
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add Khatabook entry
router.post("/khatabook", async (req, res) => {
  try {
    const { type, amount, note } = req.body;
    if (!type || !amount) return res.status(400).json({ error: "Type and amount are required" });

    const id = `KB-${Math.floor(200 + Math.random() * 799)}`;
    const { rawDate } = getTodayFormatted();
    const dateLabel = formatDateTimeDDMMYYYY();

    await pool.query(
      `INSERT INTO khatabook_transactions (id, date_label, raw_date, type, amount, note) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, dateLabel, rawDate, type, Number(amount), note || ""]
    );

    await logActivity("Khatabook Entry Added", "Admin (John Doe)", id, `${type === "got" ? "You Got" : "You Give"} ${formatINR(amount)}`, "khatabook");
    res.status(201).json({ id, date: dateLabel, rawDate, type, amount: Number(amount), note: note || "" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE Khatabook entry
router.delete("/khatabook/:id", async (req, res) => {
  try {
    await pool.query(`DELETE FROM khatabook_transactions WHERE id = ?`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
