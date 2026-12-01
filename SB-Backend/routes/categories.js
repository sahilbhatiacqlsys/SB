const express = require("express");
const pool = require("../db/pool");
const { logActivity } = require("../utils/helpers");

const router = express.Router();

// GET all categories with subCategories
router.get("/", async (req, res) => {
  try {
    const [cats] = await pool.query(`SELECT * FROM categories ORDER BY sort_order ASC, id ASC`);
    const [subs] = await pool.query(`SELECT * FROM sub_categories ORDER BY sort_order ASC, id ASC`);
    const subMap = {};
    for (const s of subs) {
      if (!subMap[s.category_id]) subMap[s.category_id] = [];
      subMap[s.category_id].push(s);
    }

    res.json(
      cats.map((c) => ({
        id: c.id,
        webId: c.web_id,
        name: c.name,
        slug: c.slug,
        icon: c.icon || "📦",
        count: c.item_count || 0,
        description: c.description || "",
        status: c.status,
        subCategories: (subMap[c.id] || []).map((s) => s.name),
        subCategoryObjects: (subMap[c.id] || []).map((s) => ({ id: s.slug, name: s.name, slug: s.slug, dbId: s.id })),
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create category
router.post("/", async (req, res) => {
  try {
    const { name, slug, icon, description, status, subCategories } = req.body;
    if (!name) return res.status(400).json({ error: "Category name is required" });
    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const webId = finalSlug.split("-")[0] || finalSlug;

    const [result] = await pool.query(
      `INSERT INTO categories (web_id, slug, name, icon, description, status, item_count) VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [webId, finalSlug, name, icon || "📦", description || "", status || "active"]
    );

    const catId = result.insertId;
    if (Array.isArray(subCategories)) {
      for (const subName of subCategories) {
        if (!subName) continue;
        const subSlug = String(subName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        await pool.query(`INSERT INTO sub_categories (category_id, slug, name) VALUES (?, ?, ?)`, [catId, subSlug, subName]);
      }
    }

    await logActivity("Category Created", "Admin (John Doe)", name, `Created category /${finalSlug}`, "categories");
    res.status(201).json({
      id: catId,
      webId,
      name,
      slug: finalSlug,
      icon: icon || "📦",
      count: 0,
      description: description || "",
      status: status || "active",
      subCategories: subCategories || [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT reorder categories
router.put("/reorder", async (req, res) => {
  try {
    const { orderedIds } = req.body;
    if (!Array.isArray(orderedIds)) {
      return res.status(400).json({ error: "orderedIds array is required" });
    }
    for (let i = 0; i < orderedIds.length; i++) {
      await pool.query(`UPDATE categories SET sort_order = ? WHERE id = ?`, [i, orderedIds[i]]);
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update category
router.put("/:id", async (req, res) => {
  try {
    const [existing] = await pool.query(`SELECT * FROM categories WHERE id = ?`, [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: "Category not found" });
    const c = existing[0];

    const { name, slug, icon, description, status, subCategories } = req.body;
    await pool.query(
      `UPDATE categories SET name = ?, slug = ?, icon = ?, description = ?, status = ? WHERE id = ?`,
      [name ?? c.name, slug ?? c.slug, icon ?? c.icon, description ?? c.description, status ?? c.status, req.params.id]
    );

    if (Array.isArray(subCategories)) {
      await pool.query(`DELETE FROM sub_categories WHERE category_id = ?`, [req.params.id]);
      for (let i = 0; i < subCategories.length; i++) {
        const subName = subCategories[i];
        if (!subName) continue;
        const subSlug = String(subName).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        await pool.query(`INSERT INTO sub_categories (category_id, slug, name, sort_order) VALUES (?, ?, ?, ?)`, [req.params.id, subSlug, subName, i]);
      }
    }

    await logActivity("Category Updated", "Admin (John Doe)", name ?? c.name, `Updated category settings`, "categories");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE category
router.delete("/:id", async (req, res) => {
  try {
    await pool.query(`DELETE FROM categories WHERE id = ?`, [req.params.id]);
    await logActivity("Category Deleted", "Admin (John Doe)", `ID ${req.params.id}`, "Deleted category", "categories");
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
