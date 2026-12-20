const express = require("express");
const pool = require("../db/pool");
const { formatINR, formatDateTimeDDMMYYYY, getTodayFormatted, logActivity } = require("../utils/helpers");

const router = express.Router();

// Ensure media_files, sub_category, color_variants, and highlights columns exist on products
pool.query(`ALTER TABLE products ADD COLUMN media_files LONGTEXT NULL`).catch(() => { });
pool.query(`ALTER TABLE products ADD COLUMN sub_category VARCHAR(255) NULL`).catch(() => { });
pool.query(`ALTER TABLE products ADD COLUMN color_variants LONGTEXT NULL`).catch(() => { });
pool.query(`ALTER TABLE products ADD COLUMN highlights LONGTEXT NULL`).catch(() => { });
pool.query(`ALTER TABLE product_reviews ADD COLUMN attachments LONGTEXT NULL`).catch(() => { });

function parseReviewAttachments(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(parsed) ? parsed.filter((a) => a && a.url) : [];
  } catch {
    return [];
  }
}

async function syncProductReviews(productId, reviews, dateLabel) {
  if (!Array.isArray(reviews)) return;
  await pool.query(`DELETE FROM product_reviews WHERE product_id = ?`, [productId]);
  const valid = reviews.filter((r) => r && String(r.customerName || r.user || "").trim());
  for (let i = 0; i < valid.length; i++) {
    const r = valid[i];
    const revId = r.id ? String(r.id) : `REV-${productId}-${Date.now()}-${i}`;
    const ratingVal = Math.min(5, Math.max(1, parseInt(r.rating, 10) || 5));
    const atts = Array.isArray(r.attachments) ? r.attachments.filter((a) => a && a.url) : [];
    await pool.query(
      `INSERT INTO product_reviews (id, product_id, customer_name, customer_email, rating, review_date, comment, attachments)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        revId,
        productId,
        String(r.customerName || r.user).trim(),
        String(r.customerEmail || "").trim(),
        ratingVal,
        r.date || dateLabel,
        String(r.comment).trim(),
        JSON.stringify(atts),
      ]
    );
  }
  const avgRating = valid.length > 0
    ? Number((valid.reduce((sum, r) => sum + Math.min(5, Math.max(1, parseInt(r.rating, 10) || 5)), 0) / valid.length).toFixed(1))
    : 0;
  await pool.query(`UPDATE products SET reviews_count = ?, rating = ? WHERE id = ?`, [valid.length, avgRating, productId]);
}

function parseHighlights(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((h) => String(h || "").trim()).filter(Boolean);
  } catch {
    return [];
  }
}

function parseColorVariants(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v) => v && String(v.color || "").trim())
      .map((v) => ({
        color: String(v.color).trim(),
        price: Math.max(0, Number(String(v.price ?? "").replace(/[^0-9.]/g, "")) || 0),
        stock: Math.max(0, parseInt(v.stock, 10) || 0),
      }));
  } catch {
    return [];
  }
}

function parseMediaFiles(raw, fallbackImg) {
  if (raw) {
    try {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch { }
  }
  return fallbackImg && String(fallbackImg).startsWith("http")
    ? [{ type: "image", url: fallbackImg, name: "Product Image" }]
    : [];
}

function formatProductRow(p, reviews = []) {
  let features = [];
  try {
    features = typeof p.features === "string" ? JSON.parse(p.features) : p.features || [];
  } catch {
    features = [];
  }

  const priceNum = Number(p.price) || 0;
  const costNum = Number(p.cost_price) || Math.round(priceNum * 0.78);
  const origNum = Number(p.original_price) || 0;

  return {
    id: p.id,
    name: p.name,
    category: p.category,
    subCategory: p.sub_category || "",
    subCategorySlug: p.sub_category ? String(p.sub_category).toLowerCase().replace(/[^a-z0-9]+/g, "-") : "",
    categorySlug: p.category_slug || "",
    sku: p.sku,
    date: p.created_at ? formatDateTimeDDMMYYYY(p.created_at) : (p.date_label || ""),
    createdAt: p.created_at ? new Date(p.created_at).toISOString() : null,
    updatedAt: (p.updated_at || p.created_at) ? new Date(p.updated_at || p.created_at).toISOString() : null,
    // Website numeric fields
    price: priceNum,
    originalPrice: origNum,
    costPrice: costNum,
    // Admin display fields
    adminCostPrice: `${formatINR(costNum)}.00`,
    sellPrice: origNum > 0 ? `Sell Price ${formatINR(origNum)}.00` : "",
    stock: p.stock,
    status: p.status,
    badge: p.badge || "",
    img: p.img || "",
    mediaFiles: parseMediaFiles(p.media_files, p.img),
    colorVariants: parseColorVariants(p.color_variants),
    highlights: parseHighlights(p.highlights),
    rating: reviews.length > 0
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1))
      : 0,
    reviewsCount: reviews.length || Number(p.reviews_count) || 0,
    description: p.description || "",
    features,
    reviews: reviews.map((r) => ({
      id: r.id,
      user: r.customer_name,
      customerName: r.customer_name,
      customerEmail: r.customer_email || "",
      rating: r.rating,
      date: r.created_at ? formatDateTimeDDMMYYYY(r.created_at) : r.review_date,
      comment: r.comment,
      attachments: parseReviewAttachments(r.attachments),
    })),
  };
}

// GET all products
router.get("/", async (req, res) => {
  try {
    const [products] = await pool.query(`SELECT * FROM products ORDER BY id DESC`);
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
      subCategory,
      categorySlug,
      sku,
      costPrice,
      price,
      originalPrice,
      sellPrice,
      stock,
      status,
      badge,
      img,
      mediaFiles,
      colorVariants,
      highlights,
      description,
      features,
      reviews,
    } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ error: "Product name and price are required" });
    }

    const { dateLabel } = getTodayFormatted();
    const numericPrice = Number(String(price).replace(/[^0-9.]/g, "")) || 0;
    const numericCost = Number(String(costPrice || Math.round(numericPrice * 0.78)).replace(/[^0-9.]/g, "")) || 0;
    const rawOrig = originalPrice !== undefined ? originalPrice : sellPrice;
    const numericOrig = rawOrig !== undefined && String(rawOrig).trim() !== ""
      ? (Number(String(rawOrig).replace(/[^0-9.]/g, "")) || 0)
      : 0;
    const derivedSlug = categorySlug || (category || "").toLowerCase().split(" ")[0];

    const normalizedVariants = parseColorVariants(colorVariants);
    const computedStock = normalizedVariants.length > 0
      ? normalizedVariants.reduce((sum, v) => sum + v.stock, 0)
      : (Number(stock) || 0);
    const variantPrices = normalizedVariants.map((v) => v.price).filter((pr) => pr > 0);
    const effectivePrice = variantPrices.length > 0 ? Math.min(...variantPrices) : numericPrice;

    const normalizedHighlights = parseHighlights(highlights);

    const [result] = await pool.query(
      `INSERT INTO products (name, category, sub_category, category_slug, sku, cost_price, price, original_price, stock, status, badge, img, media_files, color_variants, highlights, rating, reviews_count, description, features, date_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, ?, ?)`,
      [
        name,
        category || "Electric Product",
        subCategory || "",
        derivedSlug,
        sku || `#KMI${Math.floor(100000 + Math.random() * 899999)}`,
        numericCost,
        effectivePrice,
        numericOrig,
        computedStock,
        status || "active",
        badge || "New",
        img || "",
        JSON.stringify(Array.isArray(mediaFiles) ? mediaFiles : []),
        JSON.stringify(normalizedVariants),
        JSON.stringify(normalizedHighlights),
        description || "",
        JSON.stringify(Array.isArray(features) ? features : []),
        dateLabel,
      ]
    );

    if (Array.isArray(reviews)) {
      await syncProductReviews(result.insertId, reviews, dateLabel);
    }
    const [created] = await pool.query(`SELECT * FROM products WHERE id = ?`, [result.insertId]);
    const [createdReviews] = await pool.query(`SELECT * FROM product_reviews WHERE product_id = ? ORDER BY created_at DESC`, [result.insertId]);
    await logActivity("Product Created", "Admin (John Doe)", name, `Added product SKU ${created[0].sku} at ₹${numericPrice}`, "products");
    res.status(201).json(formatProductRow(created[0], createdReviews));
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
      subCategory,
      categorySlug,
      sku,
      costPrice,
      price,
      originalPrice,
      sellPrice,
      stock,
      status,
      badge,
      img,
      mediaFiles,
      colorVariants,
      highlights,
      description,
      features,
      reviews,
    } = req.body;

    const numericPrice = price !== undefined ? Number(String(price).replace(/[^0-9.]/g, "")) : Number(p.price);
    const numericCost = costPrice !== undefined ? Number(String(costPrice).replace(/[^0-9.]/g, "")) : Number(p.cost_price);
    const rawOrig = originalPrice !== undefined ? originalPrice : sellPrice;
    const numericOrig = rawOrig !== undefined
      ? (String(rawOrig).trim() === "" ? 0 : (Number(String(rawOrig).replace(/[^0-9.]/g, "")) || 0))
      : Number(p.original_price);

    const normalizedVariants = colorVariants !== undefined ? parseColorVariants(colorVariants) : null;
    const computedStock = normalizedVariants && normalizedVariants.length > 0
      ? normalizedVariants.reduce((sum, v) => sum + v.stock, 0)
      : (stock !== undefined ? Number(stock) : p.stock);
    const variantPrices = normalizedVariants ? normalizedVariants.map((v) => v.price).filter((pr) => pr > 0) : [];
    const effectivePrice = variantPrices.length > 0 ? Math.min(...variantPrices) : numericPrice;

    const normalizedHighlights = highlights !== undefined ? parseHighlights(highlights) : null;

    await pool.query(
      `UPDATE products SET name = ?, category = ?, sub_category = ?, category_slug = ?, sku = ?, cost_price = ?, price = ?, original_price = ?, stock = ?, status = ?, badge = ?, img = ?, media_files = ?, color_variants = ?, highlights = ?, description = ?, features = ?
       WHERE id = ?`,
      [
        name ?? p.name,
        category ?? p.category,
        subCategory !== undefined ? subCategory : (p.sub_category || ""),
        categorySlug ?? p.category_slug,
        sku ?? p.sku,
        numericCost,
        effectivePrice,
        numericOrig,
        computedStock,
        status ?? p.status,
        badge ?? p.badge,
        img ?? p.img,
        mediaFiles !== undefined ? JSON.stringify(Array.isArray(mediaFiles) ? mediaFiles : []) : (typeof p.media_files === "string" ? p.media_files : JSON.stringify(p.media_files || [])),
        normalizedVariants !== null ? JSON.stringify(normalizedVariants) : (typeof p.color_variants === "string" ? p.color_variants : JSON.stringify(p.color_variants || [])),
        normalizedHighlights !== null ? JSON.stringify(normalizedHighlights) : (typeof p.highlights === "string" ? p.highlights : JSON.stringify(p.highlights || [])),
        description ?? p.description,
        features !== undefined ? JSON.stringify(features) : (typeof p.features === "string" ? p.features : JSON.stringify(p.features || [])),
        req.params.id,
      ]
    );

    if (reviews !== undefined) {
      const { dateLabel } = getTodayFormatted();
      await syncProductReviews(req.params.id, reviews, dateLabel);
    }

    const [updated] = await pool.query(`SELECT * FROM products WHERE id = ?`, [req.params.id]);
    const [updatedReviews] = await pool.query(`SELECT * FROM product_reviews WHERE product_id = ?`, [req.params.id]);
    await logActivity("Product Updated", "Admin (John Doe)", updated[0].name, `Updated stock/price/status`, "products");
    res.json(formatProductRow(updated[0], updatedReviews));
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
