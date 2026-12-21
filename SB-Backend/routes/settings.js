const express = require("express");
const pool = require("../db/pool");
const { setTrackingEnabledState } = require("./analytics");

const router = express.Router();

// Ensure app_settings table exists
pool
  .query(
    `CREATE TABLE IF NOT EXISTS app_settings (
      setting_key VARCHAR(100) PRIMARY KEY,
      setting_value LONGTEXT NULL,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`
  )
  .catch(() => { });

async function readSetting(key, fallback) {
  const [rows] = await pool.query(`SELECT setting_value FROM app_settings WHERE setting_key = ? LIMIT 1`, [key]);
  if (rows.length === 0 || rows[0].setting_value == null) return fallback;
  try {
    return JSON.parse(rows[0].setting_value);
  } catch {
    return fallback;
  }
}

async function writeSetting(key, value) {
  const serialized = JSON.stringify(value);
  await pool.query(
    `INSERT INTO app_settings (setting_key, setting_value)
     VALUES (?, ?)
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [key, serialized]
  );
}

// GET /api/settings
router.get("/", async (req, res) => {
  try {
    const trackingPageEnabled = await readSetting("trackingPageEnabled", true);
    const deliveryCharges = await readSetting("deliveryCharges", []);
    const lowStockAlerts = await readSetting("lowStockAlerts", {
      enabled: true,
      warningThreshold: 10,
      criticalThreshold: 5,
    });
    const defaultDeliveryCharge = await readSetting("defaultDeliveryCharge", {
      enabled: true,
      amount: 99,
    });
    const gatewayFee = await readSetting("gatewayFee", {
      type: "percent",
      value: 2,
    });
    res.json({
      trackingPageEnabled: Boolean(trackingPageEnabled),
      deliveryCharges: Array.isArray(deliveryCharges) ? deliveryCharges : [],
      lowStockAlerts: {
        enabled: lowStockAlerts?.enabled !== false,
        warningThreshold: Number(lowStockAlerts?.warningThreshold) || 10,
        criticalThreshold: Number(lowStockAlerts?.criticalThreshold) || 5,
      },
      defaultDeliveryCharge: {
        enabled: defaultDeliveryCharge?.enabled !== false,
        amount: Math.max(0, Number(defaultDeliveryCharge?.amount ?? 99) || 0),
      },
      gatewayFee: {
        type: gatewayFee?.type === "amount" ? "amount" : "percent",
        value: Math.max(0, Number(gatewayFee?.value ?? 2) || 0),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings
router.put("/", async (req, res) => {
  try {
    const { trackingPageEnabled, deliveryCharges, lowStockAlerts, defaultDeliveryCharge, gatewayFee } = req.body || {};
    if (trackingPageEnabled !== undefined) {
      await writeSetting("trackingPageEnabled", Boolean(trackingPageEnabled));
      setTrackingEnabledState(Boolean(trackingPageEnabled));
    }
    if (gatewayFee && typeof gatewayFee === "object") {
      const gfType = gatewayFee.type === "amount" ? "amount" : "percent";
      const rawVal = Number(gatewayFee.value);
      if (!Number.isFinite(rawVal) || rawVal < 0) {
        return res.status(400).json({ error: "Gateway fee must be a valid non-negative number" });
      }
      const gfValue = gfType === "percent" ? Math.min(100, rawVal) : rawVal;
      await writeSetting("gatewayFee", { type: gfType, value: gfValue });
    }
    if (defaultDeliveryCharge && typeof defaultDeliveryCharge === "object") {
      await writeSetting("defaultDeliveryCharge", {
        enabled: defaultDeliveryCharge.enabled !== false,
        amount: Math.max(0, Number(defaultDeliveryCharge.amount) || 0),
      });
    }
    if (lowStockAlerts && typeof lowStockAlerts === "object") {
      await writeSetting("lowStockAlerts", {
        enabled: lowStockAlerts.enabled !== false,
        warningThreshold: Math.max(1, Number(lowStockAlerts.warningThreshold) || 10),
        criticalThreshold: Math.max(1, Number(lowStockAlerts.criticalThreshold) || 5),
      });
    }
    if (Array.isArray(deliveryCharges)) {
      const normalized = deliveryCharges.map((d) => {
        const chargeType = d.chargeType === "amount" ? "amount" : "percent";
        const percent = chargeType === "percent" ? Math.max(0, Math.min(100, Number(d.percent) || 0)) : 0;
        const amount = chargeType === "amount" ? Math.max(0, Number(d.amount) || 0) : 0;
        return {
          categoryId: String(d.categoryId || ""),
          categoryName: String(d.categoryName || ""),
          enabled: Boolean(d.enabled),
          chargeType,
          percent,
          amount,
        };
      });
      await writeSetting("deliveryCharges", normalized);
    }

    const updatedTracking = await readSetting("trackingPageEnabled", true);
    const updatedCharges = await readSetting("deliveryCharges", []);
    const updatedLowStock = await readSetting("lowStockAlerts", {
      enabled: true,
      warningThreshold: 10,
      criticalThreshold: 5,
    });
    const updatedDefaultCharge = await readSetting("defaultDeliveryCharge", {
      enabled: true,
      amount: 99,
    });
    const updatedGatewayFee = await readSetting("gatewayFee", {
      type: "percent",
      value: 2,
    });
    res.json({
      trackingPageEnabled: Boolean(updatedTracking),
      deliveryCharges: Array.isArray(updatedCharges) ? updatedCharges : [],
      lowStockAlerts: {
        enabled: updatedLowStock?.enabled !== false,
        warningThreshold: Number(updatedLowStock?.warningThreshold) || 10,
        criticalThreshold: Number(updatedLowStock?.criticalThreshold) || 5,
      },
      defaultDeliveryCharge: {
        enabled: updatedDefaultCharge?.enabled !== false,
        amount: Math.max(0, Number(updatedDefaultCharge?.amount ?? 99) || 0),
      },
      gatewayFee: {
        type: updatedGatewayFee?.type === "amount" ? "amount" : "percent",
        value: Math.max(0, Number(updatedGatewayFee?.value ?? 2) || 0),
      },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Default Home Page Design config
const DEFAULT_HOME_DESIGN = {
  banners: [
    {
      id: "banner-1",
      imageUrl: "",
      linkUrl: "/shop",
      tagText: "NEW SEASON",
      title: "Discover Everyday Essentials",
      subtitle: "Curated collections tailored for you",
      buttonText: "Shop Now",
      active: true,
    },
  ],
  sections: [
    {
      id: "sec-favorites",
      tagLine: "TOP RATED",
      title: "Customer Favorites & Top Picks",
      sourceType: "products",
      categoryId: "",
      subCategory: "",
      productIds: [],
      active: true,
    },
    {
      id: "sec-music",
      tagLine: "FEATURED COLLECTION",
      title: "Electric & Acoustic Collection",
      sourceType: "category",
      categoryId: "",
      subCategory: "",
      productIds: [],
      active: true,
    },
    {
      id: "sec-footwear",
      tagLine: "TRENDING NOW",
      title: "Footwear & Sneaker Drops",
      sourceType: "category",
      categoryId: "",
      subCategory: "",
      productIds: [],
      active: true,
    },
    {
      id: "sec-under-5000",
      tagLine: "POCKET FRIENDLY PICKS",
      title: "Under ₹5,000 Everyday Essentials",
      sourceType: "products",
      categoryId: "",
      subCategory: "",
      productIds: [],
      active: true,
    },
  ],
};

// GET /api/settings/home-design (use ?live=1 for published storefront version)
router.get("/home-design", async (req, res) => {
  try {
    const isLive = req.query.live === "1" || req.query.live === "true";
    const key = isLive ? "homePageDesignPublished" : "homePageDesign";
    const fallback = isLive ? { items: [], banners: [], sections: [] } : DEFAULT_HOME_DESIGN;
    const saved = await readSetting(key, fallback);
    res.json({
      items: Array.isArray(saved?.items) ? saved.items : null,
      banners: Array.isArray(saved?.banners) ? saved.banners : fallback.banners,
      sections: Array.isArray(saved?.sections) ? saved.sections : fallback.sections,
      publishedAt: saved?.publishedAt || null,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/settings/home-design (saves Draft)
router.put("/home-design", async (req, res) => {
  try {
    const { items, banners, sections } = req.body || {};
    const payload = {
      items: Array.isArray(items) ? items : [],
      banners: Array.isArray(banners) ? banners : [],
      sections: Array.isArray(sections) ? sections : [],
    };
    await writeSetting("homePageDesign", payload);
    res.json({ ok: true, ...payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/settings/home-design/publish (publishes Draft to Live)
router.post("/home-design/publish", async (req, res) => {
  try {
    const { items, banners, sections } = req.body || {};
    const draft = Array.isArray(items)
      ? {
          items,
          banners: Array.isArray(banners) ? banners : items.filter((i) => i.kind === "banner"),
          sections: Array.isArray(sections) ? sections : items.filter((i) => i.kind === "section"),
        }
      : await readSetting("homePageDesign", { items: [], banners: [], sections: [] });
    const publishedAt = new Date().toISOString();
    const payload = { ...draft, publishedAt };
    await writeSetting("homePageDesign", draft);
    await writeSetting("homePageDesignPublished", payload);
    res.json({ ok: true, publishedAt, ...payload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
