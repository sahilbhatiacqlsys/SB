// src/pages/HomePage.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../data/storeData";
import { ArrowRight, Sparkles, Zap, Shield, Flame, Gift, Star, CheckCircle2, ChevronRight, Layers } from "lucide-react";

export default function HomePage() {
  const { products, categories: CATEGORIES } = useStore();
  const navigate = useNavigate();
  const [selectedCat, setSelectedCat] = useState("all");
  const [homeDesign, setHomeDesign] = useState(null);
  const [bannerSlides, setBannerSlides] = useState({});
  const [apiCategories, setApiCategories] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/settings/home-design?live=1").catch(() => null),
      apiFetch("/categories").catch(() => []),
    ]).then(([res, cats]) => {
      if (!active) return;
      const items = Array.isArray(res?.items) ? res.items.filter((i) => i.active !== false) : [];
      if (items.length > 0) setHomeDesign(items);
      const catList = Array.isArray(cats) ? cats : Array.isArray(cats?.categories) ? cats.categories : [];
      setApiCategories(catList);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!homeDesign) return;
    const multi = homeDesign.filter(
      (i) => i.kind === "banner" && Array.isArray(i.slides) && i.slides.length > 1
    );
    if (multi.length === 0) return;
    const timer = setInterval(() => {
      setBannerSlides((prev) => {
        const next = { ...prev };
        multi.forEach((b) => {
          next[b.id] = ((prev[b.id] || 0) + 1) % b.slides.length;
        });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [homeDesign]);

  // Real-time product counts per category
  const getProductCount = (catId) => {
    if (catId === "all") return products.length;
    return products.filter(
      (p) => p.categorySlug === catId || p.category.toLowerCase().includes(catId.toLowerCase())
    ).length;
  };

  // Products to show in Trending Flagships based on selected category on Home
  const displayedTrendingProducts = products
    .filter((p) => {
      if (selectedCat === "all") return true;
      return p.categorySlug === selectedCat || p.category.toLowerCase().includes(selectedCat.toLowerCase());
    })
    .slice(0, 8);

  const bestSellers = products.filter((p) => p.badge?.toLowerCase().includes("seller") || p.rating >= 4.8).slice(0, 8);
  const audioGear = products.filter((p) => p.categorySlug === "electric").slice(0, 4);
  const footwearDrops = products.filter((p) => p.categorySlug === "shoes").slice(0, 4);
  const under5000Deals = products.filter((p) => p.price <= 5000).slice(0, 4);

  // Setup Scroll Intersection Observer with instant fallback
  useEffect(() => {
    // If IntersectionObserver is not supported, reveal all immediately
    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll(".scroll-reveal").forEach((el) => el.classList.add("visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "50px 0px 50px 0px" }
    );

    const elements = document.querySelectorAll(".scroll-reveal");
    elements.forEach((el) => observer.observe(el));

    // Fail-safe: Reveal all elements after 400ms to guarantee no blank content on fast scroll or mobile
    const timer = setTimeout(() => {
      document.querySelectorAll(".scroll-reveal").forEach((el) => el.classList.add("visible"));
    }, 400);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [displayedTrendingProducts, selectedCat]);

  // Render dynamic Home Page Design published from Admin if available
  if (homeDesign && homeDesign.length > 0) {
    return (
      <div className="animate-fade-in" style={{ maxWidth: "1280px", margin: "0 auto", padding: "1.5rem 1.5rem 4rem", display: "flex", flexDirection: "column", gap: "2.5rem" }}>
        {homeDesign.map((item) => {
          if (item.kind === "banner") {
            const slides = Array.isArray(item.slides) ? item.slides : [];
            if (slides.length === 0) return null;
            const activeIdx = Math.min(bannerSlides[item.id] || 0, slides.length - 1);
            const slide = slides[activeIdx] || {};
            const isVideo = slide.mediaType === "video" || String(slide.imageUrl || "").startsWith("data:video/");
            return (
              <div key={item.id}>
                {item.tagLine && (
                  <div style={{ display: "inline-flex", padding: "0.2rem 0.7rem", borderRadius: "999px", background: "rgba(34,197,94,0.14)", border: "1px solid rgba(34,197,94,0.3)", color: "#4ade80", fontSize: "0.7rem", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.6rem" }}>
                    {item.tagLine}
                  </div>
                )}
                <div
                  style={{
                    position: "relative",
                    borderRadius: "20px",
                    overflow: "hidden",
                    minHeight: "360px",
                    display: "flex",
                    alignItems: "center",
                    padding: "2.75rem 3rem",
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: !isVideo && slide.imageUrl
                      ? `linear-gradient(90deg, rgba(5,6,12,0.86) 0%, rgba(5,6,12,0.42) 55%, rgba(5,6,12,0.12) 100%), url("${slide.imageUrl}") center/cover no-repeat`
                      : "linear-gradient(135deg, #1e1b4b 0%, #0f172a 60%, #050608 100%)",
                  }}
                >
                  {isVideo && slide.imageUrl && (
                    <>
                      <video key={slide.id || activeIdx} src={slide.imageUrl} autoPlay muted loop playsInline style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
                      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(5,6,12,0.86) 0%, rgba(5,6,12,0.42) 55%, rgba(5,6,12,0.12) 100%)" }} />
                    </>
                  )}
                  <div style={{ position: "relative", zIndex: 2, maxWidth: "560px" }}>
                    {slide.tagText && (
                      <div style={{ color: "#c4b5fd", fontSize: "0.74rem", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "0.75rem" }}>
                        {slide.tagText}
                      </div>
                    )}
                    {slide.title && (
                      <h2 style={{ margin: "0 0 0.7rem", fontSize: "clamp(1.8rem, 4vw, 2.8rem)", lineHeight: 1.08, fontWeight: 900, color: "#fff" }}>
                        {slide.title}
                      </h2>
                    )}
                    {slide.subtitle && (
                      <p style={{ margin: "0 0 1.4rem", color: "rgba(226,232,240,0.84)", fontSize: "1rem", lineHeight: 1.55 }}>
                        {slide.subtitle}
                      </p>
                    )}
                    {slide.buttonText && (
                      <Link to={slide.linkUrl || "/shop"} className="btn-primary" style={{ padding: "0.72rem 1.6rem", borderRadius: "999px" }}>
                        {slide.buttonText} <ArrowRight size={16} />
                      </Link>
                    )}
                  </div>
                  {slides.length > 1 && (
                    <div style={{ position: "absolute", bottom: "16px", left: "50%", transform: "translateX(-50%)", zIndex: 2, display: "flex", gap: "7px", padding: "0.3rem 0.55rem", borderRadius: "999px", background: "rgba(0,0,0,0.4)" }}>
                      {slides.map((sl, si) => (
                        <button key={sl.id || si} type="button" onClick={() => setBannerSlides((prev) => ({ ...prev, [item.id]: si }))} style={{ width: si === activeIdx ? "24px" : "8px", height: "8px", borderRadius: "999px", border: "none", cursor: "pointer", background: si === activeIdx ? "#a78bfa" : "rgba(255,255,255,0.45)" }} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          if (item.kind === "text") {
            const cardProd = item.cardProductId ? products.find((p) => String(p.id) === String(item.cardProductId)) : null;
            return (
              <div
                key={item.id}
                style={{
                  display: "grid",
                  gridTemplateColumns: cardProd ? "repeat(auto-fit, minmax(min(100%, 320px), 1fr))" : "1fr",
                  gap: "2.25rem",
                  alignItems: "stretch",
                  padding: "1.75rem",
                  borderRadius: "20px",
                  border: "1.5px solid rgba(59, 130, 246, 0.55)",
                  boxShadow: "0 0 28px rgba(59, 130, 246, 0.14)",
                  background: "linear-gradient(135deg, rgba(15,23,42,0.8), rgba(5,6,8,0.96))",
                }}
              >
                <div style={{ minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: "1.25rem", padding: "0.5rem 0" }}>
                  <div>
                    {item.tagLine && (
                      <div style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", padding: "0.28rem 0.85rem", borderRadius: "999px", background: "rgba(59,130,246,0.16)", border: "1px solid rgba(59,130,246,0.45)", color: "#93c5fd", fontSize: "0.75rem", fontWeight: 700, marginBottom: "1rem" }}>
                        <Sparkles size={14} /> {item.tagLine}
                      </div>
                    )}
                    <h2 style={{ margin: "0 0 0.85rem", fontSize: "clamp(2rem, 3.6vw, 2.85rem)", lineHeight: 1.1, letterSpacing: "-0.8px", fontWeight: 900, background: "linear-gradient(180deg, #ffffff 0%, #bfdbfe 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", overflowWrap: "anywhere" }}>
                      {item.heading}
                    </h2>
                    {item.description && (
                      <p style={{ margin: "0 0 1.4rem", color: "rgba(226,232,240,0.78)", fontSize: "0.96rem", lineHeight: 1.6, maxWidth: "560px", overflowWrap: "anywhere" }}>
                        {item.description}
                      </p>
                    )}
                    {(item.primaryBtnText || item.secondaryBtnText) && (
                      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                        {item.primaryBtnText && (
                          <Link to={item.primaryBtnLink || "/shop"} className="btn-primary" style={{ padding: "0.7rem 1.5rem", borderRadius: "999px" }}>
                            {item.primaryBtnText} <ArrowRight size={16} />
                          </Link>
                        )}
                        {item.secondaryBtnText && (
                          <Link to={item.secondaryBtnLink || "/orders"} className="btn-secondary" style={{ padding: "0.7rem 1.5rem", borderRadius: "999px" }}>
                            {item.secondaryBtnText}
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                  {(item.stat1Value || item.stat2Value) && (
                    <div style={{ display: "flex", gap: "1.75rem", alignItems: "center", paddingTop: "1rem", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                      {item.stat1Value && (
                        <div>
                          <div style={{ fontSize: "1.4rem", fontWeight: 900, color: "#fff" }}>{item.stat1Value}</div>
                          <div style={{ fontSize: "0.74rem", color: "#9ca3af" }}>{item.stat1Label}</div>
                        </div>
                      )}
                      {item.stat1Value && item.stat2Value && <div style={{ width: "1px", height: "32px", background: "rgba(255,255,255,0.12)" }} />}
                      {item.stat2Value && (
                        <div>
                          <div style={{ fontSize: "1.4rem", fontWeight: 900, color: "#34d399" }}>{item.stat2Value}</div>
                          <div style={{ fontSize: "0.74rem", color: "#9ca3af" }}>{item.stat2Label}</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {cardProd && (
                  <div style={{ borderRadius: "20px", overflow: "hidden", border: "1.5px solid rgba(59,130,246,0.6)", boxShadow: "0 12px 32px rgba(0,0,0,0.45)", background: "#0d111a", display: "flex", flexDirection: "column" }}>
                    <div style={{ position: "relative", aspectRatio: "4 / 3", width: "100%", background: "#0d111a", overflow: "hidden" }}>
                      {cardProd.img && <img src={cardProd.img} alt={cardProd.name} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center", display: "block" }} />}
                      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(13,17,26,0.18) 0%, rgba(13,17,26,0) 60%, rgba(13,17,26,0.7) 90%, #0d111a 100%)", pointerEvents: "none" }} />
                      {item.cardTopBadge && (
                        <span style={{ position: "absolute", top: "12px", left: "12px", padding: "0.28rem 0.72rem", borderRadius: "999px", background: "rgba(15,23,42,0.65)", backdropFilter: "blur(8px)", border: "1px solid rgba(255,255,255,0.18)", color: "#f1f5f9", fontSize: "0.68rem", fontWeight: 600 }}>
                          {item.cardTopBadge}
                        </span>
                      )}
                    </div>
                    <div style={{ padding: "0.85rem 1.2rem 1.15rem", background: "#0d111a" }}>
                      {item.cardPromoText && (
                        <div style={{ display: "inline-flex", padding: "0.18rem 0.55rem", borderRadius: "999px", background: "rgba(52,211,153,0.12)", border: "1px solid rgba(52,211,153,0.28)", fontSize: "0.68rem", color: "#34d399", fontWeight: 700, marginBottom: "0.45rem" }}>
                          ⚡ {item.cardPromoText}
                        </div>
                      )}
                      <div style={{ fontSize: "1.05rem", fontWeight: 800, color: "#f8fafc", marginBottom: "0.85rem", lineHeight: 1.32, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                        {cardProd.name}
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "0.75rem" }}>
                        <div>
                          <div style={{ fontSize: "0.66rem", color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.5px" }}>Special Price</div>
                          <div style={{ display: "flex", alignItems: "baseline", gap: "0.45rem" }}>
                            <span style={{ fontSize: "1.3rem", fontWeight: 900, color: "#fff", lineHeight: 1 }}>
                              ₹{Number(cardProd.price || 0).toLocaleString("en-IN")}
                            </span>
                            {Number(cardProd.originalPrice || 0) > Number(cardProd.price || 0) && (
                              <span style={{ fontSize: "0.85rem", color: "#64748b", textDecoration: "line-through", fontWeight: 600 }}>
                                ₹{Number(cardProd.originalPrice).toLocaleString("en-IN")}
                              </span>
                            )}
                          </div>
                        </div>
                        <Link to={`/product/${cardProd.id}`} className="btn-primary" style={{ padding: "0.52rem 1.05rem", borderRadius: "10px", fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                          {item.cardButtonText || "View Details"} →
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          }

          if (item.kind === "categories") {
            const filtered = selectedCat === "all" ? products : products.filter((p) => p.categorySlug === selectedCat || p.category.toLowerCase().includes(selectedCat.toLowerCase()));
            return (
              <div key={item.id}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
                  <div>
                    {item.tagLine && <div style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.6px", color: "#38bdf8", textTransform: "uppercase", marginBottom: "0.3rem" }}>{item.tagLine}</div>}
                    <h2 style={{ margin: "0 0 0.25rem", fontSize: "1.9rem", fontWeight: 900, color: "#fff" }}>{item.title || "Browse by Category"}</h2>
                    {item.subtitle && <p style={{ margin: 0, fontSize: "0.86rem", color: "#94a3b8" }}>{item.subtitle}</p>}
                  </div>
                  <Link to="/shop" style={{ padding: "0.45rem 0.95rem", borderRadius: "10px", border: "1px solid rgba(59,130,246,0.45)", background: "rgba(59,130,246,0.12)", color: "#60a5fa", fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
                    See All Products ›
                  </Link>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: item.clickAction === "redirect" ? 0 : "1.25rem" }}>
                  <button
                    type="button"
                    onClick={() => (item.clickAction === "redirect" ? navigate("/shop") : setSelectedCat("all"))}
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem", padding: "0.6rem 1rem", borderRadius: "12px", border: selectedCat === "all" ? "1.5px solid #3b82f6" : "1px solid rgba(255,255,255,0.1)", background: selectedCat === "all" ? "rgba(59,130,246,0.14)" : "rgba(255,255,255,0.04)", color: "#fff", fontSize: "0.84rem", fontWeight: 700, cursor: "pointer" }}
                  >
                    <span>All Products</span>
                  </button>
                  {CATEGORIES.filter((c) => c.id !== "all").map((cat) => {
                    const isSel = selectedCat === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => (item.clickAction === "redirect" ? navigate(`/shop?category=${encodeURIComponent(cat.slug || cat.id)}`) : setSelectedCat(cat.id))}
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem", padding: "0.6rem 1rem", borderRadius: "12px", border: isSel ? "1.5px solid #3b82f6" : "1px solid rgba(255,255,255,0.1)", background: isSel ? "rgba(59,130,246,0.14)" : "rgba(255,255,255,0.04)", color: isSel ? "#fff" : "#e2e8f0", fontSize: "0.84rem", fontWeight: isSel ? 700 : 600, cursor: "pointer" }}
                      >
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
                {item.clickAction !== "redirect" && filtered.length > 0 && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "1.25rem" }}>
                    {filtered.slice(0, 8).map((p) => (
                      <ProductCard key={p.id} product={p} />
                    ))}
                  </div>
                )}
              </div>
            );
          }

          // Section block
          const selectedIds = Array.isArray(item.productIds) ? item.productIds.map(String) : [];
          let secProducts = [];
          if (item.sourceType === "category" && item.categoryId) {
            const matched =
              apiCategories.find((c) => String(c.id || c.name) === String(item.categoryId)) ||
              CATEGORIES.find((c) => String(c.id || c.name) === String(item.categoryId));
            const catName = String(matched?.name || matched?.title || item.categoryId).toLowerCase();
            secProducts = products.filter((p) => String(p.category || "").toLowerCase().includes(catName));
            if (item.subCategory && String(item.subCategory).trim()) {
              const subQ = String(item.subCategory).toLowerCase().trim();
              secProducts = secProducts.filter((p) =>
                `${p.subCategory || ""} ${p.subcategory || ""}`.toLowerCase().includes(subQ)
              );
            }
            if (selectedIds.length > 0) {
              secProducts = secProducts.filter((p) => selectedIds.includes(String(p.id)));
            }
          } else if (item.sourceType === "subcategory" && item.subCategory) {
            const q = String(item.subCategory).toLowerCase();
            secProducts = products.filter((p) => `${p.subCategory || ""} ${p.category || ""} ${p.name || ""}`.toLowerCase().includes(q));
          } else {
            secProducts = products.filter((p) => selectedIds.includes(String(p.id)));
          }
          return (
            <div key={item.id}>
              {item.tagLine && <div style={{ display: "inline-flex", padding: "0.18rem 0.65rem", borderRadius: "999px", background: "rgba(59,130,246,0.16)", border: "1px solid rgba(59,130,246,0.32)", color: "#60a5fa", fontSize: "0.66rem", fontWeight: 800, textTransform: "uppercase", marginBottom: "0.4rem" }}>{item.tagLine}</div>}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", gap: "1rem" }}>
                <h2 style={{ margin: 0, fontSize: "1.6rem", fontWeight: 800, color: "#fff" }}>{item.title || "Featured Collection"}</h2>
                {secProducts.length > 4 && (
                  <Link to="/shop" style={{ color: "#60a5fa", fontSize: "0.84rem", fontWeight: 600, textDecoration: "none" }}>
                    View More Products →
                  </Link>
                )}
              </div>
              {secProducts.length > 0 && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))", gap: "1.25rem" }}>
                  {secProducts.slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="animate-fade-in" style={{ paddingBottom: "4rem" }}>
      {/* ════════ HERO SECTION ════════ */}
      <section
        className="hero-section"
        style={{
          position: "relative",
          minHeight: "82vh",
          display: "flex",
          alignItems: "center",
          padding: "3.5rem 1.5rem",
          maxWidth: "1280px",
          margin: "0 auto",
          overflow: "hidden"
        }}
      >
        {/* Ambient 3D Glowing Orbs */}
        <div
          className="ambient-orb"
          style={{
            width: "350px",
            height: "350px",
            background: "radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, rgba(139, 92, 246, 0) 70%)",
            top: "5%",
            left: "-5%"
          }}
        />
        <div
          className="ambient-orb"
          style={{
            width: "420px",
            height: "420px",
            background: "radial-gradient(circle, rgba(6, 182, 212, 0.3) 0%, rgba(6, 182, 212, 0) 70%)",
            bottom: "0%",
            right: "-8%",
            animationDelay: "-6s"
          }}
        />
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
            gap: "3rem",
            alignItems: "center",
            width: "100%",
            zIndex: 2
          }}
        >
          {/* Left Hero Content */}
          <div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "0.4rem 1rem",
                borderRadius: "var(--radius-full)",
                background: "rgba(139, 92, 246, 0.15)",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                color: "var(--accent-purple-light)",
                fontSize: "0.85rem",
                fontWeight: 700,
                marginBottom: "1.5rem"
              }}
              className="animate-pulse-glow"
            >
              <Sparkles size={16} />
              <span>Next-Gen Lifestyle &amp; Tech Collection 2026</span>
            </div>

            <h1
              style={{
                fontSize: "clamp(2.5rem, 5vw, 4.2rem)",
                fontWeight: 900,
                lineHeight: 1.1,
                marginBottom: "1.25rem",
                letterSpacing: "-1.5px"
              }}
            >
              Precision Audio, <br />
              <span className="gradient-text">Elite Runner Shoes</span> &amp; Gadgets.
            </h1>

            <p
              style={{
                fontSize: "clamp(1rem, 2vw, 1.15rem)",
                color: "var(--text-secondary)",
                marginBottom: "2.25rem",
                maxWidth: "520px",
                lineHeight: 1.6
              }}
            >
              Curated flagship headphones, carbon propulsion footwear, and titanium smart wearables crafted for speed, aesthetics, and pure performance.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
              <Link to="/shop" className="btn-primary" style={{ padding: "0.9rem 2rem", fontSize: "1.02rem" }}>
                Explore Collection <ArrowRight size={18} />
              </Link>
              <Link to="/orders" className="btn-secondary" style={{ padding: "0.9rem 1.8rem" }}>
                Track Live Order
              </Link>
            </div>

            {/* Social Trust Metrics */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1.25rem 1.75rem",
                marginTop: "2.5rem",
                paddingTop: "1.5rem",
                borderTop: "1px solid rgba(255, 255, 255, 0.08)"
              }}
            >
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#fff" }}>4.9★</div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>10,000+ Happy Customers</div>
              </div>
              <div style={{ width: "1px", height: "35px", background: "rgba(255, 255, 255, 0.1)" }} />
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#34d399" }}>Instant</div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Same-day Dispatch</div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual Showcase */}
          <div style={{ position: "relative", display: "grid", placeItems: "center" }}>
            <div
              style={{
                width: "100%",
                maxWidth: "460px",
                borderRadius: "28px",
                overflow: "hidden",
                position: "relative",
                boxShadow: "0 25px 60px rgba(0, 0, 0, 0.8), 0 0 50px rgba(139, 92, 246, 0.25)",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                background: "#0c101d"
              }}
              className="animate-float hero-visual-card"
            >
              <img
                src="https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1000&auto=format&fit=crop&q=80"
                alt="Airpods Pro Max Banner"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover"
                }}
              />

              {/* Top-left subtle badge inside card */}
              <div
                style={{
                  position: "absolute",
                  top: "16px",
                  left: "16px",
                  zIndex: 2,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "rgba(10, 13, 24, 0.75)",
                  backdropFilter: "blur(12px)",
                  WebkitBackdropFilter: "blur(12px)",
                  border: "1px solid rgba(139, 92, 246, 0.3)",
                  padding: "0.35rem 0.85rem",
                  borderRadius: "20px",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  color: "#c4b5fd"
                }}
              >
                <span>👟</span>
                <span>Carbon Propulsion • +85% Return</span>
              </div>

              {/* Bottom Glass Information Card (Properly positioned, no overlap with buttons) */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  background: "linear-gradient(180deg, rgba(10, 13, 24, 0) 0%, rgba(10, 13, 24, 0.85) 25%, rgba(10, 13, 24, 0.98) 100%)",
                  padding: "2rem 1.6rem 1.6rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  zIndex: 2
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2px" }}>
                  <span
                    className="badge badge-purple"
                    style={{
                      fontSize: "0.72rem",
                      padding: "3px 8px",
                      borderRadius: "6px"
                    }}
                  >
                    Featured Release
                  </span>
                  <span style={{ fontSize: "0.72rem", color: "#34d399", fontWeight: 700, display: "flex", alignItems: "center", gap: "4px" }}>
                    ⚡ Promo: Save 25% with CYBER25
                  </span>
                </div>

                <h3 style={{ fontSize: "1.35rem", color: "#ffffff", fontWeight: 800, margin: 0, letterSpacing: "-0.3px" }}>
                  Airpods Pro Max 2024
                </h3>

                <p style={{ fontSize: "0.84rem", color: "#cbd5e1", margin: "2px 0 12px", lineHeight: 1.5 }}>
                  Spatial Audio with Dynamic Head Tracking &amp; Titanium Headband.
                </p>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingTop: "10px",
                    borderTop: "1px solid rgba(255, 255, 255, 0.08)"
                  }}
                >
                  <div>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", display: "block" }}>Special Price</span>
                    <span style={{ fontSize: "1.5rem", fontWeight: 900, color: "#fff" }}>₹9,999</span>
                  </div>
                  <Link
                    to="/product/1"
                    className="btn-primary"
                    style={{
                      padding: "0.6rem 1.35rem",
                      fontSize: "0.88rem",
                      fontWeight: 700,
                      borderRadius: "10px",
                      boxShadow: "0 4px 15px rgba(139, 92, 246, 0.4)"
                    }}
                  >
                    <span>View Details</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════ BROWSE BY CATEGORY INTERACTIVE SECTION ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "1rem auto 4rem", padding: "0 1.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "1.75rem"
          }}
        >
          <div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "0.8rem", color: "var(--accent-purple-light)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>
              <Layers size={14} /> Catalog Explorer
            </div>
            <h2 style={{ fontSize: "2rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px", fontWeight: 800 }}>
              <span>Browse by Category</span>
            </h2>
            <p style={{ fontSize: "0.9rem", color: "var(--text-muted)" }}>
              Select a category to filter flagship products or view its complete collection
            </p>
          </div>
          <Link
            to="/shop"
            style={{
              color: "var(--accent-purple-light)",
              fontSize: "0.92rem",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "0.5rem 1rem",
              borderRadius: "10px",
              background: "rgba(139, 92, 246, 0.12)",
              border: "1px solid rgba(139, 92, 246, 0.3)",
              textDecoration: "none",
              transition: "all 0.2s ease"
            }}
          >
            <span>See All Products ({products.length})</span>
            <ChevronRight size={15} />
          </Link>
        </div>

        {/* Category Cards Grid */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(175px, 1fr))",
            gap: "0.85rem",
            marginBottom: "1.5rem"
          }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCat === cat.id;
            const count = getProductCount(cat.id);

            return (
              <div
                key={cat.id}
                onClick={() => setSelectedCat(cat.id)}
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "14px",
                  background: isSelected
                    ? "linear-gradient(135deg, rgba(139, 92, 246, 0.28) 0%, rgba(37, 99, 235, 0.22) 100%)"
                    : "rgba(255, 255, 255, 0.03)",
                  border: isSelected ? "1.5px solid var(--accent-purple-light)" : "1px solid var(--border)",
                  boxShadow: isSelected ? "0 8px 20px rgba(139, 92, 246, 0.22)" : "none",
                  cursor: "pointer",
                  transition: "background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "10px",
                  position: "relative"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                  <h4 style={{ color: "#fff", fontSize: "0.92rem", fontWeight: 700, margin: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {cat.name}
                  </h4>
                  <span
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: isSelected ? "#c4b5fd" : "var(--text-muted)",
                      background: isSelected ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.06)",
                      padding: "2px 7px",
                      borderRadius: "6px",
                      flexShrink: 0
                    }}
                  >
                    {count}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Category Subcategories Quick Bar */}
        {(() => {
          const activeObj = CATEGORIES.find((c) => c.id === selectedCat);
          if (!activeObj || !activeObj.subCategories || activeObj.subCategories.length === 0) return null;

          return (
            <div
              style={{
                background: "rgba(139, 92, 246, 0.08)",
                border: "1px solid rgba(139, 92, 246, 0.25)",
                borderRadius: "14px",
                padding: "0.85rem 1.25rem",
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                animation: "fadeIn 0.2s ease"
              }}
            >
              <span style={{ fontSize: "0.82rem", fontWeight: 700, color: "#c4b5fd" }}>
                {activeObj.name} Sub-Categories:
              </span>
              {activeObj.subCategories.map((sub) => (
                <Link
                  key={sub.id}
                  to={`/shop?category=${activeObj.id}&sub=${sub.id}`}
                  style={{
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    color: "#fff",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    padding: "4px 10px",
                    borderRadius: "8px",
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    transition: "all 0.15s ease"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(6, 182, 212, 0.2)";
                    e.currentTarget.style.borderColor = "rgba(6, 182, 212, 0.4)";
                    e.currentTarget.style.color = "#38bdf8";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.06)";
                    e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.12)";
                    e.currentTarget.style.color = "#fff";
                  }}
                >
                  <span>•</span>
                  <span>{sub.name}</span>
                </Link>
              ))}
            </div>
          );
        })()}
      </section>

      {/* ════════ FEATURED PRODUCTS GRID (SYNCED WITH SELECTED CATEGORY) ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <span className="badge badge-purple" style={{ marginBottom: "0.5rem" }}>
              {selectedCat === "all" ? "Handpicked For You" : `Filtered by ${CATEGORIES.find((c) => c.id === selectedCat)?.name}`}
            </span>
            <h2 style={{ fontSize: "2rem", color: "#fff" }}>Trending Flagships</h2>
          </div>
          <Link
            to={selectedCat === "all" ? "/shop" : `/shop?category=${selectedCat}`}
            style={{ color: "var(--accent-purple-light)", fontSize: "0.9rem", fontWeight: 700, textDecoration: "none" }}
          >
            View More {CATEGORIES.find((c) => c.id === selectedCat)?.name} →
          </Link>
        </div>

        {displayedTrendingProducts.length === 0 ? (
          <div className="glass-panel" style={{ padding: "3rem 2rem", textAlign: "center", borderRadius: "20px" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "1rem" }}>No products found in this category.</p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 265px), 1fr))",
              gap: "1.75rem"
            }}
          >
            {displayedTrendingProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* ════════ PROMOTIONAL VIP BANNER (CYBER25 COUPON) ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div
          className="glass-panel promo-banner-panel"
          style={{
            borderRadius: "24px",
            position: "relative",
            overflow: "hidden",
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(6, 182, 212, 0.15) 100%)",
            border: "1px solid rgba(139, 92, 246, 0.35)",
            boxShadow: "var(--shadow-glow)"
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
              gap: "2rem",
              alignItems: "center"
            }}
          >
            <div>
              <span className="badge badge-emerald" style={{ marginBottom: "0.75rem" }}>
                Exclusive Promo
              </span>
              <h2 style={{ fontSize: "2.4rem", color: "#fff", lineHeight: 1.2, marginBottom: "0.75rem" }}>
                Get 25% Off Your Entire Cart
              </h2>
              <p style={{ color: "#cbd5e1", fontSize: "1rem", marginBottom: "1.5rem", maxWidth: "480px" }}>
                Apply code <strong>CYBER25</strong> at checkout on all orders above ₹1,999. Includes complimentary express courier shipping across India.
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <div
                  style={{
                    padding: "0.6rem 1.2rem",
                    borderRadius: "10px",
                    background: "rgba(0, 0, 0, 0.4)",
                    border: "1px dashed rgba(255, 255, 255, 0.3)",
                    fontFamily: "monospace",
                    fontSize: "1.1rem",
                    fontWeight: 800,
                    letterSpacing: "2px",
                    color: "#a78bfa"
                  }}
                >
                  CYBER25
                </div>
                <Link to="/shop" className="btn-emerald">
                  Shop Deal Now <ArrowRight size={16} />
                </Link>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="glass-card" style={{ padding: "1.2rem", display: "flex", alignItems: "center", gap: "1rem" }}>
                <CheckCircle2 size={24} color="#34d399" />
                <div>
                  <h4 style={{ color: "#fff", fontSize: "0.95rem" }}>Instant Redemption at Checkout</h4>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>One-click auto apply button on Cart &amp; Checkout pages</p>
                </div>
              </div>
              <div className="glass-card" style={{ padding: "1.2rem", display: "flex", alignItems: "center", gap: "1rem" }}>
                <CheckCircle2 size={24} color="#34d399" />
                <div>
                  <h4 style={{ color: "#fff", fontSize: "0.95rem" }}>COD &amp; UPI Supported</h4>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Pay via Razorpay, Google Pay, PhonePe, or Cash on Delivery</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════ BEST SELLERS SECTION ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <span className="badge badge-emerald" style={{ marginBottom: "0.5rem" }}>Top Rated</span>
            <h2 style={{ fontSize: "2rem", color: "#fff" }}>Customer Favorites &amp; Top Picks</h2>
          </div>
          <Link to="/shop" style={{ color: "var(--accent-purple-light)", fontWeight: 700, fontSize: "0.9rem" }}>
            View Full Catalogue →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 265px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ════════ CATEGORY SPOTLIGHT 1: ELECTRIC & AUDIO GEAR ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: "2rem",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div>
            <span className="badge badge-cyan" style={{ marginBottom: "0.5rem" }}>
              ⚡ High Fidelity Audio &amp; Power
            </span>
            <h2 style={{ fontSize: "2rem", color: "#fff" }}>Electric &amp; Acoustic Collection</h2>
          </div>
          <Link
            to="/shop?category=electric"
            style={{ color: "#38bdf8", fontWeight: 700, fontSize: "0.9rem", textDecoration: "none" }}
          >
            Explore All Electronics →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 265px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {audioGear.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ════════ CATEGORY SPOTLIGHT 2: ELITE RUNNER & SNEAKER DROPS ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: "2rem",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div>
            <span className="badge badge-purple" style={{ marginBottom: "0.5rem" }}>
              👟 Elite Cushioning &amp; Speed
            </span>
            <h2 style={{ fontSize: "2rem", color: "#fff" }}>Footwear &amp; Sneaker Drops</h2>
          </div>
          <Link
            to="/shop?category=shoes"
            style={{ color: "var(--accent-purple-light)", fontWeight: 700, fontSize: "0.9rem", textDecoration: "none" }}
          >
            Explore All Footwear →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 265px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {footwearDrops.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ════════ BUDGET BUYS: UNDER ₹5,000 ESSENTIALS ════════ */}
      <section className="scroll-reveal" style={{ maxWidth: "1280px", margin: "0 auto 3rem", padding: "0 1.5rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: "2rem",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div>
            <span className="badge badge-emerald" style={{ marginBottom: "0.5rem" }}>
              🏷️ Pocket Friendly Picks
            </span>
            <h2 style={{ fontSize: "2rem", color: "#fff" }}>Under ₹5,000 Everyday Essentials</h2>
          </div>
          <Link
            to="/shop"
            style={{ color: "#34d399", fontWeight: 700, fontSize: "0.9rem", textDecoration: "none" }}
          >
            View Budget Catalog →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 265px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {under5000Deals.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

    </div>
  );
}
