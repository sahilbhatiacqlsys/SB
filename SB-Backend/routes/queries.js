const express = require("express");
const pool = require("../db/pool");
const { formatDateTimeDDMMYYYY, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

// Ensure attachments column exists on query_messages
pool.query(`ALTER TABLE query_messages ADD COLUMN attachments LONGTEXT NULL`).catch(() => {});

function parseAttachments(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatQueryRow(q, messages = []) {
  const webStatus =
    q.status === "resolved"
      ? "Resolved"
      : q.status === "in_progress"
      ? "In Progress"
      : "New";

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
    date: q.created_at ? formatDateTimeDDMMYYYY(q.created_at) : (q.date_label || ""),
    status: q.status,
    webStatus,
    priority: q.priority,
    category: q.category,
    orderId: q.order_id || "",
    reply: q.reply || "",
    messages: messages.map((m) => ({
      sender: m.sender,
      text: m.text,
      time: m.created_at ? formatDateTimeDDMMYYYY(m.created_at) : (m.time_label || "Just now"),
      attachments: parseAttachments(m.attachments),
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
    const { customerId, guestId, name, email, phone, subject, message, orderId, category, attachments } = req.body;
    const safeAttachments = Array.isArray(attachments) ? attachments : [];
    if (!message && safeAttachments.length === 0) return res.status(400).json({ error: "Message or attachment is required" });

    const id = `#QRY-${Math.floor(110 + Math.random() * 880)}`;
    const { webDateLabel } = getTodayFormatted();
    const finalSubject = subject || (message.length > 55 ? `${message.slice(0, 52)}...` : message);
    const timeLabel = formatDateTimeDDMMYYYY();

    await pool.query(
      `INSERT INTO queries (id, customer_id, guest_id, customer_name, customer_email, customer_phone, subject, message, date_label, status, priority, category, order_id, reply)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', 'medium', ?, ?, '')`,
      [id, customerId || null, guestId || null, name || "Guest User", email || "", phone || "", finalSubject, message, webDateLabel, category || "General Inquiry", orderId || ""]
    );

    await pool.query(
      `INSERT INTO query_messages (query_id, sender, text, time_label, attachments) VALUES (?, 'user', ?, ?, ?)`,
      [id, message || "", timeLabel, safeAttachments.length ? JSON.stringify(safeAttachments) : null]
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

    const { sender = "admin", text, status, attachments } = req.body;
    const safeAttachments = Array.isArray(attachments) ? attachments : [];
    if (!text && safeAttachments.length === 0) return res.status(400).json({ error: "Reply text or attachment is required" });
    const timeLabel = formatDateTimeDDMMYYYY();

    await pool.query(
      `INSERT INTO query_messages (query_id, sender, text, time_label, attachments) VALUES (?, ?, ?, ?, ?)`,
      [queryId, sender, text || "", timeLabel, safeAttachments.length ? JSON.stringify(safeAttachments) : null]
    );

    const nextStatus = sender === "admin" ? (status || "in_progress") : "in_progress";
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
