const express = require("express");
const pool = require("../db/pool");
const { formatINR, logActivity } = require("../utils/helpers");

const router = express.Router();

// CMS Pages
router.get("/cms", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM cms_pages ORDER BY id ASC`);
    res.json(
      rows.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        status: p.status,
        updatedAt: p.updated_at_label,
        icon: p.icon,
        summary: p.summary,
        content: p.content,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/cms/:id", async (req, res) => {
  try {
    const { title, slug, status, summary, content } = req.body;
    const nowLabel = `Today, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    await pool.query(
      `UPDATE cms_pages SET title = COALESCE(?, title), slug = COALESCE(?, slug), status = COALESCE(?, status), summary = COALESCE(?, summary), content = COALESCE(?, content), updated_at_label = ? WHERE id = ?`,
      [title || null, slug || null, status || null, summary || null, content || null, nowLabel, req.params.id]
    );
    const [updated] = await pool.query(`SELECT * FROM cms_pages WHERE id = ?`, [req.params.id]);
    if (updated.length === 0) return res.status(404).json({ error: "Page not found" });
    await logActivity("CMS Page Updated", "Admin (John Doe)", updated[0].title, `Published updates to /${updated[0].slug}`, "cms");
    res.json({
      id: updated[0].id,
      title: updated[0].title,
      slug: updated[0].slug,
      status: updated[0].status,
      updatedAt: updated[0].updated_at_label,
      icon: updated[0].icon,
      summary: updated[0].summary,
      content: updated[0].content,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Notifications
router.get("/notifications", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM notifications ORDER BY created_at DESC`);
    res.json(
      rows.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        target: n.target_audience,
        targetRoute: n.target_route,
        sentAt: n.sent_at,
        sentCount: n.sent_count,
        openRate: n.open_rate,
        clickRate: n.click_rate,
        status: n.status,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/notifications", async (req, res) => {
  try {
    const { title, message, type, target, targetRoute } = req.body;
    if (!title || !message) return res.status(400).json({ error: "Title and message required" });
    const id = `NOTIF-${Math.floor(110 + Math.random() * 880)}`;
    const sentAt = `Today, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    await pool.query(
      `INSERT INTO notifications (id, title, message, type, target_audience, target_route, sent_at, sent_count, open_rate, click_rate, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 1240, '72.0%', '28.5%', 'sent')`,
      [id, title, message, type || "promo", target || "All App Users", targetRoute || "/shop", sentAt]
    );
    await logActivity("Notification Sent", "Admin (John Doe)", title, `Broadcast to ${target || "All App Users"}`, "notifications");
    res.status(201).json({ id, title, message, type: type || "promo", target: target || "All App Users", targetRoute: targetRoute || "/shop", sentAt, sentCount: 1240, openRate: "72.0%", clickRate: "28.5%", status: "sent" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Activity Logs
router.get("/activity-logs", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 100`);
    res.json(
      rows.map((l) => ({
        id: l.id,
        action: l.action,
        actor: l.actor,
        target: l.target,
        details: l.details,
        category: l.category,
        timestamp: l.created_at,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/activity-logs", async (req, res) => {
  try {
    const { action, actor, target, details, category } = req.body;
    await logActivity(action || "Action", actor || "Admin", target || "", details || "", category || "system");
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard Summary Metrics
router.get("/dashboard/stats", async (req, res) => {
  try {
    const [[prodCount]] = await pool.query(`SELECT COUNT(*) AS cnt FROM products`);
    const [[ordStats]] = await pool.query(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(amount), 0) AS revenue,
              SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
              SUM(CASE WHEN status IN ('new', 'order placed', 'confirmed', 'packed', 'shipped', 'out of delivery') THEN 1 ELSE 0 END) AS inprogress,
              SUM(CASE WHEN status = 'cancel' THEN 1 ELSE 0 END) AS cancelled
       FROM orders`
    );
    const [[custStats]] = await pool.query(
      `SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active FROM customers`
    );
    const [[couponStats]] = await pool.query(
      `SELECT COUNT(*) AS active FROM coupons WHERE status = 'active'`
    );

    res.json({
      totalProducts: prodCount.cnt,
      totalRevenue: formatINR(ordStats.revenue),
      numericRevenue: Number(ordStats.revenue),
      totalOrders: ordStats.total,
      deliveredOrders: ordStats.delivered || 0,
      inProgressOrders: ordStats.inprogress || 0,
      cancelledOrders: ordStats.cancelled || 0,
      totalCustomers: custStats.total,
      activeCustomers: custStats.active || 0,
      activeCoupons: couponStats.active || 0,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
