const express = require("express");
const pool = require("../db/pool");
const { formatINR, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

function formatProductRow(p, reviews = []) {
  let features = [];
  try {
    features = typeof p.features === "string" ? JSON.parse(p.features) : p.features || [];
  } catch {
    features = [];
  }

  const priceNum = Number(p.price) || 0;
  const costNum = Number(p.cost_price) || Math.round(priceNum * 0.78);
  const origNum = Number(p.original_price) || Math.round(priceNum * 1.25);

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    categorySlug: p.category_slug || "",
    sku: p.sku,
    date: p.date_label || "Jan 01, 2024",
    // Website numeric fields
    price: priceNum,
    originalPrice: origNum,
    costPrice: costNum,
    // Admin display fields
    adminCostPrice: `${formatINR(costNum)}.00`,
    sellPrice: `Sell Price ${formatINR(priceNum)}.00`,
    stock: p.stock,
    status: p.status,
    badge: p.badge || "",
    img: p.img || "",
    rating: Number(p.rating) || 4.8,
    reviewsCount: p.reviews_count || reviews.length,
    description: p.description || "",
    features,
    reviews: reviews.map((r) => ({
      id: r.id,
      user: r.customer_name,
      customerName: r.customer_name,
      customerEmail: r.customer_email || "",
      rating: r.rating,
      date: r.review_date,
      comment: r.comment,
    })),
  };
}

// GET all products
router.get("/", async (req, res) => {
  try {
    const [products] = await pool.query(`SELECT * FROM products ORDER BY id ASC`);
    const [reviews] = await pool.query(`SELECT * FROM product_reviews ORDER BY created_at DESC`);
    const revMap = {};
    for (const r of reviews) {
      if (!revMap[r.product_id]) revMap[r.product_id] = [];
      revMap[r.product_id].push(r);
    }
    res.json(products.map((p) => formatProductRow(p, revMap[p.id] || [])));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single product
router.get("/:id", async (req, res) => {
  try {
    const [rows] = await pool.query(`SELECT * FROM products WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "Product not found" });
    const [reviews] = await pool.query(`SELECT * FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC`, [req.params.id]);
    res.json(formatProductRow(rows[0], reviews));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create product (Admin)
router.post("/", async (req, res) => {
  try {
    const {
      name,
      category,
      categorySlug,
      sku,
      costPrice,
      price,
      originalPrice,
      stock,
      status,
      badge,
      img,
      description,
      features,
    } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: "Product name and price are required" });
    }

    const { dateLabel } = getTodayFormatted();
    const numericPrice = Number(String(price).replace(/[^0-9.]/g, "")) || 0;
    const numericCost = Number(String(costPrice || Math.round(numericPrice * 0.78)).replace(/[^0-9.]/g, "")) || 0;
    const numericOrig = Number(String(originalPrice || Math.round(numericPrice * 1.25)).replace(/[^0-9.]/g, "")) || 0;
    const derivedSlug = categorySlug || (category || "").toLowerCase().split(" ")[0];

    const [result] = await pool.query(
      `INSERT INTO products (name, category, category_slug, sku, cost_price, price, original_price, stock, status, badge, img, rating, reviews_count, description, features, date_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4.8, 0, ?, ?, ?)`,
      [
        name,
        category || "Electric Product",
        derivedSlug,
        sku || `#KMI${Math.floor(100000 + Math.random() * 899999)}`,
        numericCost,
        numericPrice,
        numericOrig,
        Number(stock) || 0,
        status || "active",
        badge || "New",
        img || "",
        description || "",
        JSON.stringify(Array.isArray(features) ? features : []),
        dateLabel,
      ]
    );

    const [created] = await pool.query(`SELECT * FROM products WHERE id = ?`, [result.insertId]);
    await logActivity("Product Created", "Admin (John Doe)", name, `Added product SKU ${created[0].sku} at ₹${numericPrice}`, "products");
    res.status(201).json(formatProductRow(created[0], []));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update product (Admin)
router.put("/:id", async (req, res) => {
  try {
    const [existing] = await pool.query(`SELECT * FROM products WHERE id = ?`, [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: "Product not found" });
    const p = existing[0];

    const {
      name,
      category,
      categorySlug,
      sku,
      costPrice,
      price,
      originalPrice,
      stock,
      status,
      badge,
      img,
      description,
      features,
    } = req.body;

    const numericPrice = price !== undefined ? Number(String(price).replace(/[^0-9.]/g, "")) : Number(p.price);
    const numericCost = costPrice !== undefined ? Number(String(costPrice).replace(/[^0-9.]/g, "")) : Number(p.cost_price);
    const numericOrig = originalPrice !== undefined ? Number(String(originalPrice).replace(/[^0-9.]/g, "")) : Number(p.original_price);

    await pool.query(
      `UPDATE products SET name = ?, category = ?, category_slug = ?, sku = ?, cost_price = ?, price = ?, original_price = ?, stock = ?, status = ?, badge = ?, img = ?, description = ?, features = ?
       WHERE id = ?`,
      [
        name ?? p.name,
        category ?? p.category,
        categorySlug ?? p.category_slug,
        sku ?? p.sku,
        numericCost,
        numericPrice,
        numericOrig,
        stock !== undefined ? Number(stock) : p.stock,
        status ?? p.status,
        badge ?? p.badge,
        img ?? p.img,
        description ?? p.description,
        features !== undefined ? JSON.stringify(features) : (typeof p.features === "string" ? p.features : JSON.stringify(p.features || [])),
        req.params.id,
      ]
    );

    const [updated] = await pool.query(`SELECT * FROM products WHERE id = ?`, [req.params.id]);
    const [reviews] = await pool.query(`SELECT * FROM product_reviews WHERE product_id = ?`, [req.params.id]);
    await logActivity("Product Updated", "Admin (John Doe)", updated[0].name, `Updated stock/price/status`, "products");
    res.json(formatProductRow(updated[0], reviews));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE product
router.delete("/:id", async (req, res) => {
  try {
    const [existing] = await pool.query(`SELECT name FROM products WHERE id = ?`, [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: "Product not found" });
    await pool.query(`DELETE FROM products WHERE id = ?`, [req.params.id]);
    await logActivity("Product Deleted", "Admin (John Doe)", existing[0].name, `Deleted product ID ${req.params.id}`, "products");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add review (Website)
router.post("/:id/reviews", async (req, res) => {
  try {
    const { user, customerName, customerEmail, rating, comment } = req.body;
    const revId = `rev-${req.params.id}-${Date.now()}`;
    const { webDateLabel } = getTodayFormatted();
    const reviewer = user || customerName || "Verified Buyer";

    await pool.query(
      `INSERT INTO product_reviews (id, product_id, customer_name, customer_email, rating, review_date, comment)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [revId, req.params.id, reviewer, customerEmail || "", Number(rating) || 5, webDateLabel, comment || ""]
    );

    const [stats] = await pool.query(
      `SELECT COUNT(*) AS cnt, AVG(rating) AS avgRating FROM product_reviews WHERE product_id = ?`,
      [req.params.id]
    );
    await pool.query(
      `UPDATE products SET reviews_count = ?, rating = ? WHERE id = ?`,
      [stats[0].cnt, Number(stats[0].avgRating || 5).toFixed(2), req.params.id]
    );

    res.status(201).json({
      id: revId,
      user: reviewer,
      customerName: reviewer,
      rating: Number(rating) || 5,
      date: webDateLabel,
      comment: comment || "",
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
