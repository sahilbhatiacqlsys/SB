const express = require("express");
const pool = require("../db/pool");
const { formatINR, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

function mapStatusToWebStep(status) {
  const s = (status || "").toLowerCase();
  if (s === "delivered") return { webStatus: "Delivered", statusStep: 4 };
  if (s === "shipped" || s === "out of delivery") return { webStatus: "Shipped", statusStep: 3 };
  if (s === "confirmed" || s === "packed") return { webStatus: "Confirmed", statusStep: 2 };
  if (s === "cancel" || s === "cancelled") return { webStatus: "Cancelled", statusStep: 1 };
  if (s === "return" || s === "refund") return { webStatus: "Returned", statusStep: 1 };
  return { webStatus: "Order Placed", statusStep: 1 };
}

function formatOrderRow(o, items = []) {
  let shippingAddress = null;
  try {
    shippingAddress = typeof o.shipping_address === "string" ? JSON.parse(o.shipping_address) : o.shipping_address;
  } catch {
    shippingAddress = null;
  }

  const { webStatus, statusStep } = mapStatusToWebStep(o.status);
  const dateStr = o.order_date ? new Date(o.order_date).toISOString().split("T")[0] : getTodayFormatted().rawDate;
  const displayDate = o.order_date
    ? new Date(o.order_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : getTodayFormatted().webDateLabel;

  return {
    id: o.id,
    customerId: o.customer_id,
    customer: o.customer_name,
    phone: o.phone || "",
    email: o.email || "",
    items: o.items_summary || items.map((i) => `${i.product_name} (x${i.quantity})`).join(", "),
    orderItems: items.map((i) => ({
      id: i.product_id || i.id,
      name: i.product_name,
      price: Number(i.price),
      quantity: i.quantity,
      img: i.img || "",
    })),
    // Admin formatted string + numeric
    amount: formatINR(o.amount),
    numericAmount: Number(o.amount),
    subtotal: Number(o.subtotal || o.amount),
    discount: Number(o.discount || 0),
    shipping: Number(o.shipping || 0),
    total: Number(o.amount),
    paymentType: o.payment_type || "Paid",
    paymentMethod: o.payment_method || "UPI",
    paymentMode: o.payment_method || "UPI",
    status: o.status,
    webStatus,
    statusStep,
    shippingMethod: o.shipping_method || "",
    carrier: o.shipping_method || "BlueDart Express",
    trackingNumber: o.tracking_number || "",
    estimatedDelivery: o.estimated_delivery || "",
    shippingAddress,
    date: dateStr,
    displayDate,
    time: o.time_label || displayDate,
    rating: o.rating,
    ratingComment: o.rating_comment || "",
  };
}

// GET all orders (optionally filtered by ?email= or ?customerId= or ?phone=)
router.get("/", async (req, res) => {
  try {
    const { email, customerId, phone } = req.query;
    let sql = `SELECT * FROM orders`;
    const params = [];

    if (customerId || email || phone) {
      const clauses = [];
      if (customerId) {
        clauses.push(`customer_id = ?`);
        params.push(customerId);
      }
      if (email) {
        clauses.push(`LOWER(email) = LOWER(?)`);
        params.push(email);
      }
      if (phone) {
        const cleanDigits = phone.replace(/\D/g, "").slice(-10);
        if (cleanDigits) {
          clauses.push(`REPLACE(REPLACE(phone, ' ', ''), '+91', '') LIKE ?`);
          params.push(`%${cleanDigits}`);
        }
      }
      if (clauses.length > 0) sql += ` WHERE ` + clauses.join(" OR ");
    }

    sql += ` ORDER BY created_at DESC`;
    const [orders] = await pool.query(sql, params);
    const [items] = await pool.query(`SELECT * FROM order_items`);
    const itemMap = {};
    for (const it of items) {
      if (!itemMap[it.order_id]) itemMap[it.order_id] = [];
      itemMap[it.order_id].push(it);
    }

    res.json(orders.map((o) => formatOrderRow(o, itemMap[o.id] || [])));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST place new order (Website Checkout)
router.post("/", async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const {
      customerId,
      customerName,
      phone,
      email,
      items,
      subtotal,
      discount,
      shipping,
      total,
      paymentMode,
      address,
      couponCode,
    } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      await conn.rollback();
      return res.status(400).json({ error: "Order items are required" });
    }

    const orderId = `#ORD-${Math.floor(1000 + Math.random() * 8999)}`;
    const { rawDate, dateLabel } = getTodayFormatted();
    const estDelivery = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
    const isCod = (paymentMode || "").toLowerCase().includes("cod") || (paymentMode || "").toLowerCase().includes("cash");
    const paymentType = isCod ? "COD" : "Paid";
    const cName = customerName || address?.name || "Guest Customer";
    const cPhone = phone || address?.phone || "";
    const cEmail = email || "";
    const itemsSummary = items.map((i) => `${i.name} (x${i.quantity})`).join(", ");
    const totalAmount = Number(total) || 0;

    await conn.query(
      `INSERT INTO orders (id, customer_id, customer_name, phone, email, items_summary, amount, subtotal, discount, shipping, payment_type, payment_method, status, shipping_method, tracking_number, estimated_delivery, shipping_address, order_date, time_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'order placed', 'BlueDart Express', ?, ?, ?, ?, 'Just now')`,
      [
        orderId,
        customerId || null,
        cName,
        cPhone,
        cEmail,
        itemsSummary,
        totalAmount,
        Number(subtotal) || totalAmount,
        Number(discount) || 0,
        Number(shipping) || 0,
        paymentType,
        paymentMode || "UPI",
        `BD${Math.floor(10000000 + Math.random() * 89999999)}IN`,
        estDelivery,
        JSON.stringify(address || {}),
        rawDate,
      ]
    );

    // Insert order items & decrement product stock
    for (const item of items) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity, img) VALUES (?, ?, ?, ?, ?, ?)`,
        [orderId, item.id || null, item.name, Number(item.price) || 0, Number(item.quantity) || 1, item.img || ""]
      );
      if (item.id) {
        await conn.query(`UPDATE products SET stock = GREATEST(0, stock - ?) WHERE id = ?`, [Number(item.quantity) || 1, item.id]);
      }
    }

    // Update customer stats if customerId exists
    if (customerId) {
      await conn.query(
        `UPDATE customers SET orders_count = orders_count + 1, total_spent = total_spent + ? WHERE id = ?`,
        [totalAmount, customerId]
      );
    }

    // Record coupon redemption if couponCode provided
    if (couponCode) {
      const [cpRows] = await conn.query(`SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) LIMIT 1`, [couponCode]);
      if (cpRows.length > 0) {
        const cp = cpRows[0];
        await conn.query(`UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?`, [cp.id]);
        await conn.query(
          `INSERT INTO coupon_redemptions (coupon_id, order_id, redemption_date, customer_name, customer_email, customer_phone, product_name, product_img, product_price, discount_saved, final_amount)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            cp.id,
            orderId,
            dateLabel,
            cName,
            cEmail,
            cPhone,
            items[0].name,
            items[0].img || "🛍️",
            formatINR(subtotal || totalAmount),
            formatINR(discount || 0),
            formatINR(totalAmount),
          ]
        );
      }
    }

    // Record finance transaction
    const fee = isCod ? 0 : Math.round(totalAmount * 0.02);
    const txnId = `TXN-${Math.floor(9100 + Math.random() * 899)}`;
    await conn.query(
      `INSERT INTO finance_transactions (id, date_label, raw_date, type, title, amount, fee, net, status, channel)
       VALUES (?, ?, ?, 'Sale', ?, ?, ?, ?, 'completed', ?)`,
      [
        txnId,
        dateLabel,
        rawDate,
        `Order ${orderId} - ${items[0].name}`,
        totalAmount,
        -fee,
        totalAmount - fee,
        isCod ? "Cash on Delivery (COD)" : paymentMode || "UPI / PhonePe",
      ]
    );

    await conn.commit();
    await logActivity("New Order Placed", cName, orderId, `Order total ${formatINR(totalAmount)} (${paymentType})`, "orders");

    const [created] = await pool.query(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    const [createdItems] = await pool.query(`SELECT * FROM order_items WHERE order_id = ?`, [orderId]);
    res.status(201).json(formatOrderRow(created[0], createdItems));
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
});

// PUT update order (Admin: status, shippingMethod, trackingNumber; Website: rating)
router.put("/:id", async (req, res) => {
  try {
    const orderId = decodeURIComponent(req.params.id);
    const [existing] = await pool.query(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    if (existing.length === 0) return res.status(404).json({ error: "Order not found" });
    const o = existing[0];

    const { status, shippingMethod, trackingNumber, rating, ratingComment } = req.body;
    await pool.query(
      `UPDATE orders SET status = ?, shipping_method = ?, tracking_number = ?, rating = ?, rating_comment = ? WHERE id = ?`,
      [
        status ?? o.status,
        shippingMethod ?? o.shipping_method,
        trackingNumber ?? o.tracking_number,
        rating !== undefined ? rating : o.rating,
        ratingComment !== undefined ? ratingComment : o.rating_comment,
        orderId,
      ]
    );

    const [updated] = await pool.query(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    const [items] = await pool.query(`SELECT * FROM order_items WHERE order_id = ?`, [orderId]);
    await logActivity("Order Updated", "Admin (John Doe)", orderId, `Status: ${status ?? o.status}${trackingNumber ? `, Tracking: ${trackingNumber}` : ""}`, "orders");
    res.json(formatOrderRow(updated[0], items));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
