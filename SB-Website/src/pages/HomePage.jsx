// src/pages/HomePage.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import ProductCard from "../components/ProductCard";
import HomePageSkeleton from "../components/skeletons/HomePageSkeleton";
import { CATEGORIES } from "../data/storeData";
import { ArrowRight, Sparkles, Zap, Shield, Flame, Gift, Star, CheckCircle2, ChevronLeft, ChevronRight, Layers, Copy, Check } from "lucide-react";

const HOME_DESIGN_CACHE_KEY = "sb_home_design_live_v1";

function readCachedHomeDesign() {
  try {
    const raw = sessionStorage.getItem(HOME_DESIGN_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export default function HomePage() {
  const { products, categories: CATEGORIES } = useStore();
  const navigate = useNavigate();
  const [selectedCat, setSelectedCat] = useState("all");
  const [homeDesign, setHomeDesign] = useState(() => readCachedHomeDesign());
  const [homeDesignLoaded, setHomeDesignLoaded] = useState(() => readCachedHomeDesign() !== null);
  const [bannerSlides, setBannerSlides] = useState({});
  const [pausedBanners, setPausedBanners] = useState({});
  const bannerTouchX = useRef({});
  const bannerStripRefs = useRef({});
  const [stripScrollState, setStripScrollState] = useState({});
  const [copiedCouponId, setCopiedCouponId] = useState(null);
  const [apiCategories, setApiCategories] = useState([]);

  const handleCopyCoupon = (id, code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCouponId(id);
    setTimeout(() => setCopiedCouponId((cur) => (cur === id ? null : cur)), 2000);
  };

  const syncStripScroll = (id, el) => {
    if (!el) return;
    const canLeft = el.scrollLeft > 2;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setStripScrollState((prev) => {
      const cur = prev[id];
      if (cur && cur.canLeft === canLeft && cur.canRight === canRight) return prev;
      return { ...prev, [id]: { canLeft, canRight } };
    });
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/settings/home-design?live=1").catch(() => null),
      apiFetch("/categories").catch(() => []),
    ]).then(([res, cats]) => {
      if (!active) return;
      const items = Array.isArray(res?.items) ? res.items.filter((i) => i.active !== false) : [];
      if (items.length > 0) {
        setHomeDesign(items);
        try {
          sessionStorage.setItem(HOME_DESIGN_CACHE_KEY, JSON.stringify(items));
        } catch {
          // ignore storage quota errors
        }
      } else if (res !== null) {
        setHomeDesign([]);
        try {
          sessionStorage.removeItem(HOME_DESIGN_CACHE_KEY);
        } catch {
          // ignore
        }
      }
      setHomeDesignLoaded(true);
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
          if (pausedBanners[b.id]) return;
          next[b.id] = ((prev[b.id] || 0) + 1) % b.slides.length;
        });
        return next;
      });
    }, 4500);
    return () => clearInterval(timer);
  }, [homeDesign, pausedBanners]);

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

  // Show dark matching skeleton while initial live CMS config loads (prevents fallback flash)
  if (!homeDesignLoaded) {
    return <HomePageSkeleton />;
  }

  // Render dynamic Home Page Design published from Admin if available
  if (homeDesign && homeDesign.length > 0) {
    return (
      <div className="home-page-shell">
        {homeDesign.map((item) => {
          if (item.kind === "banner") {
            const slides = Array.isArray(item.slides) ? item.slides : [];
            if (slides.length === 0) return null;
            const rawLayout = Number(item.layout);
            const layoutCols =
              rawLayout >= 1 && rawLayout <= 4
                ? rawLayout
                : slides.length >= 3
                  ? 3
                  : Math.max(1, slides.length);

            if (layoutCols >= 2) {
              const scrollState = stripScrollState[item.id] || {
                canLeft: false,
                canRight: slides.length > layoutCols,
              };
              const scrollStrip = (dir) => {
                const el = bannerStripRefs.current[item.id];
                if (!el) return;
                el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.72), behavior: "smooth" });
              };
              return (
                <section key={item.id} className="home-banner-wrap" aria-label={item.tagLine || item.label || "Promotional Offers"}>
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
                        bannerStripRefs.current[item.id] = el;
                        if (el && !stripScrollState[item.id]) {
                          requestAnimationFrame(() => syncStripScroll(item.id, el));
                        }
                      }}
                      onScroll={(e) => syncStripScroll(item.id, e.currentTarget)}
                      className={`home-banner-strip cols-${layoutCols}`}
                      style={{ "--banner-cols": layoutCols }}
                    >
                      {slides.map((sl, si) => {
                        const isVid = sl.mediaType === "video" || String(sl.imageUrl || "").startsWith("data:video/");
                        const hasTop = Boolean(sl.tagText || sl.title || sl.subtitle);
                        const hasCardText = hasTop || Boolean(sl.buttonText);
                        const raw = (sl.linkUrl || "").trim();
                        const isExt = raw && (/^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes(".")));
                        const href = !raw ? "" : isExt ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                        return (
                          <article
                            key={sl.id || si}
                            className="home-banner-strip-card"
                            style={{ cursor: href ? "pointer" : "default" }}
                            onClick={(e) => {
                              if (e.target.closest("a, button")) return;
                              if (!href) return;
                              if (isExt) window.open(href, "_blank", "noopener,noreferrer");
                              else navigate(href);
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
                            {sl.buttonText && (() => {
                              const btnHref = href || "/shop";
                              return (
                                <div className="home-banner-strip-bottom">
                                  {isExt ? (
                                    <a href={btnHref} target="_blank" rel="noopener noreferrer" className="home-banner-strip-cta">
                                      <span>{sl.buttonText}</span>
                                      <ArrowRight size={13} aria-hidden="true" />
                                    </a>
                                  ) : (
                                    <Link to={btnHref} className="home-banner-strip-cta">
                                      <span>{sl.buttonText}</span>
                                      <ArrowRight size={13} aria-hidden="true" />
                                    </Link>
                                  )}
                                </div>
                              );
                            })()}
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

            const activeIdx = Math.min(bannerSlides[item.id] || 0, slides.length - 1);
            const slide = slides[activeIdx] || {};
            const isVideo = slide.mediaType === "video" || String(slide.imageUrl || "").startsWith("data:video/");
            const hasContent = Boolean(slide.tagText || slide.title || slide.subtitle || slide.buttonText);
            const goSlide = (delta) => {
              setBannerSlides((prev) => ({
                ...prev,
                [item.id]: ((prev[item.id] || 0) + delta + slides.length) % slides.length,
              }));
            };
            return (
              <section
                key={item.id}
                className="home-banner-wrap"
                aria-label={slide.title || item.tagLine || "Promotional Banner"}
                onMouseEnter={() => setPausedBanners((prev) => ({ ...prev, [item.id]: true }))}
                onMouseLeave={() => setPausedBanners((prev) => ({ ...prev, [item.id]: false }))}
                onFocus={() => setPausedBanners((prev) => ({ ...prev, [item.id]: true }))}
                onBlur={() => setPausedBanners((prev) => ({ ...prev, [item.id]: false }))}
              >
                {item.tagLine && (
                  <div className="home-banner-tag">{item.tagLine}</div>
                )}
                <div
                  className="home-banner-card"
                  style={{ cursor: slide.linkUrl?.trim() ? "pointer" : "default" }}
                  onTouchStart={(e) => {
                    bannerTouchX.current[item.id] = e.touches?.[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    const startX = bannerTouchX.current[item.id];
                    bannerTouchX.current[item.id] = null;
                    if (startX == null || slides.length <= 1) return;
                    const endX = e.changedTouches?.[0]?.clientX ?? startX;
                    const delta = startX - endX;
                    if (Math.abs(delta) < 40) return;
                    goSlide(delta > 0 ? 1 : -1);
                  }}
                  onClick={(e) => {
                    if (e.target.closest("a, button")) return;
                    const raw = (slide.linkUrl || "").trim();
                    if (!raw) return;
                    const isExternal = /^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes("."));
                    const href = isExternal ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                    if (isExternal) {
                      window.open(href, "_blank", "noopener,noreferrer");
                    } else {
                      navigate(href);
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
                        const raw = (slide.linkUrl || "/shop").trim();
                        const isExternal = /^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes("."));
                        const href = isExternal ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
                        return isExternal ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="home-banner-cta">
                            <span>{slide.buttonText}</span>
                            <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                          </a>
                        ) : (
                          <Link to={href} className="home-banner-cta">
                            <span>{slide.buttonText}</span>
                            <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                          </Link>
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
                        onClick={() => goSlide(-1)}
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next slide"
                        className="home-banner-nav next"
                        onClick={() => goSlide(1)}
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
                            onClick={() => setBannerSlides((prev) => ({ ...prev, [item.id]: si }))}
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
            const cardProd = item.cardProductId ? products.find((p) => String(p.id) === String(item.cardProductId)) : null;
            const currentPrice = Number(cardProd?.price || 0);
            const originalPrice = Number(cardProd?.originalPrice || 0);
            const hasDiscount = originalPrice > currentPrice && currentPrice > 0;
            const savingsAmount = hasDiscount ? originalPrice - currentPrice : 0;
            const discountPct = hasDiscount ? Math.round((savingsAmount / originalPrice) * 100) : 0;
            const isNumericRating = item.stat1Value && /^\d+(\.\d+)?$/.test(String(item.stat1Value).trim());

            const resolveLink = (rawLink, fallback) => {
              const raw = (rawLink || fallback).trim();
              const isExternal = /^(https?:\/\/|www\.)/i.test(raw) || (!raw.startsWith("/") && raw.includes("."));
              const href = isExternal ? (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`) : raw;
              return { isExternal, href };
            };

            return (
              <section key={item.id} className="home-hero-spotlight" aria-label={item.heading || "Featured Spotlight"}>
                <div className={`home-hero-grid${cardProd ? "" : " single-col"}`}>
                  <div className="home-hero-copy">
                    <div>
                      {item.tagLine && (
                        <div className="home-hero-eyebrow">
                          <Sparkles size={13} aria-hidden="true" />
                          <span>{item.tagLine}</span>
                        </div>
                      )}
                      {item.heading && (
                        <h2 className="home-hero-title">{item.heading}</h2>
                      )}
                      {item.description && (
                        <p className="home-hero-desc">{item.description}</p>
                      )}
                    </div>

                    {(item.primaryBtnText || item.secondaryBtnText) && (
                      <div className="home-hero-actions">
                        {item.primaryBtnText && (() => {
                          const { isExternal, href } = resolveLink(item.primaryBtnLink, "/shop");
                          return isExternal ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="home-hero-btn-primary">
                              <span>{item.primaryBtnText}</span>
                              <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
                            </a>
                          ) : (
                            <Link to={href} className="home-hero-btn-primary">
                              <span>{item.primaryBtnText}</span>
                              <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
                            </Link>
                          );
                        })()}
                        {item.secondaryBtnText && (() => {
                          const { isExternal, href } = resolveLink(item.secondaryBtnLink, "/orders");
                          return isExternal ? (
                            <a href={href} target="_blank" rel="noopener noreferrer" className="home-hero-btn-secondary">
                              {item.secondaryBtnText}
                            </a>
                          ) : (
                            <Link to={href} className="home-hero-btn-secondary">
                              {item.secondaryBtnText}
                            </Link>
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
                      <Link to={`/product/${cardProd.id}`} className="home-hero-product-stage" aria-label={`View ${cardProd.name}`}>
                        {cardProd.img && (
                          <img
                            src={cardProd.img}
                            alt={cardProd.name}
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
                      </Link>

                      <div className="home-hero-product-body">
                        {item.cardPromoText && (
                          <div className="home-hero-promo-pill">
                            <Zap size={12} fill="currentColor" aria-hidden="true" />
                            <span>{item.cardPromoText}</span>
                          </div>
                        )}

                        <Link to={`/product/${cardProd.id}`} className="home-hero-product-title">
                          {cardProd.name}
                        </Link>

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
                          <Link to={`/product/${cardProd.id}`} className="home-hero-card-cta">
                            <span>{item.cardButtonText || "View Details"}</span>
                            <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  )}
                </div>
              </section>
            );
          }

          if (item.kind === "categories") {
            const filtered = selectedCat === "all" ? products : products.filter((p) => p.categorySlug === selectedCat || p.category.toLowerCase().includes(selectedCat.toLowerCase()));
            return (
              <section key={item.id} aria-label={item.title || "Browse by Category"}>
                <div className="home-section-header">
                  <div>
                    {item.tagLine && <div className="home-section-tag">{item.tagLine}</div>}
                    <h2 className="home-section-title">{item.title || "Browse by Category"}</h2>
                    {item.subtitle && <p className="home-section-subtitle">{item.subtitle}</p>}
                  </div>
                  <Link to="/shop" className="home-section-link">
                    See All Products ›
                  </Link>
                </div>
                <div className="home-cat-pills" style={{ marginBottom: item.clickAction === "redirect" ? 0 : "1.15rem" }}>
                  <button
                    type="button"
                    onClick={() => (item.clickAction === "redirect" ? navigate("/shop") : setSelectedCat("all"))}
                    style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem", padding: "0.55rem 1rem", borderRadius: "999px", border: selectedCat === "all" ? "1.5px solid #2997ff" : "1px solid rgba(255,255,255,0.1)", background: selectedCat === "all" ? "rgba(41,151,255,0.14)" : "rgba(255,255,255,0.04)", color: "#fff", fontSize: "0.83rem", fontWeight: 700, cursor: "pointer" }}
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
                        style={{ display: "inline-flex", alignItems: "center", gap: "0.75rem", padding: "0.55rem 1rem", borderRadius: "999px", border: isSel ? "1.5px solid #2997ff" : "1px solid rgba(255,255,255,0.1)", background: isSel ? "rgba(41,151,255,0.14)" : "rgba(255,255,255,0.04)", color: isSel ? "#fff" : "#e2e8f0", fontSize: "0.83rem", fontWeight: isSel ? 700 : 600, cursor: "pointer" }}
                      >
                        <span>{cat.name}</span>
                      </button>
                    );
                  })}
                </div>
                {item.clickAction !== "redirect" && filtered.length > 0 && (
                  <div className="home-product-grid">
                    {filtered.slice(0, 8).map((p) => (
                      <ProductCard key={p.id} product={p} />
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
              <section key={item.id} className="home-coupon-card" aria-label={item.heading || "Coupon Promotion"}>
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
                        isExt ? (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="home-coupon-cta">
                            <span>{item.buttonText}</span>
                            <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                          </a>
                        ) : (
                          <Link to={href} className="home-coupon-cta">
                            <span>{item.buttonText}</span>
                            <ArrowRight size={15} className="btn-arrow" aria-hidden="true" />
                          </Link>
                        )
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
            <section key={item.id} aria-label={item.title || "Featured Collection"}>
              {item.tagLine && (
                <div className="home-section-tag">{item.tagLine}</div>
              )}
              <div className="home-section-header">
                <h2 className="home-section-title">
                  {item.title || "Featured Collection"}
                </h2>
                {secProducts.length > 4 && (
                  <Link to="/shop" className="home-section-link">
                    View More Products →
                  </Link>
                )}
              </div>
              {secProducts.length > 0 && (
                <div className="home-product-grid">
                  {secProducts.slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </section>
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
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.75rem",
                color: "var(--accent-purple-light)",
                background: "rgba(59, 130, 246, 0.14)",
                border: "1px solid rgba(59, 130, 246, 0.35)",
                padding: "0.28rem 0.75rem",
                borderRadius: "999px",
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                marginBottom: "0.6rem",
              }}
            >
              <Layers size={13} /> Catalog Explorer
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
