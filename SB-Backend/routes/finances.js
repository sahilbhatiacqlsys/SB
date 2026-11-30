const express = require("express");
const pool = require("../db/pool");
const { formatINR, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

// GET all finance transactions
router.get("/finances", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM finance_transactions ORDER BY raw_date DESC, created_at DESC`);
    res.json(
      rows.map((t) => {
        const amt = Number(t.amount);
        const fee = Number(t.fee);
        const net = Number(t.net);
        return {
          id: t.id,
          date: t.date_label,
          rawDate: t.raw_date ? new Date(t.raw_date).toISOString().split("T")[0] : "",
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

// POST add finance transaction
router.post("/finances", async (req, res) => {
  try {
    const { type, title, amount, fee, channel, status } = req.body;
    const id = `TXN-${Math.floor(9100 + Math.random() * 899)}`;
    const { rawDate, dateLabel } = getTodayFormatted();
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
    res.json(
      rows.map((k) => ({
        id: k.id,
        date: k.date_label,
        rawDate: k.raw_date ? new Date(k.raw_date).toISOString().split("T")[0] : "",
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
    const { rawDate, dateLabel } = getTodayFormatted();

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
