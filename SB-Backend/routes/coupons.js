const express = require("express");
const pool = require("../db/pool");
const { formatINR, logActivity } = require("../utils/helpers");

const router = express.Router();

// Ensure show_in_cart column exists on existing databases
pool.query(`ALTER TABLE coupons ADD COLUMN show_in_cart TINYINT(1) NOT NULL DEFAULT 1`).catch(() => {});

function formatCouponRow(c, redemptions = []) {
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    type: c.type,
    value: c.value_label,
    discountValue: Number(c.discount_value),
    minPurchase: formatINR(c.min_purchase),
    numericMinPurchase: Number(c.min_purchase),
    usageCount: c.usage_count,
    usageLimit: c.usage_limit,
    startDate: c.start_date,
    endDate: c.end_date,
    status: c.status,
    showInCart: c.show_in_cart === undefined ? true : Boolean(c.show_in_cart),
    // Website checkout compatibility fields
    discount: c.type === "percentage" ? Number(c.discount_value) / 100 : Number(c.discount_value),
    isFixed: c.type === "fixed",
    freeShipping: c.type === "shipping",
    label: c.title,
    redemptions: redemptions.map((r) => ({
      orderId: r.order_id,
      date: r.redemption_date,
      customerName: r.customer_name,
      customerEmail: r.customer_email,
      customerPhone: r.customer_phone,
      productName: r.product_name,
      productImg: r.product_img,
      productPrice: r.product_price,
      discountSaved: r.discount_saved,
      finalAmount: r.final_amount,
    })),
  };
}

// GET all coupons
router.get("/", async (req, res) => {
  try {
    const [coupons] = await pool.query(`SELECT * FROM coupons ORDER BY created_at DESC`);
    const [redemptions] = await pool.query(`SELECT * FROM coupon_redemptions ORDER BY id DESC`);
    const redMap = {};
    for (const r of redemptions) {
      if (!redMap[r.coupon_id]) redMap[r.coupon_id] = [];
      redMap[r.coupon_id].push(r);
    }
    res.json(coupons.map((c) => formatCouponRow(c, redMap[c.id] || [])));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST validate coupon on Website Checkout
router.post("/validate", async (req, res) => {
  try {
    const { code, subtotal } = req.body;
    const [rows] = await pool.query(`SELECT * FROM coupons WHERE UPPER(code) = UPPER(?) LIMIT 1`, [code || ""]);
    if (rows.length === 0) return res.status(404).json({ valid: false, message: "Invalid promo code" });

    const c = rows[0];
    if (c.status !== "active") {
      return res.status(400).json({ valid: false, message: `Coupon ${c.code} is currently ${c.status}` });
    }
    if (c.usage_count >= c.usage_limit) {
      return res.status(400).json({ valid: false, message: `Coupon ${c.code} usage limit reached` });
    }
    const sub = Number(subtotal) || 0;
    if (sub < Number(c.min_purchase)) {
      return res.status(400).json({ valid: false, message: `Min purchase of ${formatINR(c.min_purchase)} required for ${c.code}` });
    }

    res.json({ valid: true, coupon: formatCouponRow(c, []) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create coupon (Admin)
router.post("/", async (req, res) => {
  try {
    const { code, title, type, value, minPurchase, usageLimit, startDate, endDate, status, showInCart } = req.body;
    if (!code || !title) return res.status(400).json({ error: "Code and title are required" });

    const id = `DISC-${Math.floor(108 + Math.random() * 890)}`;
    const cleanCode = code.trim().toUpperCase();
    const numericVal = Number(String(value || 0).replace(/[^0-9.]/g, "")) || 0;
    const numericMin = Number(String(minPurchase || 0).replace(/[^0-9.]/g, "")) || 0;
    const valueLabel = type === "shipping" ? "Free Ship" : type === "fixed" ? formatINR(numericVal) : `${numericVal}%`;
    const showInCartFlag = showInCart === undefined ? 1 : (showInCart ? 1 : 0);

    await pool.query(
      `INSERT INTO coupons (id, code, title, type, value_label, discount_value, min_purchase, usage_count, usage_limit, start_date, end_date, status, show_in_cart)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`,
      [id, cleanCode, title, type || "percentage", valueLabel, numericVal, numericMin, Number(usageLimit) || 100, startDate || "Today", endDate || "31 Dec, 2026", status || "active", showInCartFlag]
    );

    const [created] = await pool.query(`SELECT * FROM coupons WHERE id = ?`, [id]);
    await logActivity("Coupon Created", "Admin (John Doe)", cleanCode, `Created ${valueLabel} discount campaign`, "discounts");
    res.status(201).json(formatCouponRow(created[0], []));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update coupon (toggle status / edit)
router.put("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM coupons WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Coupon not found" });
    const c = rows[0];

    const { code, status, title, type, value, minPurchase, usageLimit, startDate, endDate, showInCart } = req.body;
    const nextCode = code !== undefined ? code.trim().toUpperCase() : c.code;
    const nextType = type !== undefined ? type : c.type;
    const nextDiscountVal = value !== undefined
      ? (Number(String(value || 0).replace(/[^0-9.]/g, "")) || 0)
      : Number(c.discount_value);
    const nextMinPurchase = minPurchase !== undefined
      ? (Number(String(minPurchase || 0).replace(/[^0-9.]/g, "")) || 0)
      : Number(c.min_purchase);
    const nextValueLabel = (type !== undefined || value !== undefined)
      ? (nextType === "shipping" ? "Free Ship" : nextType === "fixed" ? formatINR(nextDiscountVal) : `${nextDiscountVal}%`)
      : c.value_label;
    const nextShowInCart = showInCart !== undefined ? (showInCart ? 1 : 0) : (c.show_in_cart ?? 1);

    await pool.query(
      `UPDATE coupons
       SET code = ?, status = ?, title = ?, type = ?, value_label = ?, discount_value = ?, min_purchase = ?, usage_limit = ?, start_date = ?, end_date = ?, show_in_cart = ?
       WHERE id = ?`,
      [
        nextCode,
        status ?? c.status,
        title ?? c.title,
        nextType,
        nextValueLabel,
        nextDiscountVal,
        nextMinPurchase,
        usageLimit !== undefined ? Number(usageLimit) : c.usage_limit,
        startDate ?? c.start_date,
        endDate ?? c.end_date,
        nextShowInCart,
        req.params.id,
      ]
    );
    const [updated] = await pool.query(`SELECT * FROM coupons WHERE id = ?`, [req.params.id]);
    await logActivity("Coupon Updated", "Admin (John Doe)", nextCode, `Updated coupon (${status ?? c.status})`, "discounts");
    res.json(formatCouponRow(updated[0], []));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE coupon
router.delete("/:id", async (req, res) => {
  try {
    await pool.query(`DELETE FROM coupons WHERE id = ?`, [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
