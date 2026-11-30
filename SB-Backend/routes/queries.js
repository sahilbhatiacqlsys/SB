const express = require("express");
const pool = require("../db/pool");
const { getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

function formatQueryRow(q, messages = []) {
  const webStatus =
    q.status === "resolved"
      ? "Resolved"
      : q.reply || messages.some((m) => m.sender === "admin")
      ? "Replied by Admin"
      : "In Progress";

  return {
    id: q.id,
    customerId: q.customer_id,
    // Admin fields
    customerName: q.customer_name,
    customerEmail: q.customer_email || "",
    customerPhone: q.customer_phone || "",
    // Website fields
    name: q.customer_name,
    email: q.customer_email || "",
    phone: q.customer_phone || "",
    subject: q.subject,
    message: q.message,
    date: q.date_label || "",
    status: q.status,
    webStatus,
    priority: q.priority,
    category: q.category,
    orderId: q.order_id || "",
    reply: q.reply || "",
    messages: messages.map((m) => ({
      sender: m.sender,
      text: m.text,
      time: m.time_label || "Just now",
    })),
  };
}

// GET all queries (optional ?email= or ?customerId= or ?phone=)
router.get("/", async (req, res) => {
  try {
    const { email, customerId, phone } = req.query;
    let sql = `SELECT * FROM queries`;
    const params = [];

    if (customerId || email || phone) {
      const clauses = [];
      if (customerId) {
        clauses.push(`customer_id = ?`);
        params.push(customerId);
      }
      if (email) {
        clauses.push(`LOWER(customer_email) = LOWER(?)`);
        params.push(email);
      }
      if (phone) {
        const cleanDigits = phone.replace(/\D/g, "").slice(-10);
        if (cleanDigits) {
          clauses.push(`REPLACE(REPLACE(customer_phone, ' ', ''), '+91', '') LIKE ?`);
          params.push(`%${cleanDigits}`);
        }
      }
      if (clauses.length > 0) sql += ` WHERE ` + clauses.join(" OR ");
    }

    sql += ` ORDER BY created_at DESC`;
    const [queries] = await pool.query(sql, params);
    const [msgs] = await pool.query(`SELECT * FROM query_messages ORDER BY id ASC`);
    const msgMap = {};
    for (const m of msgs) {
      if (!msgMap[m.query_id]) msgMap[m.query_id] = [];
      msgMap[m.query_id].push(m);
    }

    res.json(queries.map((q) => formatQueryRow(q, msgMap[q.id] || [])));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST submit new query (Website)
router.post("/", async (req, res) => {
  try {
    const { customerId, name, email, phone, subject, message, orderId, category } = req.body;
    if (!message) return res.status(400).json({ error: "Message is required" });

    const id = `#QRY-${Math.floor(110 + Math.random() * 880)}`;
    const { webDateLabel } = getTodayFormatted();
    const finalSubject = subject || (message.length > 55 ? `${message.slice(0, 52)}...` : message);
    const timeLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    await pool.query(
      `INSERT INTO queries (id, customer_id, customer_name, customer_email, customer_phone, subject, message, date_label, status, priority, category, order_id, reply)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', 'medium', ?, ?, '')`,
      [id, customerId || null, name || "Guest User", email || "", phone || "", finalSubject, message, webDateLabel, category || "General Inquiry", orderId || ""]
    );

    await pool.query(
      `INSERT INTO query_messages (query_id, sender, text, time_label) VALUES (?, 'user', ?, ?)`,
      [id, message, timeLabel]
    );

    const [created] = await pool.query(`SELECT * FROM queries WHERE id = ?`, [id]);
    const [msgs] = await pool.query(`SELECT * FROM query_messages WHERE query_id = ?`, [id]);
    await logActivity("New Support Query", name || "Guest User", id, finalSubject, "queries");
    res.status(201).json(formatQueryRow(created[0], msgs));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST reply to query (Admin or Website follow-up)
router.post("/:id/reply", async (req, res) => {
  try {
    const queryId = decodeURIComponent(req.params.id);
    const [rows] = await pool.query(`SELECT * FROM queries WHERE id = ?`, [queryId]);
    if (rows.length === 0) return res.status(404).json({ error: "Query not found" });

    const { sender = "admin", text, status } = req.body;
    if (!text) return res.status(400).json({ error: "Reply text is required" });
    const timeLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

    await pool.query(
      `INSERT INTO query_messages (query_id, sender, text, time_label) VALUES (?, ?, ?, ?)`,
      [queryId, sender, text, timeLabel]
    );

    const nextStatus = status || (sender === "admin" ? "resolved" : "in_progress");
    if (sender === "admin") {
      await pool.query(`UPDATE queries SET reply = ?, status = ? WHERE id = ?`, [text, nextStatus, queryId]);
    } else {
      await pool.query(`UPDATE queries SET status = ? WHERE id = ?`, [nextStatus, queryId]);
    }

    const [updated] = await pool.query(`SELECT * FROM queries WHERE id = ?`, [queryId]);
    const [msgs] = await pool.query(`SELECT * FROM query_messages WHERE query_id = ? ORDER BY id ASC`, [queryId]);
    await logActivity(sender === "admin" ? "Query Replied" : "Customer Follow-up", sender === "admin" ? "Admin (John Doe)" : updated[0].customer_name, queryId, text.slice(0, 80), "queries");
    res.json(formatQueryRow(updated[0], msgs));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update status
router.put("/:id", async (req, res) => {
  try {
    const queryId = decodeURIComponent(req.params.id);
    const { status, priority } = req.body;
    await pool.query(
      `UPDATE queries SET status = COALESCE(?, status), priority = COALESCE(?, priority) WHERE id = ?`,
      [status || null, priority || null, queryId]
    );
    const [updated] = await pool.query(`SELECT * FROM queries WHERE id = ?`, [queryId]);
    if (updated.length === 0) return res.status(404).json({ error: "Query not found" });
    const [msgs] = await pool.query(`SELECT * FROM query_messages WHERE query_id = ? ORDER BY id ASC`, [queryId]);
    res.json(formatQueryRow(updated[0], msgs));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE query
router.delete("/:id", async (req, res) => {
  try {
    const queryId = decodeURIComponent(req.params.id);
    await pool.query(`DELETE FROM queries WHERE id = ?`, [queryId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
