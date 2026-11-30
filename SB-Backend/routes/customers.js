const express = require("express");
const pool = require("../db/pool");
const { formatINR, logActivity } = require("../utils/helpers");

const router = express.Router();

function formatCustomerRow(c) {
  return {
    id: c.id,
    name: c.name,
    email: c.email || "",
    phone: c.phone || "",
    city: c.city || "",
    location: c.location || `${c.city || ""}, IN`,
    joinedDate: c.joined_date || "",
    ordersCount: c.orders_count || 0,
    totalSpent: formatINR(c.total_spent || 0),
    numericTotalSpent: Number(c.total_spent || 0),
    status: c.status,
    avatar: c.avatar || "",
    notes: c.notes || "",
  };
}

// GET all customers
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM customers ORDER BY created_at DESC`);
    res.json(rows.map(formatCustomerRow));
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
    const customer = formatCustomerRow(rows[0]);

    const [orders] = await pool.query(
      `SELECT * FROM orders WHERE customer_id = ? OR LOWER(email) = LOWER(?) ORDER BY created_at DESC`,
      [customer.id, customer.email]
    );

    res.json({
      ...customer,
      orders: orders.map((o) => ({
        id: o.id,
        customer: o.customer_name,
        email: o.email,
        items: o.items_summary,
        amount: formatINR(o.amount),
        status: o.status,
        date: o.order_date ? new Date(o.order_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "",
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

module.exports = router;
