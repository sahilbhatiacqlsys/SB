// src/pages/HomePage.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../data/storeData";
import { ArrowRight, Sparkles, Zap, Shield, Flame, Gift, Star, CheckCircle2, ChevronRight, Layers } from "lucide-react";

export default function HomePage() {
  const { products } = useStore();
  const navigate = useNavigate();
  const [selectedCat, setSelectedCat] = useState("all");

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
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1.2rem",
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
                  padding: "1.35rem 1.25rem",
                  borderRadius: "18px",
                  background: isSelected
                    ? "linear-gradient(135deg, rgba(139, 92, 246, 0.28) 0%, rgba(37, 99, 235, 0.22) 100%)"
                    : "rgba(255, 255, 255, 0.03)",
                  border: isSelected ? "2px solid var(--accent-purple-light)" : "1px solid var(--border)",
                  boxShadow: isSelected ? "0 10px 25px rgba(139, 92, 246, 0.25)" : "none",
                  cursor: "pointer",
                  transition: "background 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "12px",
                  position: "relative"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "2rem" }}>{cat.icon}</span>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      color: isSelected ? "#c4b5fd" : "var(--text-muted)",
                      background: isSelected ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.06)",
                      padding: "3px 8px",
                      borderRadius: "6px"
                    }}
                  >
                    {count} items
                  </span>
                </div>

                <div>
                  <h4 style={{ color: "#fff", fontSize: "1.05rem", fontWeight: 700, marginBottom: "4px" }}>
                    {cat.name}
                  </h4>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", lineHeight: 1.4, minHeight: "2.2rem" }}>
                    {cat.id === "all"
                      ? "Explore complete collection across all gear"
                      : cat.subCategories
                        ? cat.subCategories.map((s) => s.name).slice(0, 2).join(", ") + " & more"
                        : "Flagship series"}
                  </p>
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingTop: "10px",
                    marginTop: "4px"
                  }}
                >
                  <span
                    style={{
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      color: isSelected ? "#38bdf8" : "var(--text-secondary)"
                    }}
                  >
                    {isSelected ? "● Filter Active" : "Click to Filter"}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (cat.id === "all") {
                        navigate("/shop");
                      } else {
                        navigate(`/shop?category=${cat.id}`);
                      }
                    }}
                    style={{
                      background: "rgba(255, 255, 255, 0.08)",
                      border: "none",
                      color: "#fff",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      padding: "4px 8px",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      gap: "3px",
                      cursor: "pointer"
                    }}
                    title={`Open full ${cat.name} page`}
                  >
                    <span>Open</span>
                    <ArrowRight size={12} />
                  </button>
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
            Explore All Electric Gear →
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
