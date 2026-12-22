import React, { useState, useEffect, useRef } from "react";
import { ArrowRight, Sparkles, Zap, Star, CheckCircle2, ChevronLeft, ChevronRight, Monitor, Tablet, Smartphone, Copy, Check } from "lucide-react";
import { apiFetch } from "../api/client";
import DeleteConfirmModal from "./DeleteConfirmModal";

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
  const ratingVal = Number(p.rating || 0);
  const reviewsCount = Number(p.reviewsCount || 0);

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
          aspectRatio: "4 / 3",
          width: "100%",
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
                objectFit: "cover",
                objectPosition: "center",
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
                background: "rgba(10, 14, 24, 0.84)",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                color: "#f8fafc",
                fontSize: "0.62rem",
                fontWeight: 700,
                padding: "0.2rem 0.55rem",
                borderRadius: "999px",
                letterSpacing: "0.4px",
                textTransform: "uppercase",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
              }}
            >
              {p.badge}
            </span>
          )}
          {discountPct > 0 && (
            <span
              style={{
                background: "#059669",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                color: "#ffffff",
                fontSize: "0.62rem",
                fontWeight: 800,
                padding: "0.18rem 0.52rem",
                borderRadius: "999px",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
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
            background: "rgba(10, 14, 24, 0.82)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1px solid rgba(255,255,255,0.18)",
            color: "#f8fafc",
            fontSize: "0.85rem",
            display: "grid",
            placeItems: "center",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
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
          {ratingVal > 0 && (
            <span style={{ color: "#fbbf24", fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
              ★ {ratingVal}{" "}
              {reviewsCount > 0 && (
                <span style={{ color: "#9ca3af", fontWeight: 400 }}>
                  ({reviewsCount})
                </span>
              )}
            </span>
          )}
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
          <span style={{ fontSize: "0.98rem", fontWeight: 800, color: "#fff", fontVariantNumeric: "tabular-nums" }}>
            ₹{price.toLocaleString("en-IN")}
          </span>
          {orig > price && (
            <span style={{ fontSize: "0.74rem", color: "#94a3b8", textDecoration: "line-through", fontVariantNumeric: "tabular-nums" }}>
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

const createTextFieldBlock = () => ({
  id: makeId("text"),
  kind: "text",
  tagLine: "",
  heading: "",
  description: "",
  primaryBtnText: "",
  primaryBtnLink: "/shop",
  secondaryBtnText: "",
  secondaryBtnLink: "/orders",
  stat1Value: "",
  stat1Label: "",
  stat2Value: "",
  stat2Label: "",
  cardProductId: "",
  cardTopBadge: "",
  cardBottomBadge: "",
  cardPromoText: "",
  cardButtonText: "View Details",
  active: true,
});

const createCategoriesBlock = () => ({
  id: makeId("cats"),
  kind: "categories",
  tagLine: "CATALOG EXPLORER",
  title: "Browse by Category",
  subtitle: "Select a category to filter flagship products or view its complete collection",
  clickAction: "filter", // "filter" | "redirect"
  active: true,
});

const createCouponBlock = () => ({
  id: makeId("coupon"),
  kind: "coupon",
  tagLine: "",
  heading: "",
  description: "",
  couponCode: "",
  buttonText: "",
  buttonLink: "",
  feature1Title: "",
  feature1Desc: "",
  feature2Title: "",
  feature2Desc: "",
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
      if (item.kind === "text") {
        return { ...item, kind: "text" };
      }
      if (item.kind === "categories") {
        return { ...item, kind: "categories" };
      }
      if (item.kind === "coupon") {
        return { ...item, kind: "coupon" };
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
  const [publishing, setPublishing] = useState(false);
  const [toast, setToast] = useState(null);
  const [productSearches, setProductSearches] = useState({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewSlides, setPreviewSlides] = useState({});
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const previewBannerTouchX = useRef({});
  const previewStripRefs = useRef({});
  const [previewStripScrollState, setPreviewStripScrollState] = useState({});
  const [copiedCouponId, setCopiedCouponId] = useState(null);

  const handleCopyCoupon = (id, code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCouponId(id);
    setTimeout(() => setCopiedCouponId((cur) => (cur === id ? null : cur)), 2000);
  };

  const syncPreviewStripScroll = (id, el) => {
    if (!el) return;
    const canLeft = el.scrollLeft > 2;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setPreviewStripScrollState((prev) => {
      const cur = prev[id];
      if (cur && cur.canLeft === canLeft && cur.canRight === canRight) return prev;
      return { ...prev, [id]: { canLeft, canRight } };
    });
  };
  const [collapsedIds, setCollapsedIds] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [expandedPreviewSections, setExpandedPreviewSections] = useState({});
  const [previewSelectedCat, setPreviewSelectedCat] = useState("all");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState("[]");
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState(null);
  const isDirty = !loading && JSON.stringify(items) !== savedSnapshot;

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

        const loaded = normalizeLoadedItems(designRes);
        setItems(loaded);
        setSavedSnapshot(JSON.stringify(loaded));
        const initialCollapsed = {};
        loaded.forEach((it) => {
          initialCollapsed[it.id] = true;
        });
        setCollapsedIds(initialCollapsed);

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
      } else if (item.kind === "categories") {
        // Dynamic live categories block — no required fields
      } else if (item.kind === "text") {
        if (!String(item.heading || "").trim()) {
          const msg = "Heading is required.";
          errs.push(`Text Block #${idx + 1}: ${msg}`);
          nextFieldErrors[`${item.id}:heading`] = msg;
          invalidIds[item.id] = true;
        }
      } else if (item.kind === "coupon") {
        const requiredCouponFields = [
          ["tagLine", "Tag Line"],
          ["heading", "Heading"],
          ["couponCode", "Coupon Code"],
          ["description", "Description"],
          ["buttonText", "Button Text"],
          ["buttonLink", "Button Link"],
          ["feature1Title", "Feature 1 Title"],
          ["feature1Desc", "Feature 1 Subtitle"],
        ];
        requiredCouponFields.forEach(([key, fieldLabel]) => {
          const val = String(item[key] || "").trim();
          if (!val) {
            const msg = `${fieldLabel} is required.`;
            errs.push(`Coupon Ads #${idx + 1}: ${msg}`);
            nextFieldErrors[`${item.id}:${key}`] = msg;
            invalidIds[item.id] = true;
          } else if (key === "buttonLink" && !/^(\/|https?:\/\/|www\.)/i.test(val)) {
            const msg = 'Must start with "/", "http://", "https://", or "www.".';
            errs.push(`Coupon Ads #${idx + 1}, Button Link: ${msg}`);
            nextFieldErrors[`${item.id}:buttonLink`] = msg;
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
      setSavedSnapshot(JSON.stringify(items));
      showToast("Draft saved! Click Publish to make it live.");
    } catch (err) {
      showToast(err.message || "Failed to save changes", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    const validationErrors = validateItems();
    if (validationErrors.length > 0) {
      const more = validationErrors.length > 1 ? ` (+${validationErrors.length - 1} more issue${validationErrors.length > 2 ? "s" : ""})` : "";
      showToast(`${validationErrors[0]}${more}`, "error");
      return;
    }

    setPublishing(true);
    try {
      const banners = items.filter((i) => i.kind === "banner");
      const sections = items.filter((i) => i.kind === "section");
      await apiFetch("/settings/home-design/publish", {
        method: "POST",
        body: JSON.stringify({ items, banners, sections }),
      });
      setSavedSnapshot(JSON.stringify(items));
      showToast("Published! Your home page is now live.");
    } catch (err) {
      showToast(err.message || "Failed to publish", "error");
    } finally {
      setPublishing(false);
    }
  };

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const handleNavClick = (e) => {
      const target = e.target?.closest?.("a[href], .nav-item, .sidebar-nav button, [data-nav]");
      if (!target) return;
      if (target.closest(".page-container")) return;
      e.preventDefault();
      e.stopPropagation();
      setPendingLeaveTarget(target);
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleNavClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleNavClick, true);
    };
  }, [isDirty]);

  const proceedPendingLeave = () => {
    const el = pendingLeaveTarget;
    setPendingLeaveTarget(null);
    if (!el) return;
    setSavedSnapshot(JSON.stringify(items));
    setTimeout(() => {
      if (el.tagName === "A" && el.getAttribute("href")) {
        window.location.href = el.getAttribute("href");
      } else {
        el.click();
      }
    }, 0);
  };

  const handleSaveAndLeave = async () => {
    const validationErrors = validateItems();
    if (validationErrors.length > 0) {
      setPendingLeaveTarget(null);
      const more = validationErrors.length > 1 ? ` (+${validationErrors.length - 1} more)` : "";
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
      setSavedSnapshot(JSON.stringify(items));
      showToast("Draft saved!");
      proceedPendingLeave();
    } catch (err) {
      showToast(err.message || "Failed to save changes", "error");
    } finally {
      setSaving(false);
    }
  };

  const addBanner = () => setItems((prev) => [...prev, createBannerBlock()]);
  const addSection = () => setItems((prev) => [...prev, createSectionBlock()]);
  const addTextField = () => setItems((prev) => [...prev, createTextFieldBlock()]);
  const addCategories = () => setItems((prev) => [...prev, createCategoriesBlock()]);
  const addCoupon = () => setItems((prev) => [...prev, createCouponBlock()]);

  const updateItem = (id, patch) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const removeItem = (id) => {
    const found = items.find((it) => it.id === id);
    const label = found?.title || found?.heading || found?.label || "this block";
    setDeleteTarget({ type: "block", id, label });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "block") {
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id));
    } else if (deleteTarget.type === "slide") {
      setItems((prev) =>
        prev.map((it) =>
          it.id === deleteTarget.bannerId
            ? { ...it, slides: (it.slides || []).filter((sl) => sl.id !== deleteTarget.id) }
            : it
        )
      );
    }
    setDeleteTarget(null);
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
    setDeleteTarget({ type: "slide", bannerId, id: slideId, label: "this slide" });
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
      <div className="page-header" style={{ flexDirection: "column", alignItems: "stretch", gap: "0.9rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.75rem" }}>
          <div className="page-header-left">
            <h1 className="page-title">Home Page Design</h1>
            <p className="page-subtitle">
              Combine banners (single or multi-slide) and product/category sections in any order
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setPreviewOpen(true)}
            >
              👁️ Preview Draft
            </button>
            <button type="button" className="btn btn-outline" onClick={handleSave} disabled={saving || publishing}>
              {saving ? "Saving..." : "💾 Save Changes"}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ background: "linear-gradient(135deg, #10b981, #059669)", borderColor: "#10b981" }}
              onClick={handlePublish}
              disabled={publishing || saving}
            >
              {publishing ? "Publishing..." : "🚀 Publish"}
            </button>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
            flexWrap: "wrap",
            padding: "0.6rem 0.85rem",
            borderRadius: "var(--radius-md)",
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          <span style={{ fontSize: "0.75rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", marginRight: "0.25rem" }}>
            Add Block:
          </span>
          <button type="button" className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={addBanner}>
            + Banner
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={addTextField}>
            + Section with Data
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={addCategories}>
            + Categories
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={addCoupon}>
            + Coupon Ads
          </button>
          <button type="button" className="btn btn-outline" style={{ padding: "0.4rem 0.8rem", fontSize: "0.82rem" }} onClick={addSection}>
            + Section with Product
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
          No blocks yet. Click <strong>+ Add Banner</strong>, <strong>+ Add Section with Data</strong>, or <strong>+ Add Section with Product</strong> to build your home page.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
          {items.map((item, idx) => {
            const isBanner = item.kind === "banner";
            const isText = item.kind === "text";
            const isCats = item.kind === "categories";
            const isCoupon = item.kind === "coupon";
            const isCollapsed = Boolean(collapsedIds[item.id]);
            return (
              <div
                key={item.id}
                style={{
                  border: "1px solid var(--border)",
                  borderLeft: `3px solid ${isBanner ? "#38bdf8" : isText ? "#34d399" : isCats ? "#60a5fa" : isCoupon ? "#22c55e" : "#a78bfa"}`,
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
                          background: isBanner ? "rgba(56,189,248,0.14)" : isText ? "rgba(52,211,153,0.14)" : isCats ? "rgba(96,165,250,0.14)" : isCoupon ? "rgba(34,197,94,0.14)" : "rgba(167,139,250,0.14)",
                          color: isBanner ? "#38bdf8" : isText ? "#34d399" : isCats ? "#60a5fa" : isCoupon ? "#4ade80" : "#a78bfa",
                        }}
                      >
                        #{idx + 1} • {isBanner ? `Banner (${(item.slides || []).length} slide${(item.slides || []).length === 1 ? "" : "s"})` : isText ? "Section with Data" : isCats ? "Live Categories" : isCoupon ? "Coupon Ads" : "Section with Product"}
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
                      {isBanner ? item.label || "Banner Slider" : isText ? item.heading || "Untitled Text Block" : isCats ? item.title || "Browse by Category" : isCoupon ? item.heading || item.couponCode || "Coupon Ads" : item.title || "Untitled Section"}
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
                      <div className="admin-builder-grid-3" style={{ flex: "1 1 520px", maxWidth: "780px" }}>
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
                        <div>
                          <label style={labelStyle}>Banner Layout</label>
                          <select
                            style={inputStyle}
                            value={String(item.layout || ((item.slides || []).length >= 3 ? 3 : Math.max(1, (item.slides || []).length)))}
                            onChange={(e) => updateItem(item.id, { layout: Number(e.target.value) })}
                          >
                            <option value="1">Full-Width Slider (1 per row)</option>
                            <option value="2">2 Cards Row (Promo Strip)</option>
                            <option value="3">3 Cards Row (Promo Strip)</option>
                            <option value="4">4 Cards Row (Promo Strip)</option>
                          </select>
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
                ) : isText ? (
                  /* ── TEXT FIELD / HERO BLOCK BODY ── */
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "0.65rem" }}>
                      <div>
                        <label style={labelStyle}>Badge / Tag Pill (Optional)</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Next-Gen Lifestyle & Tech Collection 2026"
                          value={item.tagLine || ""}
                          onChange={(e) => updateItem(item.id, { tagLine: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Main Heading *</label>
                        <input
                          type="text"
                          style={{
                            ...inputStyle,
                            borderColor: fieldErrors[`${item.id}:heading`] ? "#f87171" : "var(--border)",
                          }}
                          placeholder="e.g. Precision Audio, Elite Runner Shoes & Gadgets."
                          value={item.heading || ""}
                          onChange={(e) => {
                            updateItem(item.id, { heading: e.target.value });
                            if (fieldErrors[`${item.id}:heading`]) {
                              setFieldErrors((prev) => ({ ...prev, [`${item.id}:heading`]: "" }));
                            }
                          }}
                        />
                        {fieldErrors[`${item.id}:heading`] && (
                          <div style={{ color: "#f87171", fontSize: "0.72rem", marginTop: "0.2rem" }}>
                            {fieldErrors[`${item.id}:heading`]}
                          </div>
                        )}
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Description / Subtitle</label>
                      <textarea
                        rows={2}
                        style={{ ...inputStyle, resize: "vertical" }}
                        placeholder="e.g. Curated flagship headphones, carbon propulsion footwear, and titanium smart wearables..."
                        value={item.description || ""}
                        onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      />
                    </div>

                    <div className="admin-builder-grid-4">
                      <div>
                        <label style={labelStyle}>Primary Button Text</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Explore Collection"
                          value={item.primaryBtnText || ""}
                          onChange={(e) => updateItem(item.id, { primaryBtnText: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Primary Button Link</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="/shop"
                          value={item.primaryBtnLink || ""}
                          onChange={(e) => updateItem(item.id, { primaryBtnLink: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Secondary Button Text</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Track Live Order"
                          value={item.secondaryBtnText || ""}
                          onChange={(e) => updateItem(item.id, { secondaryBtnText: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Secondary Button Link</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="/orders"
                          value={item.secondaryBtnLink || ""}
                          onChange={(e) => updateItem(item.id, { secondaryBtnLink: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="admin-builder-grid-4">
                      <div>
                        <label style={labelStyle}>Stat 1 Value</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. 4.9★"
                          value={item.stat1Value || ""}
                          onChange={(e) => updateItem(item.id, { stat1Value: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Stat 1 Label</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. 10,000+ Happy Customers"
                          value={item.stat1Label || ""}
                          onChange={(e) => updateItem(item.id, { stat1Label: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Stat 2 Value</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Instant"
                          value={item.stat2Value || ""}
                          onChange={(e) => updateItem(item.id, { stat2Value: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Stat 2 Label</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Same-day Dispatch"
                          value={item.stat2Label || ""}
                          onChange={(e) => updateItem(item.id, { stat2Label: e.target.value })}
                        />
                      </div>
                    </div>

                    <div
                      className="admin-builder-grid-4"
                      style={{
                        borderTop: "1px solid var(--border-light)",
                        paddingTop: "0.65rem",
                      }}
                    >
                      <div>
                        <label style={labelStyle}>Featured Product Card (Optional)</label>
                        <select
                          style={inputStyle}
                          value={item.cardProductId || ""}
                          onChange={(e) => updateItem(item.id, { cardProductId: e.target.value })}
                        >
                          <option value="">-- None (Text Only) --</option>
                          {products.map((p) => (
                            <option key={p.id} value={String(p.id)}>
                              {p.name || p.title} (₹{Number(p.price || 0).toLocaleString("en-IN")})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Card Top Badge</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Carbon Propulsion • +85% Return"
                          value={item.cardTopBadge || ""}
                          onChange={(e) => updateItem(item.id, { cardTopBadge: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Card Promo Text</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="e.g. Promo: Save 25% with CYBER25"
                          value={item.cardPromoText || ""}
                          onChange={(e) => updateItem(item.id, { cardPromoText: e.target.value })}
                        />
                      </div>
                      <div>
                        <label style={labelStyle}>Card Button Text</label>
                        <input
                          type="text"
                          style={inputStyle}
                          placeholder="View Details"
                          value={item.cardButtonText || ""}
                          onChange={(e) => updateItem(item.id, { cardButtonText: e.target.value })}
                        />
                      </div>
                    </div>
                  </div>
                ) : isCats ? (
                  /* ── DYNAMIC LIVE CATEGORIES BLOCK BODY ── */
                  (() => {
                    const isUnlocked = Boolean(item.editable);
                    const lockedStyle = {
                      ...inputStyle,
                      opacity: isUnlocked ? 1 : 0.65,
                      cursor: isUnlocked ? "text" : "not-allowed",
                    };
                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                            Dynamic live categories ({categories.length}) &bull; {products.length} total products
                          </span>
                          <label
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "0.45rem",
                              fontSize: "0.78rem",
                              fontWeight: 600,
                              color: isUnlocked ? "#60a5fa" : "var(--text-secondary)",
                              cursor: "pointer",
                              padding: "0.28rem 0.65rem",
                              borderRadius: "999px",
                              border: `1px solid ${isUnlocked ? "rgba(96,165,250,0.5)" : "var(--border)"}`,
                              background: isUnlocked ? "rgba(59,130,246,0.12)" : "rgba(255,255,255,0.03)",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={isUnlocked}
                              onChange={(e) => updateItem(item.id, { editable: e.target.checked })}
                            />
                            {isUnlocked ? "Editing Unlocked" : "Enable Edit"}
                          </label>
                        </div>
                        <div className="admin-builder-grid-3">
                          <div>
                            <label style={labelStyle}>Tag Line</label>
                            <input
                              type="text"
                              style={lockedStyle}
                              disabled={!isUnlocked}
                              placeholder="CATALOG EXPLORER"
                              value={item.tagLine || ""}
                              onChange={(e) => updateItem(item.id, { tagLine: e.target.value })}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Title</label>
                            <input
                              type="text"
                              style={lockedStyle}
                              disabled={!isUnlocked}
                              placeholder="Browse by Category"
                              value={item.title || ""}
                              onChange={(e) => updateItem(item.id, { title: e.target.value })}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Subtitle</label>
                            <input
                              type="text"
                              style={lockedStyle}
                              disabled={!isUnlocked}
                              placeholder="Select a category to filter flagship products..."
                              value={item.subtitle || ""}
                              onChange={(e) => updateItem(item.id, { subtitle: e.target.value })}
                            />
                          </div>
                        </div>
                        <div style={{ maxWidth: "360px" }}>
                          <label style={labelStyle}>On Category Click</label>
                          <select
                            style={inputStyle}
                            value={item.clickAction || "filter"}
                            onChange={(e) => updateItem(item.id, { clickAction: e.target.value })}
                          >
                            <option value="filter">Filter products on Home Page</option>
                            <option value="redirect">Redirect to Shop Page (/shop?category=...)</option>
                          </select>
                        </div>
                      </div>
                    );
                  })()
                ) : isCoupon ? (
                  /* ── COUPON ADS BLOCK BODY ── */
                  (() => {
                    const errStyle = (key) =>
                      fieldErrors[`${item.id}:${key}`]
                        ? { borderColor: "#f87171", boxShadow: "0 0 0 1px rgba(248,113,113,0.3)" }
                        : {};
                    const errMsg = (key) =>
                      fieldErrors[`${item.id}:${key}`] ? (
                        <div style={{ color: "#f87171", fontSize: "0.7rem", marginTop: "0.22rem" }}>
                          {fieldErrors[`${item.id}:${key}`]}
                        </div>
                      ) : null;
                    return (
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                        <div className="admin-builder-grid-3">
                          <div>
                            <label style={labelStyle}>Tag Line (Pill Badge) *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("tagLine") }}
                              placeholder="EXCLUSIVE PROMO"
                              value={item.tagLine || ""}
                              onChange={(e) => updateItem(item.id, { tagLine: e.target.value })}
                            />
                            {errMsg("tagLine")}
                          </div>
                          <div>
                            <label style={labelStyle}>Heading *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("heading") }}
                              placeholder="Get 25% Off Your Entire Cart"
                              value={item.heading || ""}
                              onChange={(e) => updateItem(item.id, { heading: e.target.value })}
                            />
                            {errMsg("heading")}
                          </div>
                          <div>
                            <label style={labelStyle}>Coupon Code *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, textTransform: "uppercase", fontFamily: "monospace", letterSpacing: "0.08em", ...errStyle("couponCode") }}
                              placeholder="CYBER25"
                              value={item.couponCode || ""}
                              onChange={(e) => updateItem(item.id, { couponCode: e.target.value.toUpperCase() })}
                            />
                            {errMsg("couponCode")}
                          </div>
                        </div>
                        <div>
                          <label style={labelStyle}>Description *</label>
                          <textarea
                            rows={2}
                            style={{ ...inputStyle, resize: "vertical", ...errStyle("description") }}
                            placeholder="Apply code CYBER25 at checkout on all orders above ₹1,999..."
                            value={item.description || ""}
                            onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          />
                          {errMsg("description")}
                        </div>
                        <div className="admin-builder-grid-4">
                          <div>
                            <label style={labelStyle}>Button Text *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("buttonText") }}
                              placeholder="Shop Deal Now"
                              value={item.buttonText || ""}
                              onChange={(e) => updateItem(item.id, { buttonText: e.target.value })}
                            />
                            {errMsg("buttonText")}
                          </div>
                          <div>
                            <label style={labelStyle}>Button Link *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("buttonLink") }}
                              placeholder="/shop"
                              value={item.buttonLink || ""}
                              onChange={(e) => updateItem(item.id, { buttonLink: e.target.value })}
                            />
                            {errMsg("buttonLink")}
                          </div>
                          <div>
                            <label style={labelStyle}>Feature 1 Title *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("feature1Title") }}
                              placeholder="Instant Redemption at Checkout"
                              value={item.feature1Title || ""}
                              onChange={(e) => updateItem(item.id, { feature1Title: e.target.value })}
                            />
                            {errMsg("feature1Title")}
                          </div>
                          <div>
                            <label style={labelStyle}>Feature 1 Subtitle *</label>
                            <input
                              type="text"
                              style={{ ...inputStyle, ...errStyle("feature1Desc") }}
                              placeholder="One-click auto apply button on Cart & Checkout pages"
                              value={item.feature1Desc || ""}
                              onChange={(e) => updateItem(item.id, { feature1Desc: e.target.value })}
                            />
                            {errMsg("feature1Desc")}
                          </div>
                        </div>
                        <div className="admin-builder-grid-3">
                          <div>
                            <label style={labelStyle}>Feature 2 Title (Optional)</label>
                            <input
                              type="text"
                              style={inputStyle}
                              placeholder="COD & UPI Supported"
                              value={item.feature2Title || ""}
                              onChange={(e) => updateItem(item.id, { feature2Title: e.target.value })}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Feature 2 Subtitle (Optional)</label>
                            <input
                              type="text"
                              style={inputStyle}
                              placeholder="Pay via Razorpay, Google Pay, PhonePe, or Cash on Delivery"
                              value={item.feature2Desc || ""}
                              onChange={(e) => updateItem(item.id, { feature2Desc: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()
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
                        <div className="admin-builder-grid-3" style={{ marginBottom: "0.6rem" }}>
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
                              value={item.sourceType === "category" || item.sourceType === "subcategory" ? "category" : "products"}
                              onChange={(e) => updateItem(item.id, { sourceType: e.target.value })}
                            >
                              <option value="products">Specific Products</option>
                              <option value="category">Category</option>
                            </select>
                          </div>
                        </div>

                        {(item.sourceType === "category" || item.sourceType === "subcategory") && (() => {
                          const matchedCat = categories.find(
                            (c) => String(c.id || c.name) === String(item.categoryId)
                          );
                          const subList = Array.isArray(matchedCat?.subCategories)
                            ? matchedCat.subCategories
                            : [];
                          const catNameLower = String(matchedCat?.name || matchedCat?.title || "").toLowerCase();
                          const catProds = matchedCat
                            ? products.filter((p) => {
                              const inCat = String(p.category || p.category_name || "").toLowerCase().includes(catNameLower);
                              if (!inCat) return false;
                              if (item.subCategory && String(item.subCategory).trim()) {
                                const subQ = String(item.subCategory).toLowerCase().trim();
                                return `${p.subCategory || ""} ${p.subcategory || ""}`.toLowerCase().includes(subQ);
                              }
                              return true;
                            })
                            : [];

                          return (
                            <div style={{ display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.6rem", maxWidth: "640px" }}>
                                <div>
                                  <label style={labelStyle}>Category</label>
                                  <select
                                    style={inputStyle}
                                    value={item.categoryId || ""}
                                    onChange={(e) =>
                                      updateItem(item.id, {
                                        sourceType: "category",
                                        categoryId: e.target.value,
                                        subCategory: "",
                                        productIds: [],
                                      })
                                    }
                                  >
                                    <option value="">-- Choose a category --</option>
                                    {categories.map((cat) => (
                                      <option key={cat.id || cat.name} value={String(cat.id || cat.name)}>
                                        {cat.name || cat.title}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label style={labelStyle}>Sub-Category (Optional)</label>
                                  <select
                                    style={inputStyle}
                                    value={item.subCategory || ""}
                                    disabled={!matchedCat || subList.length === 0}
                                    onChange={(e) =>
                                      updateItem(item.id, {
                                        subCategory: e.target.value,
                                        productIds: [],
                                      })
                                    }
                                  >
                                    <option value="">
                                      {!matchedCat
                                        ? "-- Select category first --"
                                        : subList.length === 0
                                          ? "-- No sub-categories --"
                                          : "-- All sub-categories --"}
                                    </option>
                                    {subList.map((sc) => {
                                      const scName = typeof sc === "string" ? sc : sc.name || sc.title || "";
                                      return (
                                        <option key={sc.id || sc.slug || scName} value={scName}>
                                          {scName}
                                        </option>
                                      );
                                    })}
                                  </select>
                                </div>
                              </div>

                              {matchedCat && (
                                <div>
                                  <label style={labelStyle}>
                                    Choose Products (Optional — {selectedIds.length} selected; leave empty to show all)
                                  </label>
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
                                    {catProds.length === 0 ? (
                                      <div style={{ fontSize: "0.74rem", color: "var(--text-muted)", padding: "0.25rem" }}>
                                        No products found in this selection.
                                      </div>
                                    ) : (
                                      catProds.map((p) => {
                                        const checked = selectedIds.includes(String(p.id));
                                        return (
                                          <label
                                            key={p.id}
                                            style={{
                                              display: "flex",
                                              alignItems: "center",
                                              gap: "0.4rem",
                                              fontSize: "0.75rem",
                                              color: checked ? "#fff" : "var(--text-secondary)",
                                              cursor: "pointer",
                                              padding: "0.2rem 0.35rem",
                                              borderRadius: "4px",
                                              background: checked ? "rgba(59,130,246,0.18)" : "transparent",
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
                        })()}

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
                flexWrap: "wrap",
                gap: "0.65rem",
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
              <div className="admin-preview-device-group" role="group" aria-label="Preview viewport size">
                <button
                  type="button"
                  className={`admin-preview-device-btn${previewDevice === "desktop" ? " active" : ""}`}
                  onClick={() => setPreviewDevice("desktop")}
                >
                  <Monitor size={13} aria-hidden="true" /> Desktop
                </button>
                <button
                  type="button"
                  className={`admin-preview-device-btn${previewDevice === "tablet" ? " active" : ""}`}
                  onClick={() => setPreviewDevice("tablet")}
                >
                  <Tablet size={13} aria-hidden="true" /> Tablet
                </button>
                <button
                  type="button"
                  className={`admin-preview-device-btn${previewDevice === "mobile" ? " active" : ""}`}
                  onClick={() => setPreviewDevice("mobile")}
                >
                  <Smartphone size={13} aria-hidden="true" /> Mobile
                </button>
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
            <div style={{ flex: 1, overflowY: "auto", padding: "clamp(1rem, 2.5vw, 1.5rem) clamp(0.75rem, 2.5vw, 2rem)", background: "#050608" }}>
              {items.filter((i) => i.active !== false).length === 0 ? (
                <div style={{ textAlign: "center", padding: "4rem", color: "var(--text-muted)" }}>
                  No active banners or sections to preview.
                </div>
              ) : (
                <div className={`admin-preview-frame device-${previewDevice}`} style={{ display: "flex", flexDirection: "column", gap: "clamp(1.5rem, 3vw, 2rem)" }}>
                  {items
                    .filter((i) => i.active !== false)
                    .map((item) => {
                      if (item.kind === "banner") {
                        const slides = Array.isArray(item.slides) && item.slides.length > 0 ? item.slides : [];
                        const rawLayout = Number(item.layout);
                        const layoutCols =
                          rawLayout >= 1 && rawLayout <= 4
                            ? rawLayout
                            : slides.length >= 3
                              ? 3
                              : Math.max(1, slides.length);

                        if (layoutCols >= 2 && slides.length > 0) {
                          const scrollState = previewStripScrollState[item.id] || {
                            canLeft: false,
                            canRight: slides.length > layoutCols,
                          };
                          const scrollStrip = (dir) => {
                            const el = previewStripRefs.current[item.id];
                            if (!el) return;
                            el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.72), behavior: "smooth" });
                          };
                          return (
                            <section key={item.id} className="home-banner-wrap" aria-label={item.tagLine || item.label || "Promo Banners Preview"}>
                              {item.tagLine && (
                                <div className="home-banner-tag">{item.tagLine}</div>
                              )}
                              <div className="home-banner-strip-outer">
                                {slides.length > layoutCols && (
                                  <button
                                    type="button"
                                    aria-label="Scroll banners left"
                                    className="home-banner-strip-nav prev"
                                    disabled={!scrollState.canLeft}
                                    onClick={() => scrollStrip(-1)}
                                  >
                                    <ChevronLeft size={18} />
                                  </button>
                                )}
                                <div
                                  ref={(el) => {
                                    previewStripRefs.current[item.id] = el;
                                    if (el && !previewStripScrollState[item.id]) {
                                      requestAnimationFrame(() => syncPreviewStripScroll(item.id, el));
                                    }
                                  }}
                                  onScroll={(e) => syncPreviewStripScroll(item.id, e.currentTarget)}
                                  className={`home-banner-strip cols-${layoutCols}`}
                                  style={{ "--banner-cols": layoutCols }}
                                >
                                  {slides.map((sl, si) => {
                                    const isVid = sl.mediaType === "video" || String(sl.imageUrl || "").startsWith("data:video/");
                                    const hasTop = Boolean(sl.tagText || sl.title || sl.subtitle);
                                    const hasCardText = hasTop || Boolean(sl.buttonText);
                                    const raw = (sl.linkUrl || "").trim();
                                    const isExt = raw && (/^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes(".")));
                                    const href = !raw ? undefined : isExt ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                                    return (
                                      <article
                                        key={sl.id || si}
                                        className="home-banner-strip-card"
                                        style={{ cursor: href ? "pointer" : "default" }}
                                        onClick={(e) => {
                                          if (e.target.closest("a, button")) return;
                                          if (isExt && href) window.open(href, "_blank", "noopener,noreferrer");
                                        }}
                                      >
                                        {sl.imageUrl && (
                                          isVid ? (
                                            <video
                                              src={sl.imageUrl}
                                              autoPlay
                                              muted
                                              loop
                                              playsInline
                                              className="home-banner-media"
                                            />
                                          ) : (
                                            <img
                                              src={sl.imageUrl}
                                              alt={sl.title || item.tagLine || `Offer ${si + 1}`}
                                              loading="lazy"
                                              decoding="async"
                                              className="home-banner-media"
                                            />
                                          )
                                        )}
                                        {hasCardText && <div className="home-banner-strip-scrim" />}
                                        {hasTop && (
                                          <div className="home-banner-strip-top">
                                            {sl.tagText && <span className="home-banner-strip-eyebrow">{sl.tagText}</span>}
                                            {sl.title && <h3 className="home-banner-strip-title">{sl.title}</h3>}
                                            {sl.subtitle && <p className="home-banner-strip-subtitle">{sl.subtitle}</p>}
                                          </div>
                                        )}
                                        {sl.buttonText && (
                                          <div className="home-banner-strip-bottom">
                                            <a
                                              href={href}
                                              target={isExt ? "_blank" : undefined}
                                              rel={isExt ? "noopener noreferrer" : undefined}
                                              onClick={(e) => {
                                                if (!href || !isExt) e.preventDefault();
                                              }}
                                              className="home-banner-strip-cta"
                                            >
                                              <span>{sl.buttonText}</span>
                                              <ArrowRight size={13} aria-hidden="true" />
                                            </a>
                                          </div>
                                        )}
                                      </article>
                                    );
                                  })}
                                </div>
                                {slides.length > layoutCols && (
                                  <button
                                    type="button"
                                    aria-label="Scroll banners right"
                                    className="home-banner-strip-nav next"
                                    disabled={!scrollState.canRight}
                                    onClick={() => scrollStrip(1)}
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                )}
                              </div>
                            </section>
                          );
                        }

                        const activeIdx = Math.min(previewSlides[item.id] || 0, Math.max(slides.length - 1, 0));
                        const slide = slides[activeIdx] || {};
                        const isVideo = slide.mediaType === "video" || String(slide.imageUrl || "").startsWith("data:video/");
                        const hasContent = Boolean(slide.tagText || slide.title || slide.subtitle || slide.buttonText);
                        const goPreviewSlide = (delta) => {
                          if (slides.length <= 1) return;
                          setPreviewSlides((prev) => ({
                            ...prev,
                            [item.id]: ((prev[item.id] || 0) + delta + slides.length) % slides.length,
                          }));
                        };
                        return (
                          <section key={item.id} className="home-banner-wrap" aria-label={slide.title || item.tagLine || "Promotional Banner Preview"}>
                            {item.tagLine && (
                              <div className="home-banner-tag">{item.tagLine}</div>
                            )}
                            <div
                              className="home-banner-card"
                              style={{ cursor: slide.linkUrl?.trim() ? "pointer" : "default" }}
                              onTouchStart={(e) => {
                                previewBannerTouchX.current[item.id] = e.touches?.[0]?.clientX ?? null;
                              }}
                              onTouchEnd={(e) => {
                                const startX = previewBannerTouchX.current[item.id];
                                previewBannerTouchX.current[item.id] = null;
                                if (startX == null || slides.length <= 1) return;
                                const endX = e.changedTouches?.[0]?.clientX ?? startX;
                                const delta = startX - endX;
                                if (Math.abs(delta) < 40) return;
                                goPreviewSlide(delta > 0 ? 1 : -1);
                              }}
                              onClick={(e) => {
                                if (e.target.closest("a, button")) return;
                                const raw = (slide.linkUrl || "").trim();
                                if (!raw) return;
                                const isExternal = /^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes("."));
                                if (isExternal) {
                                  const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                                  window.open(href, "_blank", "noopener,noreferrer");
                                }
                              }}
                            >
                              {slide.imageUrl && (
                                isVideo ? (
                                  <video
                                    key={slide.id || activeIdx}
                                    src={slide.imageUrl}
                                    autoPlay
                                    muted
                                    loop
                                    playsInline
                                    className="home-banner-media"
                                  />
                                ) : (
                                  <img
                                    src={slide.imageUrl}
                                    alt={slide.title || item.tagLine || "Banner"}
                                    loading="eager"
                                    decoding="async"
                                    className="home-banner-media"
                                  />
                                )
                              )}
                              <div className={`home-banner-scrim${hasContent ? "" : " minimal"}`} />

                              {hasContent && (
                                <div className="home-banner-content">
                                  {slide.tagText && (
                                    <div className="home-banner-eyebrow">
                                      <span className="home-banner-eyebrow-line" aria-hidden="true" />
                                      <span>{slide.tagText}</span>
                                    </div>
                                  )}
                                  {slide.title && (
                                    <h2 className="home-banner-title">{slide.title}</h2>
                                  )}
                                  {slide.subtitle && (
                                    <p className="home-banner-subtitle">{slide.subtitle}</p>
                                  )}
                                  {slide.buttonText && (() => {
                                    const raw = (slide.linkUrl || "").trim();
                                    const isExternal = raw && (/^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes(".")));
                                    const href = !raw ? undefined : isExternal ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                                    return (
                                      <a
                                        href={href}
                                        target={isExternal ? "_blank" : undefined}
                                        rel={isExternal ? "noopener noreferrer" : undefined}
                                        onClick={(e) => {
                                          if (!href || !isExternal) e.preventDefault();
                                        }}
                                        className="home-banner-cta"
                                        style={{ cursor: href ? "pointer" : "default" }}
                                      >
                                        <span>{slide.buttonText}</span>
                                        <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                                      </a>
                                    );
                                  })()}
                                </div>
                              )}

                              {slides.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    aria-label="Previous slide"
                                    className="home-banner-nav prev"
                                    onClick={() => goPreviewSlide(-1)}
                                  >
                                    <ChevronLeft size={18} />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Next slide"
                                    className="home-banner-nav next"
                                    onClick={() => goPreviewSlide(1)}
                                  >
                                    <ChevronRight size={18} />
                                  </button>
                                  <div className="home-banner-dots" role="tablist" aria-label="Banner slides">
                                    {slides.map((sl, si) => (
                                      <button
                                        key={sl.id || si}
                                        type="button"
                                        role="tab"
                                        aria-selected={si === activeIdx}
                                        aria-label={`Slide ${si + 1}`}
                                        onClick={() =>
                                          setPreviewSlides((prev) => ({ ...prev, [item.id]: si }))
                                        }
                                        className={`home-banner-dot${si === activeIdx ? " active" : ""}`}
                                      />
                                    ))}
                                  </div>
                                </>
                              )}
                            </div>
                          </section>
                        );
                      }

                      if (item.kind === "text") {
                        const cardProd = item.cardProductId
                          ? products.find((p) => String(p.id) === String(item.cardProductId))
                          : null;
                        const currentPrice = Number(cardProd?.price || 0);
                        const originalPrice = Number(cardProd?.originalPrice || 0);
                        const hasDiscount = originalPrice > currentPrice && currentPrice > 0;
                        const savingsAmount = hasDiscount ? originalPrice - currentPrice : 0;
                        const discountPct = hasDiscount ? Math.round((savingsAmount / originalPrice) * 100) : 0;
                        const isNumericRating = item.stat1Value && /^\d+(\.\d+)?$/.test(String(item.stat1Value).trim());

                        const resolvePreviewLink = (rawLink) => {
                          const raw = (rawLink || "").trim();
                          const isExternal = raw && (/^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes(".")));
                          const href = !raw ? undefined : isExternal ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                          return { isExternal, href };
                        };

                        return (
                          <section key={item.id} className="home-hero-spotlight" aria-label={item.heading || "Featured Spotlight Preview"}>
                            <div className={`home-hero-grid${cardProd ? "" : " single-col"}`}>
                              <div className="home-hero-copy">
                                <div>
                                  {item.tagLine && (
                                    <div className="home-hero-eyebrow">
                                      <Sparkles size={13} aria-hidden="true" />
                                      <span>{item.tagLine}</span>
                                    </div>
                                  )}
                                  <h2 className="home-hero-title">{item.heading || "Untitled Heading"}</h2>
                                  {item.description && (
                                    <p className="home-hero-desc">{item.description}</p>
                                  )}
                                </div>

                                {(item.primaryBtnText || item.secondaryBtnText) && (
                                  <div className="home-hero-actions">
                                    {item.primaryBtnText && (() => {
                                      const { isExternal, href } = resolvePreviewLink(item.primaryBtnLink);
                                      return (
                                        <a
                                          href={href}
                                          target={isExternal ? "_blank" : undefined}
                                          rel={isExternal ? "noopener noreferrer" : undefined}
                                          onClick={(e) => {
                                            if (!href || !isExternal) e.preventDefault();
                                          }}
                                          className="home-hero-btn-primary"
                                          style={{ cursor: href ? "pointer" : "default" }}
                                        >
                                          <span>{item.primaryBtnText}</span>
                                          <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
                                        </a>
                                      );
                                    })()}
                                    {item.secondaryBtnText && (() => {
                                      const { isExternal, href } = resolvePreviewLink(item.secondaryBtnLink);
                                      return (
                                        <a
                                          href={href}
                                          target={isExternal ? "_blank" : undefined}
                                          rel={isExternal ? "noopener noreferrer" : undefined}
                                          onClick={(e) => {
                                            if (!href || !isExternal) e.preventDefault();
                                          }}
                                          className="home-hero-btn-secondary"
                                          style={{ cursor: href ? "pointer" : "default" }}
                                        >
                                          {item.secondaryBtnText}
                                        </a>
                                      );
                                    })()}
                                  </div>
                                )}

                                {(item.stat1Value || item.stat2Value) && (
                                  <div className="home-hero-stats">
                                    {item.stat1Value && (
                                      <div className="home-hero-stat-item">
                                        <div className="home-hero-stat-value">
                                          {isNumericRating && (
                                            <Star size={16} fill="#fbbf24" color="#fbbf24" aria-hidden="true" />
                                          )}
                                          <span>{item.stat1Value}</span>
                                        </div>
                                        {item.stat1Label && (
                                          <div className="home-hero-stat-label">{item.stat1Label}</div>
                                        )}
                                      </div>
                                    )}
                                    {item.stat2Value && (
                                      <div className="home-hero-stat-item accent">
                                        <div className="home-hero-stat-value">
                                          <CheckCircle2 size={16} aria-hidden="true" />
                                          <span>{item.stat2Value}</span>
                                        </div>
                                        {item.stat2Label && (
                                          <div className="home-hero-stat-label">{item.stat2Label}</div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {cardProd && (
                                <article className="home-hero-product-card">
                                  <div className="home-hero-product-stage">
                                    {cardProd.img && (
                                      <img
                                        src={cardProd.img}
                                        alt={cardProd.name || cardProd.title}
                                        loading="eager"
                                        decoding="async"
                                      />
                                    )}
                                    {item.cardTopBadge && (
                                      <span className="home-hero-card-badge">{item.cardTopBadge}</span>
                                    )}
                                    {hasDiscount && !item.cardPromoText && (
                                      <span className="home-hero-card-discount">{discountPct}% OFF</span>
                                    )}
                                  </div>

                                  <div className="home-hero-product-body">
                                    {item.cardPromoText && (
                                      <div className="home-hero-promo-pill">
                                        <Zap size={12} fill="currentColor" aria-hidden="true" />
                                        <span>{item.cardPromoText}</span>
                                      </div>
                                    )}

                                    <div className="home-hero-product-title">
                                      {cardProd.name || cardProd.title}
                                    </div>

                                    <div className="home-hero-product-footer">
                                      <div>
                                        <div className="home-hero-price-label">Special Price</div>
                                        <div className="home-hero-price-row">
                                          <span className="home-hero-price">
                                            ₹{currentPrice.toLocaleString("en-IN")}
                                          </span>
                                          {hasDiscount && (
                                            <span className="home-hero-mrp">
                                              ₹{originalPrice.toLocaleString("en-IN")}
                                            </span>
                                          )}
                                        </div>
                                        {hasDiscount && (
                                          <div className="home-hero-save">
                                            Save ₹{savingsAmount.toLocaleString("en-IN")}
                                          </div>
                                        )}
                                      </div>
                                      <span className="home-hero-card-cta">
                                        <span>{item.cardButtonText || "View Details"}</span>
                                        <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                                      </span>
                                    </div>
                                  </div>
                                </article>
                              )}
                            </div>
                          </section>
                        );
                      }

                      if (item.kind === "categories") {
                        const filteredCatProducts =
                          previewSelectedCat === "all"
                            ? products
                            : products.filter((p) =>
                              String(p.category || p.category_name || "")
                                .toLowerCase()
                                .includes(previewSelectedCat.toLowerCase())
                            );
                        return (
                          <section key={item.id} aria-label={item.title || "Browse by Category"}>
                            <div className="home-section-header">
                              <div>
                                {item.tagLine && (
                                  <div className="home-section-tag">{item.tagLine}</div>
                                )}
                                <h2 className="home-section-title">
                                  {item.title || "Browse by Category"}
                                </h2>
                                {item.subtitle && (
                                  <p className="home-section-subtitle">
                                    {item.subtitle}
                                  </p>
                                )}
                              </div>
                              <span className="home-section-link">
                                See All Products ›
                              </span>
                            </div>
                            <div className="home-cat-pills" style={{ marginBottom: "1.1rem" }}>
                              <button
                                type="button"
                                onClick={() => setPreviewSelectedCat("all")}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "0.75rem",
                                  padding: "0.55rem 1rem",
                                  borderRadius: "999px",
                                  border: previewSelectedCat === "all" ? "1.5px solid #2997ff" : "1px solid rgba(255,255,255,0.1)",
                                  background: previewSelectedCat === "all" ? "rgba(41,151,255,0.14)" : "rgba(255,255,255,0.04)",
                                  color: previewSelectedCat === "all" ? "#fff" : "#e2e8f0",
                                  fontSize: "0.83rem",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                <span>All Products</span>
                              </button>
                              {categories.map((cat) => {
                                const cName = cat.name || cat.title || "";
                                const isSel = previewSelectedCat.toLowerCase() === cName.toLowerCase();
                                return (
                                  <button
                                    key={cat.id || cName}
                                    type="button"
                                    onClick={() => setPreviewSelectedCat(cName)}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "0.75rem",
                                      padding: "0.55rem 1rem",
                                      borderRadius: "999px",
                                      border: isSel ? "1.5px solid #2997ff" : "1px solid rgba(255,255,255,0.1)",
                                      background: isSel ? "rgba(41,151,255,0.14)" : "rgba(255,255,255,0.04)",
                                      color: isSel ? "#fff" : "#e2e8f0",
                                      fontSize: "0.83rem",
                                      fontWeight: isSel ? 700 : 600,
                                      cursor: "pointer",
                                    }}
                                  >
                                    <span>{cName}</span>
                                  </button>
                                );
                              })}
                            </div>
                            {filteredCatProducts.length > 0 && (
                              <div className="home-product-grid">
                                {filteredCatProducts.slice(0, 8).map((p) => (
                                  <PreviewProductCard key={p.id} p={p} />
                                ))}
                              </div>
                            )}
                          </section>
                        );
                      }

                      if (item.kind === "coupon") {
                        const isCopied = copiedCouponId === item.id;
                        const hasFeatures = Boolean(item.feature1Title || item.feature2Title);
                        const raw = (item.buttonLink || "/shop").trim();
                        const isExt = /^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes("."));
                        const href = isExt ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                        return (
                          <section key={item.id} className="home-coupon-card" aria-label={item.heading || "Coupon Promotion Preview"}>
                            <div className={`home-coupon-grid${hasFeatures ? "" : " single-col"}`}>
                              <div>
                                {item.tagLine && <div className="home-coupon-tag">{item.tagLine}</div>}
                                <h2 className="home-coupon-title">{item.heading || "Special Coupon Offer"}</h2>
                                {item.description && <p className="home-coupon-desc">{item.description}</p>}
                                <div className="home-coupon-actions">
                                  {item.couponCode && (
                                    <button
                                      type="button"
                                      className={`home-coupon-code-btn${isCopied ? " copied" : ""}`}
                                      onClick={() => handleCopyCoupon(item.id, item.couponCode)}
                                      title="Click to copy coupon code"
                                    >
                                      <span>{isCopied ? "COPIED!" : item.couponCode}</span>
                                      {isCopied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                                    </button>
                                  )}
                                  {item.buttonText && (
                                    <a
                                      href={href}
                                      target={isExt ? "_blank" : undefined}
                                      rel={isExt ? "noopener noreferrer" : undefined}
                                      onClick={(e) => {
                                        if (!isExt) e.preventDefault();
                                      }}
                                      className="home-coupon-cta"
                                    >
                                      <span>{item.buttonText}</span>
                                      <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              </div>
                              {hasFeatures && (
                                <div className="home-coupon-features">
                                  {item.feature1Title && (
                                    <div className="home-coupon-feature">
                                      <CheckCircle2 size={18} className="home-coupon-feature-icon" aria-hidden="true" />
                                      <div>
                                        <p className="home-coupon-feature-title">{item.feature1Title}</p>
                                        {item.feature1Desc && <p className="home-coupon-feature-desc">{item.feature1Desc}</p>}
                                      </div>
                                    </div>
                                  )}
                                  {item.feature2Title && (
                                    <div className="home-coupon-feature">
                                      <CheckCircle2 size={18} className="home-coupon-feature-icon" aria-hidden="true" />
                                      <div>
                                        <p className="home-coupon-feature-title">{item.feature2Title}</p>
                                        {item.feature2Desc && <p className="home-coupon-feature-desc">{item.feature2Desc}</p>}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </section>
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
                        if (item.subCategory && String(item.subCategory).trim()) {
                          const subQ = String(item.subCategory).toLowerCase().trim();
                          sectionProducts = sectionProducts.filter((p) =>
                            `${p.subCategory || ""} ${p.subcategory || ""}`.toLowerCase().includes(subQ)
                          );
                        }
                        if (selectedIds.length > 0) {
                          sectionProducts = sectionProducts.filter((p) => selectedIds.includes(String(p.id)));
                        }
                      } else if (item.sourceType === "subcategory" && item.subCategory) {
                        const subQ = String(item.subCategory).toLowerCase();
                        sectionProducts = products.filter((p) =>
                          `${p.subcategory || ""} ${p.category || ""} ${p.name || ""}`
                            .toLowerCase()
                            .includes(subQ)
                        );
                      } else if (item.kind === "categories") {
                        // Dynamic live categories block — no required fields
                      } else if (item.kind === "text") {
                        if (!String(item.heading || "").trim()) {
                          const msg = "Heading is required.";
                          errs.push(`Text Block #${idx + 1}: ${msg}`);
                          nextFieldErrors[`${item.id}:heading`] = msg;
                          invalidIds[item.id] = true;
                        }
                      } else {
                        sectionProducts = products.filter((p) => selectedIds.includes(String(p.id)));
                      }

                      const isExpandedPreview = Boolean(expandedPreviewSections[item.id]);
                      const visibleProducts = isExpandedPreview ? sectionProducts : sectionProducts.slice(0, 4);

                      return (
                        <section key={item.id} aria-label={item.title || "Untitled Section"}>
                          {item.tagLine && (
                            <div className="home-section-tag">{item.tagLine}</div>
                          )}
                          <div className="home-section-header">
                            <h2 className="home-section-title">
                              {item.title || "Untitled Section"}
                            </h2>
                            {sectionProducts.length > 4 && (
                              <button
                                type="button"
                                className="home-section-link"
                                onClick={() =>
                                  setExpandedPreviewSections((prev) => ({
                                    ...prev,
                                    [item.id]: !prev[item.id],
                                  }))
                                }
                              >
                                {isExpandedPreview
                                  ? "Show Less"
                                  : "View More Products →"}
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
                            <div className="home-product-grid">
                              {visibleProducts.map((p) => (
                                <PreviewProductCard key={p.id} p={p} />
                              ))}
                            </div>
                          )}
                        </section>
                      );
                    })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <DeleteConfirmModal
        isOpen={Boolean(deleteTarget)}
        title={deleteTarget?.type === "slide" ? "Delete Slide?" : "Delete Block?"}
        itemLabel={deleteTarget?.label || ""}
        description="This action cannot be undone after saving."
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />

      {pendingLeaveTarget && (
        <div
          onClick={() => setPendingLeaveTarget(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(6, 8, 16, 0.78)",
            backdropFilter: "blur(6px)",
            zIndex: 10001,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "440px",
              background: "#121625",
              border: "1px solid rgba(251, 191, 36, 0.4)",
              borderRadius: "16px",
              padding: "1.75rem",
              textAlign: "center",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
            }}
          >
            <div style={{ fontSize: "1.9rem", marginBottom: "0.75rem" }}>⚠️</div>
            <h3 style={{ fontSize: "1.2rem", fontWeight: 700, color: "#fff", marginBottom: "0.5rem" }}>
              Unsaved Changes
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
              You have unsaved changes in <strong>Home Page Design</strong>. Do you want to save your draft before leaving?
            </p>
            <div style={{ display: "flex", gap: "0.6rem", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn btn-outline"
                style={{ color: "#f87171", borderColor: "rgba(248,113,113,0.45)" }}
                onClick={proceedPendingLeave}
              >
                Leave
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={handleSaveAndLeave}
              >
                {saving ? "Saving..." : "💾 Save & Leave"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
