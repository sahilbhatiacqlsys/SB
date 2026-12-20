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
      [
        title !== undefined ? title : null,
        slug !== undefined ? slug : null,
        status !== undefined ? status : null,
        summary !== undefined ? summary : null,
        content !== undefined ? content : null,
        nowLabel,
        req.params.id,
      ]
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

// Ensure targeting & click tracking columns exist on notifications
pool.query(`ALTER TABLE notifications ADD COLUMN target_user_ids TEXT NULL`).catch(() => {});
pool.query(`ALTER TABLE notifications ADD COLUMN click_count INT NOT NULL DEFAULT 0`).catch(() => {});
pool.query(`ALTER TABLE notifications ADD COLUMN clicked_user_ids TEXT NULL`).catch(() => {});

function parseTargetUserIds(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

// Notifications
router.get("/notifications", async (req, res) => {
  try {
    const { audience, userId, email } = req.query;
    const [rows] = await pool.query(`SELECT * FROM notifications ORDER BY created_at DESC`);
    const mapped = rows.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      target: n.target_audience,
      targetRoute: n.target_route,
      targetUserIds: parseTargetUserIds(n.target_user_ids),
      sentAt: n.sent_at,
      sentCount: Number(n.sent_count || 0),
      clickCount: Number(n.click_count || 0),
      openRate: n.open_rate,
      clickRate: n.click_rate,
      status: n.status,
    }));

    // When queried from the website, filter notifications strictly by recipient
    if (audience === "web") {
      const uid = String(req.query.userId || "").trim();
      const uidNorm = uid.replace(/^#/, "").toLowerCase();
      const uEmail = String(req.query.email || "").trim().toLowerCase();
      const uPhone = String(req.query.phone || "").replace(/\D/g, "").slice(-10);

      // Resolve all matching customer IDs/emails from the customers table
      const matchedIds = new Set();
      if (uid) matchedIds.add(uid.toLowerCase());
      if (uidNorm) matchedIds.add(uidNorm);
      if (uEmail) matchedIds.add(uEmail);

      if (uid || uEmail || uPhone) {
        const [custs] = await pool.query(`SELECT id, email, phone FROM customers`);
        for (const c of custs) {
          const cid = String(c.id || "").trim();
          const cidNorm = cid.replace(/^#/, "").toLowerCase();
          const cEmail = String(c.email || "").trim().toLowerCase();
          const cPhone = String(c.phone || "").replace(/\D/g, "").slice(-10);
          const isMe =
            (uid && cid.toLowerCase() === uid.toLowerCase()) ||
            (uidNorm && cidNorm === uidNorm) ||
            (uEmail && cEmail === uEmail) ||
            (uPhone && cPhone && cPhone === uPhone);
          if (isMe) {
            matchedIds.add(cid.toLowerCase());
            matchedIds.add(cidNorm);
            if (cEmail) matchedIds.add(cEmail);
          }
        }
      }

      const visible = mapped.filter((n) => {
        if ((n.status || "active").toLowerCase() === "inactive") return false; // Paused/inactive notifications are hidden on Website
        const isTargeted =
          n.targetUserIds.length > 0 || /^selected users/i.test(n.target || "");
        if (!isTargeted) return true; // Sent to All Users
        if (matchedIds.size === 0) return false; // Logged out -> hide targeted notifications
        return n.targetUserIds.some((tid) => {
          const val = String(tid || "").trim().toLowerCase();
          const valNorm = val.replace(/^#/, "");
          return matchedIds.has(val) || matchedIds.has(valNorm);
        });
      });
      return res.json(visible);
    }

    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/notifications", async (req, res) => {
  try {
    const { title, message, type, target, targetRoute, sentCount: requestedCount, targetUserIds } = req.body;
    if (!title || !message) return res.status(400).json({ error: "Title and message required" });
    const id = `NOTIF-${Math.floor(110 + Math.random() * 880)}`;
    const sentAt = `Today, ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    const targetLabel = target || "All Users";
    const normalizedIds = Array.isArray(targetUserIds)
      ? targetUserIds.map((x) => String(x)).filter(Boolean)
      : [];

    // Calculate real audience reach dynamically
    let dynamicCount = Number(requestedCount);
    if (!Number.isFinite(dynamicCount) || dynamicCount <= 0) {
      if (normalizedIds.length > 0) {
        dynamicCount = normalizedIds.length;
      } else {
        const selectedMatch = String(targetLabel).match(/\((\d+)\)/);
        if (selectedMatch) {
          dynamicCount = Number(selectedMatch[1]);
        } else {
          const [[custCnt]] = await pool.query(`SELECT COUNT(*) AS cnt FROM customers`);
          dynamicCount = Number(custCnt?.cnt || 0);
        }
      }
    }

    const storedIds = normalizedIds.length > 0 ? JSON.stringify(normalizedIds) : null;

    await pool.query(
      `INSERT INTO notifications (id, title, message, type, target_audience, target_route, target_user_ids, sent_at, sent_count, click_count, clicked_user_ids, open_rate, click_rate, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, '0.0%', '0.0%', 'active')`,
      [id, title, message, type || "promo", targetLabel, targetRoute || "/shop", storedIds, sentAt, dynamicCount]
    );
    await logActivity("Notification Sent", "Admin (John Doe)", title, `Broadcast to ${targetLabel} (${dynamicCount} ${dynamicCount === 1 ? "user" : "users"})`, "notifications");
    res.status(201).json({
      id,
      title,
      message,
      type: type || "promo",
      target: targetLabel,
      targetRoute: targetRoute || "/shop",
      targetUserIds: normalizedIds,
      sentAt,
      sentCount: dynamicCount,
      clickCount: 0,
      openRate: "0.0%",
      clickRate: "0.0%",
      status: "active",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Track real user click on a notification from the Website
router.post("/notifications/:id/click", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM notifications WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Notification not found" });
    const n = rows[0];

    const { userId, email, phone } = req.body || {};
    const clickKey = String(userId || email || phone || "guest").trim().toLowerCase();
    const existingKeys = parseTargetUserIds(n.clicked_user_ids).map((k) => k.toLowerCase());

    let nextClickCount = Number(n.click_count || 0);
    if (!existingKeys.includes(clickKey)) {
      existingKeys.push(clickKey);
      nextClickCount = existingKeys.length;
    }

    const totalTarget = Math.max(Number(n.sent_count || 0), 1);
    const ratePct = `${Math.min(100, (nextClickCount / totalTarget) * 100).toFixed(1)}%`;

    await pool.query(
      `UPDATE notifications SET click_count = ?, clicked_user_ids = ?, open_rate = ?, click_rate = ? WHERE id = ?`,
      [nextClickCount, JSON.stringify(existingKeys), ratePct, ratePct, req.params.id]
    );

    res.json({ success: true, id: req.params.id, clickCount: nextClickCount, openRate: ratePct, clickRate: ratePct });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/notifications/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM notifications WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Notification not found" });
    const n = rows[0];

    const { title, message, type, targetRoute, status } = req.body || {};
    const nextTitle = title !== undefined ? String(title).trim() : n.title;
    const nextMessage = message !== undefined ? String(message).trim() : n.message;
    const nextType = type !== undefined ? type : n.type;
    const nextRoute = targetRoute !== undefined ? String(targetRoute).trim() : n.target_route;
    const nextStatus = status !== undefined ? String(status).toLowerCase() : (n.status === "sent" ? "active" : n.status);

    await pool.query(
      `UPDATE notifications SET title = ?, message = ?, type = ?, target_route = ?, status = ? WHERE id = ?`,
      [nextTitle, nextMessage, nextType, nextRoute, nextStatus, req.params.id]
    );

    const [updatedRows] = await pool.query(`SELECT * FROM notifications WHERE id = ?`, [req.params.id]);
    const u = updatedRows[0];
    await logActivity("Notification Updated", "Admin (John Doe)", nextTitle, `Updated notification (${nextStatus})`, "notifications");
    res.json({
      id: u.id,
      title: u.title,
      message: u.message,
      type: u.type,
      target: u.target_audience,
      targetRoute: u.target_route,
      targetUserIds: parseTargetUserIds(u.target_user_ids),
      sentAt: u.sent_at,
      sentCount: Number(u.sent_count || 0),
      clickCount: Number(u.click_count || 0),
      openRate: u.open_rate,
      clickRate: u.click_rate,
      status: u.status,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete("/notifications/:id", async (req, res) => {
  try {
    const [result] = await pool.query(`DELETE FROM notifications WHERE id = ?`, [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: "Notification not found" });
    await logActivity("Notification Deleted", "Admin (John Doe)", req.params.id, `Removed notification ${req.params.id}`, "notifications");
    res.json({ success: true, id: req.params.id });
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
              COALESCE(SUM(CASE WHEN LOWER(status) NOT IN ('cancel', 'cancelled', 'refund', 'return') THEN amount ELSE 0 END), 0) AS revenue,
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
