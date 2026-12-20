const express = require("express");
const pool = require("../db/pool");

const router = express.Router();

// GET guest cart, wishlist, and queries by guestId
router.get("/:guestId", async (req, res) => {
  try {
    const { guestId } = req.params;
    if (!guestId) return res.json({ cart: [], wishlist: [], queries: [] });

    const [cartRows] = await pool.query(
      `SELECT g.product_id, g.quantity, g.selected_variant, p.*
       FROM guest_cart_items g
       JOIN products p ON p.id = g.product_id
       WHERE g.guest_id = ?
       ORDER BY g.id ASC`,
      [guestId]
    );

    const cart = cartRows.map((r) => ({
      product: {
        id: r.product_id,
        name: r.name,
        category: r.category,
        price: Number(r.price),
        originalPrice: Number(r.original_price || r.price),
        img: r.img || "",
        stock: r.stock,
      },
      quantity: r.quantity,
      selectedVariant: r.selected_variant || "",
    }));

    const [wishRows] = await pool.query(
      `SELECT product_id FROM guest_wishlist_items WHERE guest_id = ? ORDER BY id ASC`,
      [guestId]
    );
    const wishlist = wishRows.map((w) => w.product_id);

    const [qRows] = await pool.query(`SELECT * FROM queries WHERE guest_id = ? ORDER BY created_at DESC`, [guestId]);
    const qIds = qRows.map((q) => q.id);
    let msgMap = {};
    if (qIds.length > 0) {
      const [msgs] = await pool.query(`SELECT * FROM query_messages WHERE query_id IN (?) ORDER BY id ASC`, [qIds]);
      for (const m of msgs) {
        if (!msgMap[m.query_id]) msgMap[m.query_id] = [];
        msgMap[m.query_id].push({ sender: m.sender, text: m.text, time: m.time_label || "Just now" });
      }
    }

    const queries = qRows.map((q) => ({
      id: q.id,
      name: q.customer_name,
      email: q.customer_email || "",
      phone: q.customer_phone || "",
      subject: q.subject,
      message: q.message,
      date: q.date_label || "",
      status:
        q.status === "resolved"
          ? "Resolved"
          : q.reply || (msgMap[q.id] || []).some((m) => m.sender === "admin")
          ? "Replied by Admin"
          : "In Progress",
      messages: msgMap[q.id] || [],
    }));

    res.json({ cart, wishlist, queries });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT sync guest cart
router.put("/:guestId/cart", async (req, res) => {
  let conn;
  try {
    const { guestId } = req.params;
    const { items } = req.body;
    conn = await pool.getConnection();
    await conn.beginTransaction();
    await conn.query(`DELETE FROM guest_cart_items WHERE guest_id = ?`, [guestId]);
    if (Array.isArray(items) && items.length > 0) {
      const values = items
        .map((it) => {
          const pid = it.product?.id || it.productId;
          if (!pid) return null;
          return [guestId, pid, Number(it.quantity) || 1, it.selectedVariant || ""];
        })
        .filter(Boolean);
      if (values.length > 0) {
        await conn.query(
          `INSERT INTO guest_cart_items (guest_id, product_id, quantity, selected_variant) VALUES ?`,
          [values]
        );
      }
    }
    await conn.commit();
    res.json({ success: true });
  } catch (err) {
    if (conn) await conn.rollback().catch(() => {});
    res.status(500).json({ error: err.message });
  } finally {
    if (conn) conn.release();
  }
});

// PUT sync guest wishlist
router.put("/:guestId/wishlist", async (req, res) => {
  try {
    const { guestId } = req.params;
    const { productIds } = req.body;
    await pool.query(`DELETE FROM guest_wishlist_items WHERE guest_id = ?`, [guestId]);
    if (Array.isArray(productIds) && productIds.length > 0) {
      for (const pid of productIds) {
        if (!pid) continue;
        await pool.query(
          `INSERT IGNORE INTO guest_wishlist_items (guest_id, product_id) VALUES (?, ?)`,
          [guestId, pid]
        );
      }
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
