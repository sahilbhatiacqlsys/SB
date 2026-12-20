const express = require("express");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { getJwtSecret, requireAdmin } = require("../middleware/auth");

const router = express.Router();

// In-memory live presence tracker (does not pollute website_events visit counts)
const ONLINE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const livePresenceById = new Map(); // userId -> lastSeenMs
const livePresenceByEmail = new Map(); // emailLower -> lastSeenMs
const loggedOutAtById = new Map(); // userId -> logoutMs
const loggedOutAtByEmail = new Map(); // emailLower -> logoutMs

// Cached trackingPageEnabled flag synced with app_settings
let trackingEnabledCache = null;
let trackingCacheAt = 0;
const TRACKING_CACHE_TTL_MS = 5000;

async function isTrackingEnabled() {
  const now = Date.now();
  if (trackingEnabledCache !== null && now - trackingCacheAt < TRACKING_CACHE_TTL_MS) {
    return trackingEnabledCache;
  }
  try {
    const [rows] = await pool.query(
      `SELECT setting_value FROM app_settings WHERE setting_key = 'trackingPageEnabled' LIMIT 1`
    );
    if (rows.length === 0 || rows[0].setting_value == null) {
      trackingEnabledCache = true;
    } else {
      trackingEnabledCache = Boolean(JSON.parse(rows[0].setting_value));
    }
  } catch {
    trackingEnabledCache = true;
  }
  trackingCacheAt = now;
  return trackingEnabledCache;
}

function setTrackingEnabledState(enabled) {
  const next = Boolean(enabled);
  trackingEnabledCache = next;
  trackingCacheAt = Date.now();
  if (!next) {
    livePresenceById.clear();
    livePresenceByEmail.clear();
  }
  broadcastAnalyticsUpdate({
    type: "trackingStatus",
    trackingEnabled: next,
    onlineCount: next ? getOnlineCount() : 0,
  });
}

// Active Admin SSE clients for real-time live tracking updates
const sseClients = new Set();

function broadcastAnalyticsUpdate(payload = { type: "refresh" }) {
  const data = JSON.stringify({ ...payload, ts: Date.now() });
  for (const res of sseClients) {
    try {
      res.write(`event: update\ndata: ${data}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

function recordPresence(userId, userEmail) {
  const now = Date.now();
  let changed = false;
  if (userId) {
    const id = String(userId).trim();
    if (!livePresenceById.has(id)) changed = true;
    livePresenceById.set(id, now);
    loggedOutAtById.delete(id);
  }
  if (userEmail) {
    const em = String(userEmail).trim().toLowerCase();
    if (!livePresenceByEmail.has(em)) changed = true;
    livePresenceByEmail.set(em, now);
    loggedOutAtByEmail.delete(em);
  }
  if (changed) {
    broadcastAnalyticsUpdate({ type: "presence", onlineCount: getOnlineCount() });
  }
}

function clearPresence(userId, userEmail) {
  const now = Date.now();
  if (userId) {
    const id = String(userId).trim();
    livePresenceById.delete(id);
    loggedOutAtById.set(id, now);
  }
  if (userEmail) {
    const em = String(userEmail).trim().toLowerCase();
    livePresenceByEmail.delete(em);
    loggedOutAtByEmail.set(em, now);
  }
  broadcastAnalyticsUpdate({ type: "presence", onlineCount: getOnlineCount() });
}

function isLoggedOutSince(userId, userEmail, eventMs) {
  if (userId && loggedOutAtById.has(userId) && eventMs <= loggedOutAtById.get(userId)) {
    return true;
  }
  if (userEmail) {
    const em = String(userEmail).toLowerCase();
    if (loggedOutAtByEmail.has(em) && eventMs <= loggedOutAtByEmail.get(em)) {
      return true;
    }
  }
  return false;
}

function getOnlineCustomerKeys() {
  const cutoff = Date.now() - ONLINE_TTL_MS;
  const onlineIds = new Set();
  const onlineEmails = new Set();
  for (const [id, ts] of livePresenceById.entries()) {
    if (ts >= cutoff) onlineIds.add(id);
    else livePresenceById.delete(id);
  }
  for (const [email, ts] of livePresenceByEmail.entries()) {
    if (ts >= cutoff) onlineEmails.add(email);
    else livePresenceByEmail.delete(email);
  }
  return { onlineIds, onlineEmails };
}

function getOnlineCount() {
  const { onlineIds, onlineEmails } = getOnlineCustomerKeys();
  return Math.max(onlineIds.size, onlineEmails.size);
}

// Ensure website_events table and order columns exist + backfill past orders once
const ensureEventsSchema = (() => {
  let promise = null;
  return () => {
    if (!promise) {
      promise = (async () => {
        await pool.query(
          `CREATE TABLE IF NOT EXISTS website_events (
            id INT AUTO_INCREMENT PRIMARY KEY,
            event_type VARCHAR(32) NOT NULL,
            user_id VARCHAR(64) NULL,
            user_name VARCHAR(150) NULL,
            user_email VARCHAR(190) NULL,
            user_phone VARCHAR(40) NULL,
            page_path VARCHAR(255) NULL,
            order_id VARCHAR(64) NULL,
            order_amount DECIMAL(12,2) NULL,
            order_items TEXT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )`
        );
        await pool.query(`ALTER TABLE website_events ADD COLUMN order_id VARCHAR(64) NULL`).catch(() => {});
        await pool.query(`ALTER TABLE website_events ADD COLUMN order_amount DECIMAL(12,2) NULL`).catch(() => {});
        await pool.query(`ALTER TABLE website_events ADD COLUMN order_items TEXT NULL`).catch(() => {});
        await pool.query(`ALTER TABLE website_events ADD COLUMN visitor_id VARCHAR(100) NULL`).catch(() => {});

        // One-time backfill of existing orders only when tracking is enabled and not already backfilled
        try {
          const [flagRows] = await pool.query(
            `SELECT setting_value FROM app_settings WHERE setting_key = 'website_events_backfilled' LIMIT 1`
          );
          const alreadyBackfilled = flagRows.length > 0;
          const trackingOn = await isTrackingEnabled();
          if (!alreadyBackfilled && trackingOn) {
            await pool.query(
              `INSERT INTO website_events (event_type, user_id, user_name, user_email, user_phone, page_path, order_id, order_amount, order_items, created_at)
               SELECT
                 'order',
                 o.customer_id,
                 COALESCE(NULLIF(o.customer_name, ''), 'Guest Customer'),
                 o.email,
                 o.phone,
                 '/checkout',
                 o.id,
                 o.amount,
                 o.items_summary,
                 COALESCE(o.created_at, NOW())
               FROM orders o
               WHERE NOT EXISTS (
                 SELECT 1 FROM website_events e
                 WHERE e.event_type = 'order' AND e.order_id = o.id
               )`
            );
            await pool.query(
              `INSERT INTO app_settings (setting_key, setting_value)
               VALUES ('website_events_backfilled', 'true')
               ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`
            );
          }
        } catch {
          // ignore if orders/app_settings table doesn't exist yet on fresh install
        }
      })();
    }
    return promise;
  };
})();
ensureEventsSchema().catch(() => {});

// Reusable helper for logging any website event and broadcasting live to Admin
async function logAnalyticsEvent({
  eventType = "visit",
  userId = null,
  userName = null,
  userEmail = null,
  userPhone = null,
  visitorId = null,
  pagePath = "/",
  orderId = null,
  orderAmount = null,
  orderItems = null,
}) {
  await ensureEventsSchema();
  const validTypes = ["visit", "signup", "login", "order", "cart"];
  const type = String(eventType || "visit").toLowerCase();
  if (!validTypes.includes(type)) {
    throw new Error("Invalid eventType");
  }

  // Stop all tracking & DB writes immediately when Website Tracking is OFF in Page Settings
  if (!(await isTrackingEnabled())) {
    return null;
  }

  recordPresence(userId, userEmail);

  const cleanUserId = userId ? String(userId).trim() : null;
  const cleanEmail = userEmail ? String(userEmail).trim() : null;
  const cleanPhone = userPhone ? String(userPhone).trim() : null;
  const cleanVisitorId = visitorId ? String(visitorId).trim().slice(0, 100) : null;

  // Same guest/user visiting again on the SAME day is counted only ONCE
  if (type === "visit") {
    const matchClauses = [];
    const matchParams = [];
    if (cleanUserId) {
      matchClauses.push(`user_id = ?`);
      matchParams.push(cleanUserId);
    }
    if (cleanEmail) {
      matchClauses.push(`LOWER(user_email) = LOWER(?)`);
      matchParams.push(cleanEmail);
    }
    if (cleanPhone) {
      matchClauses.push(`user_phone = ?`);
      matchParams.push(cleanPhone);
    }
    if (cleanVisitorId) {
      matchClauses.push(`visitor_id = ?`);
      matchParams.push(cleanVisitorId);
    }
    if (matchClauses.length > 0) {
      const [existing] = await pool.query(
        `SELECT id FROM website_events
         WHERE event_type = 'visit'
           AND DATE(created_at) = CURDATE()
           AND (${matchClauses.join(" OR ")})
         LIMIT 1`,
        matchParams
      );
      if (existing.length > 0) {
        return { id: existing[0].id, deduplicated: true, eventType: "visit" };
      }
    }
  }

  const [result] = await pool.query(
    `INSERT INTO website_events (event_type, user_id, user_name, user_email, user_phone, visitor_id, page_path, order_id, order_amount, order_items)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      type,
      cleanUserId,
      userName ? String(userName).trim() : null,
      cleanEmail,
      cleanPhone,
      cleanVisitorId,
      pagePath ? String(pagePath).slice(0, 255) : "/",
      orderId ? String(orderId).trim() : null,
      orderAmount !== null && orderAmount !== undefined ? Number(orderAmount) || 0 : null,
      orderItems ? String(orderItems).slice(0, 2000) : null,
    ]
  );

  const eventObj = {
    id: result.insertId,
    eventType: type,
    userId: userId ? String(userId).trim() : "",
    userName: userName ? String(userName).trim() : "Guest Visitor",
    userEmail: userEmail ? String(userEmail).trim() : "",
    userPhone: userPhone ? String(userPhone).trim() : "",
    pagePath: pagePath ? String(pagePath).slice(0, 255) : "/",
    orderId: orderId ? String(orderId).trim() : "",
    orderAmount: orderAmount !== null && orderAmount !== undefined ? Number(orderAmount) || 0 : null,
    orderItems: orderItems ? String(orderItems).slice(0, 2000) : "",
    createdAt: new Date().toISOString(),
  };

  broadcastAnalyticsUpdate({
    type: "event",
    event: eventObj,
    onlineCount: getOnlineCount(),
  });

  return eventObj;
}

// POST lightweight presence heartbeat from active Website tabs
router.post("/heartbeat", async (req, res) => {
  if (!(await isTrackingEnabled())) {
    return res.json({ ok: true, tracked: false });
  }
  const { userId, userEmail } = req.body || {};
  if (userId || userEmail) {
    recordPresence(userId, userEmail);
  }
  res.json({ ok: true, tracked: true });
});

// POST log a website event (visit | signup | login | order)
router.post("/event", async (req, res) => {
  try {
    const {
      eventType,
      userId,
      userName,
      userEmail,
      userPhone,
      visitorId,
      pagePath,
      orderId,
      orderAmount,
      orderItems,
    } = req.body || {};
    const validTypes = ["visit", "signup", "login", "order", "cart"];
    const type = String(eventType || "visit").toLowerCase();
    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: "Invalid eventType" });
    }

    const ev = await logAnalyticsEvent({
      eventType: type,
      userId,
      userName,
      userEmail,
      userPhone,
      visitorId: visitorId || req.ip || null,
      pagePath,
      orderId,
      orderAmount,
      orderItems,
    });

    if (!ev) {
      return res.json({ success: true, tracked: false, disabled: true });
    }

    res.status(ev.deduplicated ? 200 : 201).json({
      success: true,
      tracked: !ev.deduplicated,
      deduplicated: Boolean(ev.deduplicated),
      id: ev.id,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET real-time Server-Sent Events (SSE) stream for Admin Website Tracking
router.get("/stream", (req, res) => {
  const authHeader = req.headers.authorization || "";
  const headerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  const queryToken = String(req.query.token || "").trim();
  const token = headerToken || queryToken;

  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    jwt.verify(token, getJwtSecret());
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") res.flushHeaders();

  sseClients.add(res);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, onlineCount: getOnlineCount(), ts: Date.now() })}\n\n`);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: ping ${Date.now()}\n\n`);
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(res);
    }
  }, 20000);

  req.on("close", () => {
    clearInterval(keepAlive);
    sseClients.delete(res);
  });
});

// GET analytics summary & event log for Admin (protected)
router.get("/summary", requireAdmin, async (req, res) => {
  try {
    await ensureEventsSchema();
    const { type = "all", range = "1month", startDate, endDate } = req.query;

    const uniqueVisitExpr = `COUNT(DISTINCT CASE WHEN event_type = 'visit' THEN CONCAT(DATE(created_at), '|', COALESCE(NULLIF(user_id,''), NULLIF(LOWER(user_email),''), NULLIF(user_phone,''), NULLIF(visitor_id,''), CONCAT('guest-', id))) END)`;

    const [[todayRow]] = await pool.query(
      `SELECT
        ${uniqueVisitExpr} AS visits,
        SUM(CASE WHEN event_type = 'signup' THEN 1 ELSE 0 END) AS signups,
        SUM(CASE WHEN event_type = 'login' THEN 1 ELSE 0 END) AS logins,
        SUM(CASE WHEN event_type = 'order' THEN 1 ELSE 0 END) AS orders,
        ${uniqueVisitExpr} AS uniqueVisitors
       FROM website_events
       WHERE DATE(created_at) = CURDATE()`
    );

    const [[allRow]] = await pool.query(
      `SELECT
        ${uniqueVisitExpr} AS visits,
        SUM(CASE WHEN event_type = 'signup' THEN 1 ELSE 0 END) AS signups,
        SUM(CASE WHEN event_type = 'login' THEN 1 ELSE 0 END) AS logins,
        SUM(CASE WHEN event_type = 'order' THEN 1 ELSE 0 END) AS orders
       FROM website_events`
    );

    const dateClauses = [];
    const dateParams = [];
    const rangeDaysMap = {
      "7days": 7,
      "7d": 7,
      "14days": 14,
      "1month": 30,
      "30d": 30,
      "3months": 90,
      "6months": 180,
      "1year": 365,
      "2years": 730,
      "3years": 1095,
    };

    if (range === "today") {
      dateClauses.push(`DATE(created_at) = CURDATE()`);
    } else if (range === "custom" && startDate && endDate) {
      dateClauses.push(`DATE(created_at) >= ? AND DATE(created_at) <= ?`);
      dateParams.push(String(startDate), String(endDate));
    } else if (rangeDaysMap[range]) {
      dateClauses.push(`created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`);
      dateParams.push(rangeDaysMap[range]);
    }

    // Filtered summary stats for the selected date range
    let statsSql = `SELECT
        ${uniqueVisitExpr} AS visits,
        SUM(CASE WHEN event_type = 'signup' THEN 1 ELSE 0 END) AS signups,
        SUM(CASE WHEN event_type = 'login' THEN 1 ELSE 0 END) AS logins,
        SUM(CASE WHEN event_type = 'order' THEN 1 ELSE 0 END) AS orders,
        ${uniqueVisitExpr} AS uniqueVisitors
       FROM website_events`;
    if (dateClauses.length > 0) statsSql += ` WHERE ` + dateClauses.join(" AND ");
    const [[filteredRow]] = await pool.query(statsSql, dateParams);

    const clauses = [...dateClauses];
    const params = [...dateParams];

    if (["visit", "signup", "login", "order", "cart"].includes(String(type).toLowerCase())) {
      clauses.push(`event_type = ?`);
      params.push(String(type).toLowerCase());
    }

    let sql = `SELECT * FROM website_events`;
    if (clauses.length > 0) sql += ` WHERE ` + clauses.join(" AND ");
    sql += ` ORDER BY created_at DESC, id DESC LIMIT 300`;

    const [events] = await pool.query(sql, params);

    const trackingEnabled = await isTrackingEnabled();
    res.json({
      trackingEnabled,
      onlineCount: trackingEnabled ? getOnlineCount() : 0,
      filtered: {
        visits: Number(filteredRow?.visits || 0),
        signups: Number(filteredRow?.signups || 0),
        logins: Number(filteredRow?.logins || 0),
        orders: Number(filteredRow?.orders || 0),
        uniqueVisitors: Number(filteredRow?.uniqueVisitors || 0),
      },
      today: {
        visits: Number(todayRow?.visits || 0),
        signups: Number(todayRow?.signups || 0),
        logins: Number(todayRow?.logins || 0),
        orders: Number(todayRow?.orders || 0),
        uniqueVisitors: Number(todayRow?.uniqueVisitors || 0),
      },
      allTime: {
        visits: Number(allRow?.visits || 0),
        signups: Number(allRow?.signups || 0),
        logins: Number(allRow?.logins || 0),
        orders: Number(allRow?.orders || 0),
      },
      events: events.map((e) => ({
        id: e.id,
        eventType: e.event_type,
        userId: e.user_id || "",
        userName: e.user_name || "Guest Visitor",
        userEmail: e.user_email || "",
        userPhone: e.user_phone || "",
        pagePath: e.page_path || "/",
        orderId: e.order_id || "",
        orderAmount: e.order_amount !== null && e.order_amount !== undefined ? Number(e.order_amount) : null,
        orderItems: e.order_items || "",
        createdAt: e.created_at,
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST immediately mark a customer Offline on logout
router.post("/offline", (req, res) => {
  const { userId, userEmail } = req.body || {};
  if (userId || userEmail) {
    clearPresence(userId, userEmail);
  }
  res.json({ ok: true });
});

router.getOnlineCustomerKeys = getOnlineCustomerKeys;
router.isLoggedOutSince = isLoggedOutSince;
router.logAnalyticsEvent = logAnalyticsEvent;
router.broadcastAnalyticsUpdate = broadcastAnalyticsUpdate;
router.isTrackingEnabled = isTrackingEnabled;
router.setTrackingEnabledState = setTrackingEnabledState;

module.exports = router;
