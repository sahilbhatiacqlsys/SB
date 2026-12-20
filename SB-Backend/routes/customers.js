const express = require("express");
const pool = require("../db/pool");
const { formatINR, formatDateDDMMYYYY, formatDateTimeDDMMYYYY, logActivity } = require("../utils/helpers");
const { requireAdmin } = require("../middleware/auth");
const { getOnlineCustomerKeys, isLoggedOutSince } = require("./analytics");

const router = express.Router();

const EXCLUDED_SPENT_STATUSES = new Set([
  "cancel",
  "cancelled",
  "canceled",
  "refund",
  "refunded",
  "return",
  "returned",
]);

function computeCustomerMetrics(customer, allOrders = []) {
  const custId = customer.id;
  const emailLower = (customer.email || "").toLowerCase().trim();
  const matching = allOrders.filter((o) => {
    if (o.customer_id && custId && o.customer_id === custId) return true;
    const oEmail = (o.email || "").toLowerCase().trim();
    return Boolean(emailLower && oEmail && oEmail === emailLower);
  });

  let totalSpent = 0;
  for (const o of matching) {
    const st = String(o.status || "").toLowerCase().trim();
    if (!EXCLUDED_SPENT_STATUSES.has(st)) {
      totalSpent += Number(o.amount || 0);
    }
  }

  return {
    ordersCount: matching.length,
    totalSpent,
  };
}

function formatCustomerRow(c, onlineIds = new Set(), onlineEmails = new Set(), allOrders = null) {
  const emailLower = (c.email || "").toLowerCase();
  const isOnline = onlineIds.has(c.id) || (emailLower && onlineEmails.has(emailLower));
  const metrics = Array.isArray(allOrders)
    ? computeCustomerMetrics(c, allOrders)
    : { ordersCount: c.orders_count || 0, totalSpent: Number(c.total_spent || 0) };
  return {
    id: c.id,
    name: c.name,
    email: c.email || "",
    phone: c.phone || "",
    city: c.city || "",
    location: c.location || `${c.city || ""}, IN`,
    joinedDate: c.created_at ? formatDateTimeDDMMYYYY(c.created_at) : (c.joined_date || ""),
    ordersCount: metrics.ordersCount,
    totalSpent: formatINR(metrics.totalSpent),
    numericTotalSpent: metrics.totalSpent,
    status: c.status,
    isOnline: Boolean(isOnline),
    avatar: c.avatar || "",
    notes: c.notes || "",
  };
}

// GET all customers (includes live isOnline status from heartbeats + last 2 mins of website_events)
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM customers ORDER BY created_at DESC`);
    const [allOrders] = await pool.query(`SELECT customer_id, email, amount, status FROM orders`);
    const { onlineIds, onlineEmails } = getOnlineCustomerKeys
      ? getOnlineCustomerKeys()
      : { onlineIds: new Set(), onlineEmails: new Set() };
    try {
      const [activeRows] = await pool.query(
        `SELECT user_id, user_email, MAX(created_at) AS last_seen FROM website_events
         WHERE created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
           AND (NULLIF(user_id, '') IS NOT NULL OR NULLIF(user_email, '') IS NOT NULL)
         GROUP BY user_id, user_email`
      );
      for (const a of activeRows) {
        const eventMs = a.last_seen ? new Date(a.last_seen).getTime() : 0;
        if (isLoggedOutSince && isLoggedOutSince(a.user_id, a.user_email, eventMs)) {
          continue;
        }
        if (a.user_id) onlineIds.add(a.user_id);
        if (a.user_email) onlineEmails.add(String(a.user_email).toLowerCase());
      }
    } catch {
      // ignore if website_events table not initialized yet
    }
    res.json(rows.map((r) => formatCustomerRow(r, onlineIds, onlineEmails, allOrders)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single customer + matching orders
router.get("/:id", async (req, res) => {
  try {
    const custId = decodeURIComponent(req.params.id);
    const cleanId = custId.replace(/^#/, "").toLowerCase();
    const [rows] = await pool.query(
      `SELECT * FROM customers WHERE id = ? OR LOWER(REPLACE(id, '#', '')) = ? LIMIT 1`,
      [custId, cleanId]
    );
    if (rows.length === 0) return res.status(404).json({ error: "Customer not found" });

    const [orders] = await pool.query(
      `SELECT * FROM orders WHERE customer_id = ? OR LOWER(email) = LOWER(?) ORDER BY created_at DESC`,
      [rows[0].id, rows[0].email]
    );

    const customer = formatCustomerRow(rows[0], new Set(), new Set(), orders);

    res.json({
      ...customer,
      orders: orders.map((o) => ({
        id: o.id,
        customer: o.customer_name,
        email: o.email,
        items: o.items_summary,
        amount: formatINR(o.amount),
        status: o.status,
        date: o.created_at ? formatDateTimeDDMMYYYY(o.created_at) : (o.order_date ? formatDateDDMMYYYY(o.order_date) : ""),
      })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update customer status/notes (archive/unarchive)
router.put("/:id", async (req, res) => {
  try {
    const custId = decodeURIComponent(req.params.id);
    const [rows] = await pool.query(`SELECT * FROM customers WHERE id = ?`, [custId]);
    if (rows.length === 0) return res.status(404).json({ error: "Customer not found" });
    const c = rows[0];

    const { status, notes } = req.body;
    await pool.query(
      `UPDATE customers SET status = ?, notes = ? WHERE id = ?`,
      [status ?? c.status, notes ?? c.notes, custId]
    );

    const [updated] = await pool.query(`SELECT * FROM customers WHERE id = ?`, [custId]);
    await logActivity("Customer Updated", "Admin (John Doe)", custId, `Status changed to ${status ?? c.status}`, "customers");
    res.json(formatCustomerRow(updated[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE customer (Admin only)
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    const custId = decodeURIComponent(req.params.id);
    const cleanId = custId.replace(/^#/, "");
    const [existing] = await pool.query(
      `SELECT id, name FROM customers WHERE id = ? OR id = ? OR REPLACE(id, '#', '') = ? LIMIT 1`,
      [custId, `#${cleanId}`, cleanId]
    );
    if (existing.length === 0) return res.status(404).json({ error: "Customer not found" });
    const targetId = existing[0].id;
    await pool.query(`DELETE FROM customer_addresses WHERE customer_id = ?`, [targetId]).catch(() => {});
    await pool.query(`DELETE FROM customers WHERE id = ?`, [targetId]);
    await logActivity("Customer Deleted", `Admin (${req.admin?.email || "Admin"})`, targetId, `Deleted customer ${existing[0].name}`, "customers");
    res.json({ success: true, id: targetId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
