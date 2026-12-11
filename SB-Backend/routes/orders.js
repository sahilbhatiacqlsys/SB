const express = require("express");
const pool = require("../db/pool");
const { formatINR, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

const ensureOrderColumns = (() => {
  let promise = null;
  return () => {
    if (!promise) {
      promise = Promise.all([
        pool.query(`ALTER TABLE orders ADD COLUMN coupon_code VARCHAR(64) NULL`).catch(() => { }),
        pool.query(`ALTER TABLE orders ADD COLUMN tracking_url TEXT NULL`).catch(() => { }),
        pool.query(`ALTER TABLE orders ADD COLUMN show_shipping_to_customer TINYINT(1) NOT NULL DEFAULT 1`).catch(() => { }),
        pool.query(`ALTER TABLE orders ADD COLUMN show_tracking_to_customer TINYINT(1) NOT NULL DEFAULT 1`).catch(() => { }),
        pool.query(`ALTER TABLE orders ADD COLUMN status_history JSON NULL`).catch(() => { }),
      ]);
    }
    return promise;
  };
})();
ensureOrderColumns();

function getHistoryStatusLabel(status) {
  const s = String(status || "").toLowerCase();
  if (s === "delivered") return "Delivered";
  if (s === "out of delivery") return "Out of Delivery";
  if (s === "shipped") return "Shipped";
  if (s === "cancel" || s === "cancelled") return "Cancelled";
  if (s === "replace") return "Replacement Requested";
  if (s === "replacement started") return "Replacement Started";
  if (s === "replacement accepted") return "Replacement Accepted";
  if (s === "replacement rejected") return "Replacement Rejected";
  if (s === "replacement completed") return "Replacement Completed";
  if (s === "return requested") return "Return Requested";
  if (s === "return accepted") return "Return Accepted";
  if (s === "return rejected") return "Return Rejected";
  if (s === "return") return "Return Started";
  if (s === "refund") return "Return Completed";
  return "Order Placed";
}

function formatHistoryDateTime(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(d.getTime())) return formatHistoryDateTime(new Date());
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
  return `${dd}-${mm}-${yyyy}, ${timeStr}`;
}

function parseStatusHistory(o) {
  let list = [];
  try {
    if (typeof o.status_history === "string") {
      list = JSON.parse(o.status_history);
    } else if (Array.isArray(o.status_history)) {
      list = o.status_history;
    }
  } catch {
    list = [];
  }
  if (!Array.isArray(list) || list.length === 0) {
    const baseDate = o.created_at || o.order_date || new Date();
    const curStatus = String(o.status || "order placed").toLowerCase();
    const seeded = [
      {
        status: "order placed",
        label: "Order Placed",
        timestamp: new Date(baseDate).toISOString(),
        dateTime: formatHistoryDateTime(baseDate),
      },
    ];
    if (["out of delivery", "delivered", "replace", "replacement started", "replacement accepted", "replacement rejected", "replacement completed", "return requested", "return", "return accepted", "return rejected", "refund"].includes(curStatus)) {
      seeded.push({
        status: "shipped",
        label: "Shipped",
        timestamp: new Date(baseDate).toISOString(),
        dateTime: formatHistoryDateTime(baseDate),
      });
    }
    if (["delivered", "replace", "replacement started", "replacement accepted", "replacement rejected", "replacement completed", "return requested", "return", "return accepted", "return rejected", "refund"].includes(curStatus)) {
      if (curStatus !== "delivered") {
        seeded.push({
          status: "delivered",
          label: "Delivered",
          timestamp: new Date(baseDate).toISOString(),
          dateTime: formatHistoryDateTime(baseDate),
        });
      }
    }
    if (curStatus !== "order placed") {
      seeded.push({
        status: curStatus,
        label: getHistoryStatusLabel(curStatus),
        timestamp: new Date(baseDate).toISOString(),
        dateTime: formatHistoryDateTime(baseDate),
      });
    }
    return seeded;
  }
  return list;
}

function mapStatusToWebStep(status) {
  const s = (status || "").toLowerCase();
  if (s === "delivered") return { webStatus: "Delivered", statusStep: 4 };
  if (s === "out of delivery") return { webStatus: "Out of Delivery", statusStep: 3 };
  if (s === "shipped") return { webStatus: "Shipped", statusStep: 2 };
  if (s === "confirmed" || s === "packed") return { webStatus: "Order Placed", statusStep: 1 };
  if (s === "cancel" || s === "cancelled") return { webStatus: "Cancelled", statusStep: 1 };
  if (s === "replace") return { webStatus: "Replacement Requested", statusStep: 4 };
  if (s === "replacement started") return { webStatus: "Replacement Started", statusStep: 4 };
  if (s === "replacement accepted") return { webStatus: "Replacement Accepted", statusStep: 4 };
  if (s === "replacement rejected") return { webStatus: "Replacement Rejected", statusStep: 4 };
  if (s === "replacement completed") return { webStatus: "Replacement Completed", statusStep: 4 };
  if (s === "return requested") return { webStatus: "Return Requested", statusStep: 4 };
  if (s === "return accepted") return { webStatus: "Return Accepted", statusStep: 4 };
  if (s === "return rejected") return { webStatus: "Return Rejected", statusStep: 4 };
  if (s === "return") return { webStatus: "Return Started", statusStep: 4 };
  if (s === "refund") return { webStatus: "Return Completed", statusStep: 4 };
  return { webStatus: "Order Placed", statusStep: 1 };
}

function formatOrderRow(o, items = [], couponCode = null) {
  let shippingAddress = null;
  try {
    shippingAddress = typeof o.shipping_address === "string" ? JSON.parse(o.shipping_address) : o.shipping_address;
  } catch {
    shippingAddress = null;
  }

  const { webStatus, statusStep } = mapStatusToWebStep(o.status);
  const isShippedOrLater = ["shipped", "out of delivery", "delivered", "replace", "replacement started", "replacement accepted", "replacement rejected", "replacement completed", "return requested", "return", "return accepted", "return rejected", "refund"].includes(
    (o.status || "").toLowerCase()
  );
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
    couponCode: o.coupon_code || couponCode || null,
    total: Number(o.amount),
    paymentType: o.payment_type || "Paid",
    paymentMethod: o.payment_method || "UPI",
    paymentMode: o.payment_method || "UPI",
    status: o.status,
    webStatus,
    statusStep,
    shippingMethod: isShippedOrLater ? (o.shipping_method || "") : "",
    carrier: isShippedOrLater ? (o.shipping_method || "") : "",
    trackingNumber: isShippedOrLater ? (o.tracking_number || "") : "",
    trackingUrl: isShippedOrLater ? (o.tracking_url || "") : "",
    showShippingToCustomer: o.show_shipping_to_customer === undefined ? true : Boolean(o.show_shipping_to_customer),
    showTrackingToCustomer: o.show_tracking_to_customer === undefined ? true : Boolean(o.show_tracking_to_customer),
    estimatedDelivery: o.estimated_delivery || "",
    statusHistory: parseStatusHistory(o),
    shippingAddress,
    date: dateStr,
    displayDate,
    orderDateTime: formatHistoryDateTime(o.created_at || o.order_date),
    time: o.time_label && o.time_label !== "Just now" ? o.time_label : formatHistoryDateTime(o.created_at || o.order_date),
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

    const [orders] = await pool.query(sql, params);
    orders.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    const [items] = await pool.query(`SELECT * FROM order_items`);
    const itemMap = {};
    for (const it of items) {
      if (!itemMap[it.order_id]) itemMap[it.order_id] = [];
      itemMap[it.order_id].push(it);
    }

    const [redemptions] = await pool
      .query(
        `SELECT cr.order_id, c.code AS coupon_code
         FROM coupon_redemptions cr
         JOIN coupons c ON c.id = cr.coupon_id`
      )
      .catch(() => [[]]);
    const couponMap = {};
    for (const r of redemptions) {
      couponMap[r.order_id] = r.coupon_code;
    }

    res.json(orders.map((o) => formatOrderRow(o, itemMap[o.id] || [], couponMap[o.id] || null)));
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
    const isCod = (paymentMode || "").toLowerCase().includes("cod") || (paymentMode || "").toLowerCase().includes("cash");
    const paymentType = isCod ? "COD" : "Paid";
    const cName = customerName || address?.name || "Guest Customer";
    const cPhone = phone || address?.phone || "";
    const cEmail = email || "";
    const itemsSummary = items.map((i) => `${i.name} (x${i.quantity})`).join(", ");
    const totalAmount = Number(total) || 0;

    const cleanCouponCode = couponCode ? String(couponCode).trim().toUpperCase() : null;
    await ensureOrderColumns();

    const initialHistory = [
      {
        status: "order placed",
        label: "Order Placed",
        timestamp: new Date().toISOString(),
        dateTime: formatHistoryDateTime(new Date()),
      },
    ];

    await conn.query(
      `INSERT INTO orders (id, customer_id, customer_name, phone, email, items_summary, amount, subtotal, discount, shipping, coupon_code, payment_type, payment_method, status, shipping_method, tracking_number, estimated_delivery, shipping_address, status_history, order_date, time_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'order placed', '', '', '', ?, ?, ?, ?)`,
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
        cleanCouponCode,
        paymentType,
        paymentMode || "UPI",
        JSON.stringify(address || {}),
        JSON.stringify(initialHistory),
        rawDate,
        formatHistoryDateTime(new Date()),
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
    res.status(201).json(formatOrderRow(created[0], createdItems, couponCode ? couponCode.trim().toUpperCase() : null));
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
    await ensureOrderColumns();
    const orderId = decodeURIComponent(req.params.id);
    const [existing] = await pool.query(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    if (existing.length === 0) return res.status(404).json({ error: "Order not found" });
    const o = existing[0];

    const {
      status,
      shippingMethod,
      trackingNumber,
      trackingUrl,
      showShippingToCustomer,
      showTrackingToCustomer,
      estimatedDelivery,
      note,
      attachments,
      requireAttachments,
      rating,
      ratingComment,
    } = req.body;
    let nextTrackingUrl = o.tracking_url || "";
    if (trackingUrl !== undefined) {
      const trimmedUrl = String(trackingUrl || "").trim();
      if (trimmedUrl) {
        if (/\s/.test(trimmedUrl)) {
          return res.status(400).json({ error: "Invalid tracking URL" });
        }
        const normalizedUrl =
          /^https?:\/\//i.test(trimmedUrl)
            ? trimmedUrl
            : /^[a-z][a-z0-9+.-]*:/i.test(trimmedUrl)
              ? trimmedUrl
              : `https://${trimmedUrl}`;
        try {
          const parsed = new URL(normalizedUrl);
          const host = parsed.hostname || "";
          const parts = host.split(".");
          const validHost = host === "localhost" || (parts.length >= 2 && parts.every(Boolean) && parts[parts.length - 1].length >= 2);
          if ((parsed.protocol !== "http:" && parsed.protocol !== "https:") || !validHost) {
            return res.status(400).json({ error: "Invalid tracking URL" });
          }
          nextTrackingUrl = normalizedUrl;
        } catch {
          return res.status(400).json({ error: "Invalid tracking URL" });
        }
      } else {
        nextTrackingUrl = "";
      }
    }

    const nextShowShipping =
      showShippingToCustomer !== undefined
        ? (showShippingToCustomer ? 1 : 0)
        : (o.show_shipping_to_customer === undefined ? 1 : o.show_shipping_to_customer);
    const nextShowTracking =
      showTrackingToCustomer !== undefined
        ? (showTrackingToCustomer ? 1 : 0)
        : (o.show_tracking_to_customer === undefined ? 1 : o.show_tracking_to_customer);

    const nextStatus = status ?? o.status;
    const cleanNote = note !== undefined ? String(note || "").trim() : "";
    const cleanAttachments = Array.isArray(attachments)
      ? attachments
          .filter((a) => a && typeof a.dataUrl === "string" && a.dataUrl.length > 0)
          .slice(0, 5)
          .map((a) => ({
            name: String(a.name || "attachment").slice(0, 120),
            type: String(a.type || "").startsWith("video") ? "video" : "image",
            dataUrl: a.dataUrl,
          }))
      : [];

    if (requireAttachments) {
      if (!cleanNote) {
        return res.status(400).json({ error: "Reason / note is required" });
      }
      if (cleanAttachments.length < 1 || cleanAttachments.length > 5) {
        return res.status(400).json({ error: "Please attach between 1 and 5 photo/video files" });
      }
    }

    let nextHistory = parseStatusHistory(o);
    if (status !== undefined && String(status).toLowerCase() !== String(o.status || "").toLowerCase()) {
      nextHistory = [
        ...nextHistory,
        {
          status: nextStatus,
          label: getHistoryStatusLabel(nextStatus),
          ...(cleanNote ? { note: cleanNote } : {}),
          ...(cleanAttachments.length > 0 ? { attachments: cleanAttachments } : {}),
          timestamp: new Date().toISOString(),
          dateTime: formatHistoryDateTime(new Date()),
        },
      ];
    } else if ((cleanNote || cleanAttachments.length > 0) && nextHistory.length > 0) {
      const lastIdx = nextHistory.length - 1;
      nextHistory = nextHistory.map((item, idx) =>
        idx === lastIdx
          ? {
              ...item,
              ...(cleanNote ? { note: cleanNote } : {}),
              ...(cleanAttachments.length > 0 ? { attachments: cleanAttachments } : {}),
            }
          : item
      );
    }

    await pool.query(
      `UPDATE orders SET status = ?, shipping_method = ?, tracking_number = ?, tracking_url = ?, show_shipping_to_customer = ?, show_tracking_to_customer = ?, estimated_delivery = ?, status_history = ?, rating = ?, rating_comment = ? WHERE id = ?`,
      [
        nextStatus,
        shippingMethod ?? o.shipping_method,
        trackingNumber ?? o.tracking_number,
        nextTrackingUrl,
        nextShowShipping,
        nextShowTracking,
        estimatedDelivery !== undefined ? estimatedDelivery : o.estimated_delivery,
        JSON.stringify(nextHistory),
        rating !== undefined ? rating : o.rating,
        ratingComment !== undefined ? ratingComment : o.rating_comment,
        orderId,
      ]
    );

    const [updated] = await pool.query(`SELECT * FROM orders WHERE id = ?`, [orderId]);
    const [items] = await pool.query(`SELECT * FROM order_items WHERE order_id = ?`, [orderId]);

    // Sync order rating & review (with attachments) into product_reviews for each product in the order
    if (rating !== undefined) {
      const reviewDate = new Date().toISOString().split("T")[0];
      const reviewAtts = cleanAttachments.map((a) => ({
        url: a.dataUrl,
        type: a.type,
        name: a.name,
      }));
      const seenProducts = new Set();
      for (const it of items) {
        if (!it.product_id || seenProducts.has(it.product_id)) continue;
        seenProducts.add(it.product_id);
        const revId = `REV-${orderId}-${it.product_id}`;
        await pool
          .query(
            `INSERT INTO product_reviews (id, product_id, customer_name, customer_email, rating, review_date, comment, attachments)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
               rating = VALUES(rating),
               review_date = VALUES(review_date),
               comment = VALUES(comment),
               attachments = VALUES(attachments)`,
            [
              revId,
              it.product_id,
              o.customer_name || "Customer",
              o.email || "",
              Math.min(5, Math.max(1, Number(rating) || 5)),
              reviewDate,
              String(ratingComment || "").trim(),
              reviewAtts.length > 0 ? JSON.stringify(reviewAtts) : null,
            ]
          )
          .catch(() => {});
      }
    }
    const [redRows] = await pool
      .query(
        `SELECT c.code AS coupon_code
         FROM coupon_redemptions cr
         JOIN coupons c ON c.id = cr.coupon_id
         WHERE cr.order_id = ?
         LIMIT 1`,
        [orderId]
      )
      .catch(() => [[]]);
    await logActivity("Order Updated", "Admin (John Doe)", orderId, `Status: ${status ?? o.status}${trackingNumber ? `, Tracking: ${trackingNumber}` : ""}`, "orders");
    res.json(formatOrderRow(updated[0], items, redRows[0]?.coupon_code || null));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
