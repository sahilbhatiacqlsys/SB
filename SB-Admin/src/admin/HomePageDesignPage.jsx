import React, { useState, useEffect, useRef } from "react";
import { apiFetch } from "../api/client";

const makeId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

function PreviewProductCard({ p }) {
  const [hovered, setHovered] = useState(false);
  const [mediaIdx, setMediaIdx] = useState(0);
  const touchStartX = useRef(null);

  const mediaList = [];
  const pushUnique = (url, type) => {
    if (!url || mediaList.some((m) => m.url === url)) return;
    const isVideo = type === "video" || String(url).startsWith("data:video/") || /\.(mp4|webm|ogg)(\?|$)/i.test(String(url));
    mediaList.push({ url, isVideo });
  };

  if (Array.isArray(p.mediaFiles)) {
    p.mediaFiles.forEach((m) => {
      if (typeof m === "string") pushUnique(m);
      else if (m && (m.url || m.src)) pushUnique(m.url || m.src, m.type || m.mediaType);
    });
  }
  pushUnique(p.img || p.image || p.thumbnail);

  useEffect(() => {
    if (!hovered || mediaList.length <= 1) return;
    const timer = setInterval(() => {
      setMediaIdx((prev) => (prev + 1) % mediaList.length);
    }, 1600);
    return () => clearInterval(timer);
  }, [hovered, mediaList.length]);

  const current = mediaList[mediaIdx % Math.max(mediaList.length, 1)];
  const price = Number(p.price || 0);
  const orig = Number(p.originalPrice || 0);
  const discountPct = orig > price && price > 0 ? Math.round(((orig - price) / orig) * 100) : 0;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setMediaIdx(0);
      }}
      style={{
        background: "#0d111a",
        border: `1px solid ${hovered ? "rgba(96,165,250,0.45)" : "rgba(255,255,255,0.08)"}`,
        borderRadius: "14px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        transform: hovered ? "translateY(-3px)" : "none",
        boxShadow: hovered ? "0 12px 28px rgba(0,0,0,0.45)" : "none",
        transition: "all 0.2s ease",
      }}
    >
      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches?.[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current == null || mediaList.length <= 1) return;
          const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
          const delta = touchStartX.current - endX;
          touchStartX.current = null;
          if (Math.abs(delta) < 35) return;
          setMediaIdx((prev) =>
            delta > 0 ? (prev + 1) % mediaList.length : (prev - 1 + mediaList.length) % mediaList.length
          );
        }}
        style={{
          position: "relative",
          height: "195px",
          background: "#161b29",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {current ? (
          current.isVideo ? (
            <video
              key={current.url}
              src={current.url}
              autoPlay
              muted
              loop
              playsInline
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <img
              src={current.url}
              alt={p.name || p.title}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                transform: hovered ? "scale(1.04)" : "scale(1)",
                transition: "transform 0.35s ease",
              }}
            />
          )
        ) : (
          <span style={{ fontSize: "2rem", opacity: 0.35 }}>🛍️</span>
        )}

        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            display: "flex",
            flexDirection: "column",
            gap: "5px",
            alignItems: "flex-start",
          }}
        >
          {p.badge && (
            <span
              style={{
                background: "rgba(59,130,246,0.9)",
                color: "#fff",
                fontSize: "0.62rem",
                fontWeight: 800,
                padding: "0.18rem 0.5rem",
                borderRadius: "999px",
                letterSpacing: "0.4px",
                textTransform: "uppercase",
              }}
            >
              {p.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span
              style={{
                background: "rgba(34,197,94,0.22)",
                border: "1px solid rgba(34,197,94,0.45)",
                color: "#4ade80",
                fontSize: "0.62rem",
                fontWeight: 800,
                padding: "0.16rem 0.48rem",
                borderRadius: "999px",
              }}
            >
              -{discountPct}% OFF
            </span>
          )}
        </div>

        <span
          style={{
            position: "absolute",
            top: "10px",
            right: "10px",
            width: "28px",
            height: "28px",
            borderRadius: "50%",
            background: "rgba(0,0,0,0.55)",
            border: "1px solid rgba(255,255,255,0.18)",
            color: "#fff",
            fontSize: "0.85rem",
            display: "grid",
            placeItems: "center",
          }}
        >
          ♡
        </span>

        {mediaList.length > 1 && (
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              gap: "5px",
              padding: "3px 7px",
              borderRadius: "999px",
              background: "rgba(0,0,0,0.45)",
              backdropFilter: "blur(4px)",
            }}
          >
            {mediaList.map((m, mi) => (
              <button
                key={mi}
                type="button"
                aria-label={`View media ${mi + 1}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setMediaIdx(mi);
                }}
                style={{
                  width: mi === mediaIdx ? "14px" : "6px",
                  height: "6px",
                  borderRadius: "999px",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  background: mi === mediaIdx ? "#60a5fa" : "rgba(255,255,255,0.5)",
                  transition: "all 0.2s ease",
                }}
              />
            ))}
          </div>
        )}
      </div>

      <div style={{ padding: "0.8rem", display: "flex", flexDirection: "column", flex: 1 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "0.4rem",
            marginBottom: "0.35rem",
            fontSize: "0.7rem",
          }}
        >
          <span
            style={{
              color: "#60a5fa",
              fontWeight: 600,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {p.category || "Category"}
            {p.subCategory ? ` › ${p.subCategory}` : ""}
          </span>
          <span style={{ color: "#fbbf24", fontWeight: 700, whiteSpace: "nowrap" }}>
            ★ {Number(p.rating || 0)}{" "}
            <span style={{ color: "#9ca3af", fontWeight: 400 }}>
              ({Number(p.reviewsCount || 0)})
            </span>
          </span>
        </div>

        <div
          style={{
            fontSize: "0.84rem",
            fontWeight: 700,
            color: "#fff",
            lineHeight: 1.35,
            minHeight: "2.3em",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            marginBottom: "0.65rem",
          }}
        >
          {p.name || p.title}
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem", marginBottom: "0.7rem", marginTop: "auto" }}>
          <span style={{ fontSize: "0.95rem", fontWeight: 800, color: "#fff" }}>
            ₹{price.toLocaleString("en-IN")}
          </span>
          {orig > price && (
            <span style={{ fontSize: "0.74rem", color: "#6b7280", textDecoration: "line-through" }}>
              ₹{orig.toLocaleString("en-IN")}
            </span>
          )}
        </div>

        <div
          style={{
            width: "100%",
            padding: "0.48rem",
            borderRadius: "8px",
            background: "#2563eb",
            color: "#fff",
            fontSize: "0.78rem",
            fontWeight: 700,
            textAlign: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "0.35rem",
          }}
        >
          🛍️ Add to Cart
        </div>
      </div>
    </div>
  );
}

const createEmptySlide = () => ({
  id: makeId("slide"),
  imageUrl: "",
  linkUrl: "",
  tagText: "",
  title: "",
  subtitle: "",
  buttonText: "",
});

const createBannerBlock = () => ({
  id: makeId("banner"),
  kind: "banner",
  tagLine: "",
  label: "",
  active: true,
  slides: [createEmptySlide()],
});

const createSectionBlock = () => ({
  id: makeId("sec"),
  kind: "section",
  tagLine: "",
  title: "",
  sourceType: "products",
  categoryId: "",
  subCategory: "",
  productIds: [],
  active: true,
});

function normalizeLoadedItems(designRes) {
  if (Array.isArray(designRes?.items) && designRes.items.length > 0) {
    return designRes.items.map((item) => {
      if (item.kind === "banner") {
        const slides = Array.isArray(item.slides) && item.slides.length > 0
          ? item.slides
          : [
              {
                id: makeId("slide"),
                imageUrl: item.imageUrl || "",
                linkUrl: item.linkUrl || "",
                tagText: item.tagText || "",
                title: item.title || "",
                subtitle: item.subtitle || "",
                buttonText: item.buttonText || "",
              },
            ];
        return { ...item, slides };
      }
      return { ...item, kind: "section" };
    });
  }

  const combined = [];
  if (Array.isArray(designRes?.banners)) {
    designRes.banners.forEach((b, i) => {
      combined.push({
        id: b.id || makeId("banner"),
        kind: "banner",
        label: b.title || `Banner #${i + 1}`,
        active: b.active !== false,
        slides: Array.isArray(b.slides) && b.slides.length > 0
          ? b.slides
          : [
              {
                id: makeId("slide"),
                imageUrl: b.imageUrl || "",
                linkUrl: b.linkUrl || "",
                tagText: b.tagText || "",
                title: b.title || "",
                subtitle: b.subtitle || "",
                buttonText: b.buttonText || "",
              },
            ],
      });
    });
  }
  if (Array.isArray(designRes?.sections)) {
    designRes.sections.forEach((s) => {
      combined.push({ ...s, kind: "section" });
    });
  }
  return combined;
}

export default function HomePageDesignPage() {
  const [items, setItems] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [productSearches, setProductSearches] = useState({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSlides, setPreviewSlides] = useState({});
  const [collapsedIds, setCollapsedIds] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [expandedPreviewSections, setExpandedPreviewSections] = useState({});

  const toggleCollapse = (id) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    if (type !== "error") {
      setTimeout(() => setToast(null), 3200);
    }
  };

  useEffect(() => {
    if (!previewOpen) return;
    const multiBanners = items.filter(
      (i) => i.active !== false && i.kind === "banner" && Array.isArray(i.slides) && i.slides.length > 1
    );
    if (multiBanners.length === 0) return;
    const timer = setInterval(() => {
      setPreviewSlides((prev) => {
        const next = { ...prev };
        multiBanners.forEach((b) => {
          const cur = prev[b.id] || 0;
          next[b.id] = (cur + 1) % b.slides.length;
        });
        return next;
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [previewOpen, items]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [designRes, prodRes, catRes] = await Promise.all([
          apiFetch("/settings/home-design").catch(() => null),
          apiFetch("/products").catch(() => []),
          apiFetch("/categories").catch(() => []),
        ]);
        if (!active) return;

        setItems(normalizeLoadedItems(designRes));

        const prodList = Array.isArray(prodRes)
          ? prodRes
          : Array.isArray(prodRes?.products)
          ? prodRes.products
          : Array.isArray(prodRes?.data)
          ? prodRes.data
          : [];
        setProducts(prodList);

        const catList = Array.isArray(catRes)
          ? catRes
          : Array.isArray(catRes?.categories)
          ? catRes.categories
          : Array.isArray(catRes?.data)
          ? catRes.data
          : [];
        setCategories(catList);
      } catch (err) {
        if (active) showToast(err.message || "Failed to load home page design", "error");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const validateItems = () => {
    const errs = [];
    const nextFieldErrors = {};
    const invalidIds = {};

    if (items.length === 0) {
      errs.push("Add at least 1 Banner or Section before saving.");
    }

    items.forEach((item, idx) => {
      const label = item.kind === "banner" ? `Banner #${idx + 1}` : `Section #${idx + 1}`;
      if (item.kind === "banner") {
        const slides = Array.isArray(item.slides) ? item.slides : [];
        if (slides.length === 0) {
          errs.push(`${label}: add at least 1 slide.`);
          invalidIds[item.id] = true;
        }
        slides.forEach((sl, sIdx) => {
          if (!sl.imageUrl || !String(sl.imageUrl).trim()) {
            const msg = "Please upload an image or video.";
            errs.push(`${label}, Slide #${sIdx + 1}: ${msg}`);
            nextFieldErrors[`${sl.id}:imageUrl`] = msg;
            invalidIds[item.id] = true;
          }
          const link = String(sl.linkUrl || "").trim();
          if (!link) {
            const msg = "Link URL is required.";
            errs.push(`${label}, Slide #${sIdx + 1}: ${msg}`);
            nextFieldErrors[`${sl.id}:linkUrl`] = msg;
            invalidIds[item.id] = true;
          } else if (!/^(\/|https?:\/\/|www\.)/i.test(link)) {
            const msg = 'Must start with "/", "http://", "https://", or "www.".';
            errs.push(`${label}, Slide #${sIdx + 1}: ${msg}`);
            nextFieldErrors[`${sl.id}:linkUrl`] = msg;
            invalidIds[item.id] = true;
          }
        });
      } else {
        if (!String(item.title || "").trim()) {
          const msg = "Section Title is required.";
          errs.push(`${label}: ${msg}`);
          nextFieldErrors[`${item.id}:title`] = msg;
          invalidIds[item.id] = true;
        }
        if (item.sourceType === "category" && !String(item.categoryId || "").trim()) {
          const msg = "Please select a Category.";
          errs.push(`${label}: ${msg}`);
          nextFieldErrors[`${item.id}:categoryId`] = msg;
          invalidIds[item.id] = true;
        } else if (item.sourceType === "subcategory" && !String(item.subCategory || "").trim()) {
          const msg = "Sub-Category Name is required.";
          errs.push(`${label}: ${msg}`);
          nextFieldErrors[`${item.id}:subCategory`] = msg;
          invalidIds[item.id] = true;
        } else if ((!item.sourceType || item.sourceType === "products") && (!Array.isArray(item.productIds) || item.productIds.length === 0)) {
          const msg = "Select at least 1 product.";
          errs.push(`${label}: ${msg}`);
          nextFieldErrors[`${item.id}:productIds`] = msg;
          invalidIds[item.id] = true;
        }
      }
    });

    setFieldErrors(nextFieldErrors);

    if (errs.length > 0) {
      setCollapsedIds((prev) => {
        const next = { ...prev };
        Object.keys(invalidIds).forEach((id) => {
          next[id] = false;
        });
        return next;
      });
    }
    return errs;
  };

  const handleSave = async () => {
    const validationErrors = validateItems();
    if (validationErrors.length > 0) {
      const more = validationErrors.length > 1 ? ` (+${validationErrors.length - 1} more issue${validationErrors.length > 2 ? "s" : ""})` : "";
      showToast(`${validationErrors[0]}${more}`, "error");
      return;
    }

    setSaving(true);
    try {
      const banners = items.filter((i) => i.kind === "banner");
      const sections = items.filter((i) => i.kind === "section");
      await apiFetch("/settings/home-design", {
        method: "PUT",
        body: JSON.stringify({ items, banners, sections }),
      });
      showToast("Home Page Design saved successfully!");
    } catch (err) {
      showToast(err.message || "Failed to save changes", "error");
    } finally {
      setSaving(false);
    }
  };

  const addBanner = () => setItems((prev) => [...prev, createBannerBlock()]);
  const addSection = () => setItems((prev) => [...prev, createSectionBlock()]);

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  const moveItem = (index, dir) => {
    setItems((prev) => {
      const next = [...prev];
      const target = index + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  // Slide helpers for multi-banner block
  const addSlide = (bannerId) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === bannerId
          ? { ...it, slides: [...(it.slides || []), createEmptySlide()] }
          : it
      )
    );
  };

  const updateSlide = (bannerId, slideId, patch) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === bannerId
          ? {
              ...it,
              slides: (it.slides || []).map((sl) =>
                sl.id === slideId ? { ...sl, ...patch } : sl
              ),
            }
          : it
      )
    );
  };

  const removeSlide = (bannerId, slideId) => {
    setItems((prev) =>
      prev.map((it) =>
        it.id === bannerId
          ? { ...it, slides: (it.slides || []).filter((sl) => sl.id !== slideId) }
          : it
      )
    );
  };

  const moveSlide = (bannerId, slideIdx, dir) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.id !== bannerId) return it;
        const nextSlides = [...(it.slides || [])];
        const target = slideIdx + dir;
        if (target < 0 || target >= nextSlides.length) return it;
        [nextSlides[slideIdx], nextSlides[target]] = [nextSlides[target], nextSlides[slideIdx]];
        return { ...it, slides: nextSlides };
      })
    );
  };

  const toggleProductInSection = (sectionId, prodId) => {
    const pid = String(prodId);
    setItems((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const current = Array.isArray(s.productIds) ? s.productIds.map(String) : [];
        const exists = current.includes(pid);
        return {
          ...s,
          productIds: exists ? current.filter((x) => x !== pid) : [...current, pid],
        };
      })
    );
  };

  const inputStyle = {
    width: "100%",
    padding: "0.42rem 0.62rem",
    borderRadius: "var(--radius-sm)",
    border: "1px solid var(--border)",
    background: "rgba(255,255,255,0.04)",
    color: "var(--text-primary)",
    fontSize: "0.8rem",
    outline: "none",
  };

  const labelStyle = {
    display: "block",
    fontSize: "0.7rem",
    fontWeight: 600,
    color: "var(--text-muted)",
    textTransform: "uppercase",
    letterSpacing: "0.4px",
    marginBottom: "0.22rem",
  };

  if (loading) {
    return (
      <div className="page-container">
        <div style={{ padding: "2rem", color: "var(--text-muted)" }}>Loading Home Page Design...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Home Page Design</h1>
          <p className="page-subtitle">
            Combine banners (single or multi-slide) and product/category sections in any order
          </p>
        </div>
        <div className="page-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setPreviewOpen(true)}
          >
            👁️ Preview Draft
          </button>
          <button type="button" className="btn btn-outline" onClick={addBanner}>
            + Add Banner
          </button>
          <button type="button" className="btn btn-outline" onClick={addSection}>
            + Add Section
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "💾 Save Changes"}
          </button>
        </div>
      </div>

      {toast && (
        <div
          style={{
            padding: "0.6rem 1rem",
            borderRadius: "var(--radius-md)",
            marginBottom: "0.85rem",
            fontSize: "0.82rem",
            fontWeight: 600,
            background: toast.type === "error" ? "rgba(248,113,113,0.14)" : "rgba(52,211,153,0.14)",
            border: `1px solid ${toast.type === "error" ? "#f87171" : "#34d399"}`,
            color: toast.type === "error" ? "#f87171" : "#34d399",
          }}
        >
          {toast.msg}
        </div>
      )}

      {items.length === 0 ? (
        <div
          style={{
            padding: "2rem",
            textAlign: "center",
            color: "var(--text-muted)",
            border: "1px dashed var(--border)",
            borderRadius: "var(--radius-lg)",
          }}
        >
          No blocks yet. Click <strong>+ Add Banner</strong> or <strong>+ Add Section</strong> to build your home page.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          {items.map((item, idx) => {
            const isBanner = item.kind === "banner";
            const isCollapsed = Boolean(collapsedIds[item.id]);
            return (
              <div
                key={item.id}
                style={{
                  border: "1px solid var(--border)",
                  borderLeft: `3px solid ${isBanner ? "#38bdf8" : "#a78bfa"}`,
                  borderRadius: "var(--radius-lg)",
                  padding: "0.85rem 1rem",
                  background: "var(--bg-card)",
                }}
              >
                {/* Block Top Bar */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: "0.75rem",
                    marginBottom: isCollapsed ? 0 : "0.7rem",
                    paddingBottom: isCollapsed ? 0 : "0.55rem",
                    borderBottom: isCollapsed ? "none" : "1px solid var(--border-light)",
                  }}
                >
                  <div
                    onClick={() => toggleCollapse(item.id)}
                    style={{ cursor: "pointer", flex: 1, minWidth: 0 }}
                    title={isCollapsed ? "Click to expand" : "Click to collapse"}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginBottom: "0.2rem" }}>
                      <span
                        style={{
                          fontSize: "0.66rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.5px",
                          padding: "0.12rem 0.5rem",
                          borderRadius: "999px",
                          background: isBanner ? "rgba(56,189,248,0.14)" : "rgba(167,139,250,0.14)",
                          color: isBanner ? "#38bdf8" : "#a78bfa",
                        }}
                      >
                        #{idx + 1} • {isBanner ? `Banner (${(item.slides || []).length} slide${(item.slides || []).length === 1 ? "" : "s"})` : "Section"}
                      </span>
                      {(isBanner ? item.tagLine : item.tagLine) && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.28rem",
                            padding: "0.12rem 0.55rem",
                            borderRadius: "999px",
                            background: "rgba(34, 197, 94, 0.14)",
                            border: "1px solid rgba(34, 197, 94, 0.3)",
                            color: "#4ade80",
                            fontSize: "0.66rem",
                            fontWeight: 800,
                            textTransform: "uppercase",
                            letterSpacing: "0.5px",
                          }}
                        >
                          🏷️ {item.tagLine}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "1.02rem", fontWeight: 800, color: "#fff" }}>
                      {isBanner ? item.label || "Banner Slider" : item.title || "Untitled Section"}
                    </div>
                  </div>

                  {/* Controls: Active, Sort ↑/↓, Collapse, Delete */}
                  <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      title={isCollapsed ? "Expand" : "Collapse"}
                      style={{ padding: "0.34rem 0.72rem", fontSize: "0.78rem", borderRadius: "8px", fontWeight: 600 }}
                      onClick={() => toggleCollapse(item.id)}
                    >
                      {isCollapsed ? "▸ Expand" : "▾ Collapse"}
                    </button>
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.35rem",
                        fontSize: "0.78rem",
                        color: "var(--text-secondary)",
                        cursor: "pointer",
                        margin: "0 0.25rem",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={item.active !== false}
                        onChange={(e) => updateItem(item.id, { active: e.target.checked })}
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      className="btn btn-outline"
                      title="Move Up"
                      style={{
                        width: "30px",
                        height: "30px",
                        padding: 0,
                        display: "inline-grid",
                        placeItems: "center",
                        fontSize: "1rem",
                        fontWeight: 700,
                        borderRadius: "8px",
                      }}
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      title="Move Down"
                      style={{
                        width: "30px",
                        height: "30px",
                        padding: 0,
                        display: "inline-grid",
                        placeItems: "center",
                        fontSize: "1rem",
                        fontWeight: 700,
                        borderRadius: "8px",
                      }}
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{
                        padding: "0.34rem 0.72rem",
                        fontSize: "0.78rem",
                        fontWeight: 600,
                        borderRadius: "8px",
                        color: "#f87171",
                        borderColor: "rgba(248,113,113,0.45)",
                      }}
                      onClick={() => removeItem(item.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* ── BANNER BLOCK BODY (Multiple Slides) ── */}
                {!isCollapsed && (isBanner ? (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "0.75rem", marginBottom: "0.65rem", flexWrap: "wrap" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "0.6rem", flex: "1 1 420px", maxWidth: "600px" }}>
                        <div>
                          <label style={labelStyle}>Tag Line (Pill Badge) (Optional)</label>
                          <input
                            type="text"
                            style={inputStyle}
                            placeholder="e.g. POCKET FRIENDLY PICKS"
                            value={item.tagLine || ""}
                            onChange={(e) => updateItem(item.id, { tagLine: e.target.value })}
                          />
                        </div>
                        <div>
                          <label style={labelStyle}>Banner Block Name (Internal)</label>
                          <input
                            type="text"
                            style={inputStyle}
                            placeholder="e.g. Hero Slider, Mid-Page Offers"
                            value={item.label || ""}
                            onChange={(e) => updateItem(item.id, { label: e.target.value })}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem" }}
                        onClick={() => addSlide(item.id)}
                      >
                        + Add Slide
                      </button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                      {(item.slides || []).map((slide, sIdx) => (
                        <div
                          key={slide.id}
                          style={{
                            border: "1px solid var(--border)",
                            borderRadius: "var(--radius-md)",
                            padding: "0.7rem",
                            background: "rgba(255,255,255,0.02)",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <strong style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                              Slide #{sIdx + 1}
                            </strong>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.35rem" }}>
                              <button
                                type="button"
                                className="btn btn-outline"
                                title="Move Slide Up"
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  padding: 0,
                                  display: "inline-grid",
                                  placeItems: "center",
                                  fontSize: "0.95rem",
                                  fontWeight: 700,
                                  borderRadius: "7px",
                                }}
                                onClick={() => moveSlide(item.id, sIdx, -1)}
                                disabled={sIdx === 0}
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline"
                                title="Move Slide Down"
                                style={{
                                  width: "28px",
                                  height: "28px",
                                  padding: 0,
                                  display: "inline-grid",
                                  placeItems: "center",
                                  fontSize: "0.95rem",
                                  fontWeight: 700,
                                  borderRadius: "7px",
                                }}
                                onClick={() => moveSlide(item.id, sIdx, 1)}
                                disabled={sIdx === (item.slides || []).length - 1}
                              >
                                ↓
                              </button>
                              {(item.slides || []).length > 1 && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{
                                    padding: "0.3rem 0.65rem",
                                    fontSize: "0.76rem",
                                    fontWeight: 600,
                                    borderRadius: "7px",
                                    color: "#f87171",
                                    borderColor: "rgba(248,113,113,0.45)",
                                  }}
                                  onClick={() => removeSlide(item.id, slide.id)}
                                >
                                  Remove
                                </button>
                              )}
                            </div>
                          </div>

                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "0.55rem" }}>
                            <div>
                              <label style={labelStyle}>Banner Image / Video *</label>
                              <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                                <label
                                  className="btn btn-outline"
                                  style={{
                                    flex: 1,
                                    justifyContent: "center",
                                    padding: "0.42rem 0.65rem",
                                    fontSize: "0.78rem",
                                    cursor: "pointer",
                                    whiteSpace: "nowrap",
                                    borderColor: fieldErrors[`${slide.id}:imageUrl`] ? "#f87171" : undefined,
                                  }}
                                  title="Upload image or video from device"
                                >
                                  {slide.imageUrl ? "📤 Change Media" : "📤 Upload Media"}
                                  <input
                                    type="file"
                                    accept="image/*,video/*"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      const isVideo = file.type.startsWith("video/");
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        if (typeof reader.result === "string") {
                                          updateSlide(item.id, slide.id, {
                                            imageUrl: reader.result,
                                            mediaType: isVideo ? "video" : "image",
                                          });
                                        }
                                      };
                                      reader.readAsDataURL(file);
                                      e.target.value = "";
                                    }}
                                  />
                                </label>
                                {slide.imageUrl && (
                                  <button
                                    type="button"
                                    className="btn btn-outline"
                                    style={{
                                      padding: "0.42rem 0.55rem",
                                      fontSize: "0.74rem",
                                      color: "#f87171",
                                      borderColor: "rgba(248,113,113,0.4)",
                                    }}
                                    onClick={() => updateSlide(item.id, slide.id, { imageUrl: "", mediaType: "image" })}
                                    title="Remove media"
                                  >
                                    ✕
                                  </button>
                                )}
                              </div>
                              {fieldErrors[`${slide.id}:imageUrl`] && (
                                <div style={{ color: "#f87171", fontSize: "0.7rem", marginTop: "0.22rem" }}>
                                  {fieldErrors[`${slide.id}:imageUrl`]}
                                </div>
                              )}
                            </div>
                            <div>
                              <label style={labelStyle}>Link URL *</label>
                              <input
                                type="text"
                                style={{
                                  ...inputStyle,
                                  borderColor: fieldErrors[`${slide.id}:linkUrl`] ? "#f87171" : "var(--border)",
                                }}
                                placeholder="/shop or https://..."
                                value={slide.linkUrl || ""}
                                onChange={(e) => {
                                  updateSlide(item.id, slide.id, { linkUrl: e.target.value });
                                  if (fieldErrors[`${slide.id}:linkUrl`]) {
                                    setFieldErrors((prev) => ({ ...prev, [`${slide.id}:linkUrl`]: "" }));
                                  }
                                }}
                              />
                              {fieldErrors[`${slide.id}:linkUrl`] && (
                                <div style={{ color: "#f87171", fontSize: "0.7rem", marginTop: "0.22rem" }}>
                                  {fieldErrors[`${slide.id}:linkUrl`]}
                                </div>
                              )}
                            </div>
                            <div>
                              <label style={labelStyle}>Tag / Badge (Optional)</label>
                              <input
                                type="text"
                                style={inputStyle}
                                placeholder="e.g. NEW SEASON"
                                value={slide.tagText || ""}
                                onChange={(e) => updateSlide(item.id, slide.id, { tagText: e.target.value })}
                              />
                            </div>
                            <div>
                              <label style={labelStyle}>Title (Optional)</label>
                              <input
                                type="text"
                                style={inputStyle}
                                placeholder="e.g. Mega Sale"
                                value={slide.title || ""}
                                onChange={(e) => updateSlide(item.id, slide.id, { title: e.target.value })}
                              />
                            </div>
                            <div>
                              <label style={labelStyle}>Subtitle (Optional)</label>
                              <input
                                type="text"
                                style={inputStyle}
                                placeholder="e.g. Up to 40% off"
                                value={slide.subtitle || ""}
                                onChange={(e) => updateSlide(item.id, slide.id, { subtitle: e.target.value })}
                              />
                            </div>
                            <div>
                              <label style={labelStyle}>Button Text (Optional)</label>
                              <input
                                type="text"
                                style={inputStyle}
                                placeholder="e.g. Shop Now"
                                value={slide.buttonText || ""}
                                onChange={(e) => updateSlide(item.id, slide.id, { buttonText: e.target.value })}
                              />
                            </div>
                          </div>

                          {slide.imageUrl && (
                            <div style={{ marginTop: "0.5rem" }}>
                              {slide.mediaType === "video" || String(slide.imageUrl).startsWith("data:video/") ? (
                                <video
                                  src={slide.imageUrl}
                                  autoPlay
                                  muted
                                  loop
                                  playsInline
                                  controls
                                  style={{
                                    maxHeight: "90px",
                                    borderRadius: "6px",
                                    border: "1px solid var(--border)",
                                    background: "#000",
                                  }}
                                />
                              ) : (
                                <img
                                  src={slide.imageUrl}
                                  alt={slide.title || `Slide ${sIdx + 1}`}
                                  style={{
                                    maxHeight: "72px",
                                    borderRadius: "6px",
                                    border: "1px solid var(--border)",
                                    objectFit: "cover",
                                  }}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                  }}
                                />
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  /* ── SECTION BLOCK BODY ── */
                  (() => {
                    const searchQ = (productSearches[item.id] || "").toLowerCase().trim();
                    const selectedIds = Array.isArray(item.productIds) ? item.productIds.map(String) : [];
                    const filteredProds = products.filter((p) => {
                      if (!searchQ) return true;
                      return (
                        String(p.name || p.title || "").toLowerCase().includes(searchQ) ||
                        String(p.sku || "").toLowerCase().includes(searchQ)
                      );
                    });

                    return (
                      <div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1fr", gap: "0.6rem", marginBottom: "0.6rem" }}>
                          <div>
                            <label style={labelStyle}>Tag Line (Pill Badge) (Optional)</label>
                            <input
                              type="text"
                              style={inputStyle}
                              placeholder="e.g. POCKET FRIENDLY PICKS"
                              value={item.tagLine || ""}
                              onChange={(e) => updateItem(item.id, { tagLine: e.target.value })}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Section Title *</label>
                            <input
                              type="text"
                              style={inputStyle}
                              placeholder="e.g. Under ₹5,000 Everyday Essentials"
                              value={item.title || ""}
                              onChange={(e) => updateItem(item.id, { title: e.target.value })}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Content Source</label>
                            <select
                              style={inputStyle}
                              value={item.sourceType || "products"}
                              onChange={(e) => updateItem(item.id, { sourceType: e.target.value })}
                            >
                              <option value="products">Specific Products</option>
                              <option value="category">Category</option>
                              <option value="subcategory">Sub-Category</option>
                            </select>
                          </div>
                        </div>

                        {item.sourceType === "category" && (
                          <div>
                            <label style={labelStyle}>Select Category</label>
                            <select
                              style={{ ...inputStyle, maxWidth: "360px" }}
                              value={item.categoryId || ""}
                              onChange={(e) => updateItem(item.id, { categoryId: e.target.value })}
                            >
                              <option value="">-- Choose a category --</option>
                              {categories.map((cat) => (
                                <option key={cat.id || cat.name} value={String(cat.id || cat.name)}>
                                  {cat.name || cat.title}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        {item.sourceType === "subcategory" && (
                          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem", maxWidth: "600px" }}>
                            <div>
                              <label style={labelStyle}>Parent Category (Optional)</label>
                              <select
                                style={inputStyle}
                                value={item.categoryId || ""}
                                onChange={(e) => updateItem(item.id, { categoryId: e.target.value })}
                              >
                                <option value="">-- Any parent category --</option>
                                {categories.map((cat) => (
                                  <option key={cat.id || cat.name} value={String(cat.id || cat.name)}>
                                    {cat.name || cat.title}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label style={labelStyle}>Sub-Category Name</label>
                              <input
                                type="text"
                                style={inputStyle}
                                placeholder="e.g. Sneakers, Acoustic Guitars"
                                value={item.subCategory || ""}
                                onChange={(e) => updateItem(item.id, { subCategory: e.target.value })}
                              />
                            </div>
                          </div>
                        )}

                        {(!item.sourceType || item.sourceType === "products") && (
                          <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                              <label style={{ ...labelStyle, marginBottom: 0 }}>
                                Select Products ({selectedIds.length} selected)
                              </label>
                              <input
                                type="text"
                                style={{ ...inputStyle, width: "210px", padding: "0.28rem 0.5rem", fontSize: "0.74rem" }}
                                placeholder="Search products..."
                                value={productSearches[item.id] || ""}
                                onChange={(e) =>
                                  setProductSearches((prev) => ({ ...prev, [item.id]: e.target.value }))
                                }
                              />
                            </div>
                            <div
                              style={{
                                maxHeight: "140px",
                                overflowY: "auto",
                                border: "1px solid var(--border)",
                                borderRadius: "var(--radius-sm)",
                                padding: "0.4rem",
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                                gap: "0.28rem",
                                background: "rgba(0,0,0,0.2)",
                              }}
                            >
                              {filteredProds.length === 0 ? (
                                <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", padding: "0.25rem" }}>
                                  No matching products found.
                                </div>
                              ) : (
                                filteredProds.map((p) => {
                                  const checked = selectedIds.includes(String(p.id));
                                  return (
                                    <label
                                      key={p.id}
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.38rem",
                                        padding: "0.28rem 0.42rem",
                                        borderRadius: "5px",
                                        cursor: "pointer",
                                        fontSize: "0.75rem",
                                        color: checked ? "#fff" : "var(--text-secondary)",
                                        background: checked ? "rgba(139,92,246,0.18)" : "transparent",
                                        border: checked ? "1px solid rgba(167,139,250,0.35)" : "1px solid transparent",
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() => toggleProductInSection(item.id, p.id)}
                                      />
                                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                        {p.name || p.title}
                                      </span>
                                    </label>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* ════════ DRAFT PREVIEW MODAL ════════ */}
      {previewOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 19, 34, 0.55)",
            backdropFilter: "blur(8px)",
            zIndex: 1000,
            display: "flex",
            flexDirection: "column",
            padding: "1.25rem",
          }}
        >
          <div
            style={{
              background: "#090b10",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-lg)",
              flex: 1,
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              maxWidth: "1280px",
              width: "100%",
              margin: "0 auto",
            }}
          >
            {/* Modal header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.75rem 1.25rem",
                borderBottom: "1px solid var(--border)",
                background: "#0f1322",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                <span style={{ fontWeight: 700, color: "#fff", fontSize: "0.95rem" }}>
                  Homepage Draft Preview
                </span>
                <span
                  style={{
                    fontSize: "0.68rem",
                    fontWeight: 700,
                    padding: "0.15rem 0.55rem",
                    borderRadius: "999px",
                    background: "rgba(251,191,36,0.16)",
                    border: "1px solid rgba(251,191,36,0.35)",
                    color: "#fbbf24",
                    textTransform: "uppercase",
                  }}
                >
                  Unsaved Draft
                </span>
              </div>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: "0.35rem 0.85rem", fontSize: "0.8rem" }}
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "💾 Save Changes"}
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: "0.35rem 0.85rem", fontSize: "0.8rem" }}
                  onClick={() => setPreviewOpen(false)}
                >
                  ✕ Close
                </button>
              </div>
            </div>

            {/* Modal body (simulated storefront) */}
            <div style={{ flex: 1, overflowY: "auto", padding: "1.5rem 2rem", background: "#050608" }}>
              {items.filter((i) => i.active !== false).length === 0 ? (
                <div style={{ textAlign: "center", padding: "4rem", color: "var(--text-muted)" }}>
                  No active banners or sections to preview.
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                  {items
                    .filter((i) => i.active !== false)
                    .map((item) => {
                      if (item.kind === "banner") {
                        const slides = Array.isArray(item.slides) && item.slides.length > 0 ? item.slides : [];
                        const activeIdx = Math.min(previewSlides[item.id] || 0, Math.max(slides.length - 1, 0));
                        const slide = slides[activeIdx] || {};
                        return (
                          <div key={item.id}>
                            {item.tagLine && (
                              <div
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.35rem",
                                  padding: "0.2rem 0.7rem",
                                  borderRadius: "999px",
                                  background: "rgba(34, 197, 94, 0.14)",
                                  border: "1px solid rgba(34, 197, 94, 0.3)",
                                  color: "#4ade80",
                                  fontSize: "0.7rem",
                                  fontWeight: 800,
                                  textTransform: "uppercase",
                                  letterSpacing: "0.6px",
                                  marginBottom: "0.6rem",
                                }}
                              >
                                🏷️ {item.tagLine}
                              </div>
                            )}
                            <div
                              style={{
                                position: "relative",
                                borderRadius: "18px",
                                overflow: "hidden",
                                minHeight: "340px",
                                background:
                                  slide.imageUrl && !(slide.mediaType === "video" || String(slide.imageUrl).startsWith("data:video/"))
                                    ? `linear-gradient(90deg, rgba(5,6,12,0.88) 0%, rgba(5,6,12,0.45) 55%, rgba(5,6,12,0.12) 100%), url("${slide.imageUrl}") center/cover no-repeat`
                                    : "linear-gradient(135deg, #1e1b4b 0%, #0f172a 60%, #050608 100%)",
                                border: "1px solid rgba(255,255,255,0.1)",
                                boxShadow: "0 20px 50px rgba(0,0,0,0.45)",
                                display: "flex",
                                alignItems: "center",
                                padding: "2.75rem 3.25rem",
                              }}
                            >
                              {slide.imageUrl && (slide.mediaType === "video" || String(slide.imageUrl).startsWith("data:video/")) && (
                                <>
                                  <video
                                    key={slide.id || activeIdx}
                                    src={slide.imageUrl}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    style={{
                                      position: "absolute",
                                      inset: 0,
                                      width: "100%",
                                      height: "100%",
                                      objectFit: "cover",
                                    }}
                                  />
                                  <div
                                    style={{
                                      position: "absolute",
                                      inset: 0,
                                      background:
                                        "linear-gradient(90deg, rgba(5,6,12,0.86) 0%, rgba(5,6,12,0.42) 55%, rgba(5,6,12,0.12) 100%)",
                                    }}
                                  />
                                </>
                              )}

                              <div style={{ position: "relative", zIndex: 2, maxWidth: "560px" }}>
                                {slide.tagText && (
                                  <div
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "0.5rem",
                                      color: "#c4b5fd",
                                      fontSize: "0.74rem",
                                      fontWeight: 700,
                                      letterSpacing: "2px",
                                      textTransform: "uppercase",
                                      marginBottom: "0.75rem",
                                    }}
                                  >
                                    <span
                                      style={{
                                        width: "20px",
                                        height: "2px",
                                        borderRadius: "2px",
                                        background: "linear-gradient(90deg, #a78bfa, #38bdf8)",
                                      }}
                                    />
                                    {slide.tagText}
                                  </div>
                                )}
                                {slide.title && (
                                  <h2
                                    style={{
                                      margin: "0 0 0.7rem",
                                      fontSize: "2.6rem",
                                      lineHeight: 1.08,
                                      letterSpacing: "-1px",
                                      fontWeight: 900,
                                      background: "linear-gradient(180deg, #ffffff 0%, #ddd6fe 100%)",
                                      WebkitBackgroundClip: "text",
                                      WebkitTextFillColor: "transparent",
                                      filter: "drop-shadow(0 4px 18px rgba(0,0,0,0.5))",
                                    }}
                                  >
                                    {slide.title}
                                  </h2>
                                )}
                                {slide.subtitle && (
                                  <p
                                    style={{
                                      margin: "0 0 1.5rem",
                                      color: "rgba(226,232,240,0.82)",
                                      fontSize: "1.02rem",
                                      lineHeight: 1.55,
                                      maxWidth: "460px",
                                      fontWeight: 400,
                                    }}
                                  >
                                    {slide.subtitle}
                                  </p>
                                )}
                                {slide.buttonText && (
                                  <span
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "0.55rem",
                                      padding: "0.72rem 1.6rem",
                                      borderRadius: "999px",
                                      background: "#ffffff",
                                      boxShadow: "0 10px 28px rgba(255,255,255,0.18)",
                                      color: "#0b0d14",
                                      fontWeight: 700,
                                      fontSize: "0.86rem",
                                      letterSpacing: "0.3px",
                                    }}
                                  >
                                    {slide.buttonText} <span aria-hidden="true">→</span>
                                  </span>
                                )}
                              </div>

                              {slides.length > 1 && (
                                <div
                                  style={{
                                    position: "absolute",
                                    bottom: "16px",
                                    left: "50%",
                                    transform: "translateX(-50%)",
                                    zIndex: 2,
                                    display: "flex",
                                    gap: "7px",
                                    padding: "0.3rem 0.55rem",
                                    borderRadius: "999px",
                                    background: "rgba(0,0,0,0.38)",
                                    backdropFilter: "blur(6px)",
                                  }}
                                >
                                  {slides.map((sl, si) => (
                                    <button
                                      key={sl.id || si}
                                      type="button"
                                      onClick={() =>
                                        setPreviewSlides((prev) => ({ ...prev, [item.id]: si }))
                                      }
                                      style={{
                                        width: si === activeIdx ? "24px" : "8px",
                                        height: "8px",
                                        borderRadius: "999px",
                                        border: "none",
                                        cursor: "pointer",
                                        transition: "all 0.25s ease",
                                        background: si === activeIdx ? "#a78bfa" : "rgba(255,255,255,0.45)",
                                      }}
                                    />
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      }

                      // Section block preview
                      const selectedIds = Array.isArray(item.productIds) ? item.productIds.map(String) : [];
                      let sectionProducts = [];
                      if (item.sourceType === "category" && item.categoryId) {
                        const matchedCat = categories.find(
                          (c) => String(c.id || c.name) === String(item.categoryId)
                        );
                        const catName = String(matchedCat?.name || matchedCat?.title || item.categoryId).toLowerCase();
                        sectionProducts = products.filter((p) =>
                          String(p.category || p.category_name || "").toLowerCase().includes(catName)
                        );
                      } else if (item.sourceType === "subcategory" && item.subCategory) {
                        const subQ = String(item.subCategory).toLowerCase();
                        sectionProducts = products.filter((p) =>
                          `${p.subcategory || ""} ${p.category || ""} ${p.name || ""}`
                            .toLowerCase()
                            .includes(subQ)
                        );
                      } else {
                        sectionProducts = products.filter((p) => selectedIds.includes(String(p.id)));
                      }

                      const isExpandedPreview = Boolean(expandedPreviewSections[item.id]);
                      const visibleProducts = isExpandedPreview ? sectionProducts : sectionProducts.slice(0, 8);

                      return (
                        <div key={item.id}>
                          {item.tagLine && (
                            <div
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.35rem",
                                padding: "0.18rem 0.65rem",
                                borderRadius: "999px",
                                background: "rgba(59, 130, 246, 0.16)",
                                border: "1px solid rgba(59, 130, 246, 0.32)",
                                color: "#60a5fa",
                                fontSize: "0.66rem",
                                fontWeight: 800,
                                textTransform: "uppercase",
                                letterSpacing: "0.6px",
                                marginBottom: "0.4rem",
                              }}
                            >
                              {item.tagLine}
                            </div>
                          )}
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", gap: "1rem" }}>
                            <h2 style={{ margin: 0, fontSize: "1.6rem", fontWeight: 800, color: "#fff" }}>
                              {item.title || "Untitled Section"}
                            </h2>
                            {sectionProducts.length > 0 && (
                              <button
                                type="button"
                                style={{
                                  background: "none",
                                  border: "none",
                                  color: "#60a5fa",
                                  fontSize: "0.82rem",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  whiteSpace: "nowrap",
                                }}
                                onClick={() =>
                                  setExpandedPreviewSections((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                              >
                                {sectionProducts.length > 8
                                  ? isExpandedPreview
                                    ? "Show Less"
                                    : `View More All Products (${sectionProducts.length}) →`
                                  : "View More All Products →"}
                              </button>
                            )}
                          </div>
                          {sectionProducts.length === 0 ? (
                            <div
                              style={{
                                padding: "1.25rem",
                                borderRadius: "10px",
                                border: "1px dashed rgba(255,255,255,0.12)",
                                color: "var(--text-muted)",
                                fontSize: "0.82rem",
                              }}
                            >
                              No products matched yet for this section.
                            </div>
                          ) : (
                            <div
                              style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                                gap: "1rem",
                              }}
                            >
                              {visibleProducts.map((p) => (
                                <PreviewProductCard key={p.id} p={p} />
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
