// src/pages/HomePage.jsx
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../data/storeData";
import { ArrowRight, Sparkles, CheckCircle2, Zap } from "lucide-react";

export default function HomePage() {
  const { products, wishlist } = useStore();
  const [selectedCat, setSelectedCat] = useState("all");

  const filteredCatalog = selectedCat === "all"
    ? products
    : products.filter((p) => {
        const catSlug = p.categorySlug?.toLowerCase() || "";
        const catName = p.category?.toLowerCase() || "";
        const target = selectedCat.toLowerCase();
        return (
          catSlug === target ||
          catSlug.includes(target) ||
          target.includes(catSlug) ||
          catName === target ||
          catName.includes(target) ||
          (target === "accessories" && (catSlug === "accessories" || catName.includes("accessories") || catName.includes("wallet") || catName.includes("bag"))) ||
          (target === "fashion" && (catSlug === "fashion" || catName.includes("fashion") || catName.includes("style") || catName.includes("apparel") || catName.includes("clothing")))
        );
      });

  const featuredProducts = filteredCatalog.slice(0, 4);
  const bestSellers = products.filter((p) => p.badge?.toLowerCase().includes("seller") || p.rating >= 4.8);

  return (
    <div style={{ paddingBottom: "5rem" }}>
      {/* ════════ HERO SECTION ════════ */}
      <section
        style={{
          position: "relative",
          minHeight: "75vh",
          display: "flex",
          alignItems: "center",
          padding: "3rem 1.5rem",
          maxWidth: "1320px",
          margin: "0 auto",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "3rem",
            alignItems: "center",
            width: "100%",
          }}
        >
          {/* Left Hero Content */}
          <div>
            <div
              style={{
                display: "inline-block",
                padding: "4px 14px",
                background: "linear-gradient(180deg, #ffffff 0%, #f1f5f9 100%)",
                border: "1.5px solid #334155",
                boxShadow: "0 2px 0 #334155, 0 3px 6px rgba(15,23,42,0.08)",
                borderRadius: "6px",
                color: "#1e293b",
                fontSize: "0.82rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "1.25rem",
              }}
            >
              NEXT-GEN TECH &amp; GEAR COLLECTION 2026
            </div>

            <h1
              style={{
                fontSize: "clamp(2.5rem, 5vw, 4.2rem)",
                fontWeight: 900,
                lineHeight: 1.05,
                marginBottom: "1.25rem",
                color: "#0f172a",
                textTransform: "uppercase",
                letterSpacing: "-1.5px",
              }}
            >
              PRECISION AUDIO, <br />
              <span style={{ background: "linear-gradient(180deg, #f1f5f9 0%, #e2e8f0 100%)", padding: "0 8px", border: "1.5px solid #334155", borderRadius: "6px" }}>
                RUNNING SHOES
              </span> &amp; GADGETS.
            </h1>

            <p
              style={{
                fontSize: "clamp(1rem, 2vw, 1.15rem)",
                color: "#262626",
                marginBottom: "2rem",
                maxWidth: "520px",
                lineHeight: 1.5,
                fontWeight: 600,
              }}
            >
              Curated flagship headphones, carbon propulsion footwear, and titanium smart wearables crafted for high performance and unapologetic aesthetic.
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem" }}>
              <Link to="/shop" className="btn-primary" style={{ padding: "0.85rem 2rem", fontSize: "1rem" }}>
                EXPLORE STORE <ArrowRight size={18} />
              </Link>
              <Link to="/orders" className="btn-secondary" style={{ padding: "0.85rem 1.8rem" }}>
                TRACK ORDER
              </Link>
            </div>

            {/* Social Trust Metrics */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1.5rem",
                marginTop: "2.5rem",
                paddingTop: "1.5rem",
                borderTop: "2px dashed #000",
                flexWrap: "wrap",
              }}
            >
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "#000" }}>4.9/5</div>
                <div style={{ fontSize: "0.78rem", color: "#525252", fontWeight: 700 }}>10,000+ Customers</div>
              </div>
              <div style={{ width: "2px", height: "35px", background: "#000" }} />
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "#000" }}>INSTANT</div>
                <div style={{ fontSize: "0.78rem", color: "#525252", fontWeight: 700 }}>Same-day Dispatch</div>
              </div>
              <div style={{ width: "2px", height: "35px", background: "#000" }} />
              <div>
                <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "#000" }}>100%</div>
                <div style={{ fontSize: "0.78rem", color: "#525252", fontWeight: 700 }}>Genuine Warranty</div>
              </div>
            </div>
          </div>

          {/* Right Hero Visual Showcase */}
          <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
            <div
              className="animate-float"
              style={{
                width: "100%",
                maxWidth: "460px",
                height: "480px",
                border: "4px solid #000",
                boxShadow: "8px 8px 0px #000",
                background: "#ffffff",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <img
                src="https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=1000&auto=format&fit=crop&q=80"
                alt="Airpods Pro Max Banner"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              
              {/* Neo-Brutalist Bottom Box */}
              <div
                style={{
                  position: "absolute",
                  left: "12px",
                  right: "12px",
                  bottom: "12px",
                  background: "#ffffff",
                  border: "3px solid #000",
                  boxShadow: "4px 4px 0px #000",
                  padding: "1.1rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                  <span
                    style={{
                      background: "var(--brutal-yellow)",
                      border: "1.5px solid #000",
                      padding: "2px 8px",
                      fontSize: "0.72rem",
                      fontWeight: 900,
                      textTransform: "uppercase",
                    }}
                  >
                    FEATURED RELEASE
                  </span>
                  <span style={{ fontSize: "0.78rem", fontWeight: 900, color: "#000" }}>
                    CODE: CYBER25
                  </span>
                </div>

                <h3 style={{ fontSize: "1.25rem", fontWeight: 900, color: "#000", marginBottom: "0.2rem", textTransform: "uppercase" }}>
                  Airpods Pro Max 2024
                </h3>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "0.6rem" }}>
                  <span style={{ fontSize: "1.45rem", fontWeight: 900, color: "#000" }}>₹9,999</span>
                  <Link
                    to="/product/1"
                    className="btn-primary"
                    style={{
                      padding: "0.45rem 1rem",
                      fontSize: "0.82rem",
                      boxShadow: "2px 2px 0px #000",
                    }}
                  >
                    VIEW DETAILS
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════ CATEGORY CHIPS STRIP (NEO-BRUTALIST WHITE) ════════ */}
      <section style={{ maxWidth: "1320px", margin: "1rem auto 3.5rem", padding: "0 1.5rem" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            marginBottom: "1.2rem",
          }}
        >
          <div>
            <h2 style={{ fontSize: "1.8rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
              BROWSE BY CATEGORY
            </h2>
            <p style={{ fontSize: "0.88rem", color: "#525252", fontWeight: 700 }}>
              Filter products synchronized with SB inventory catalogue
            </p>
          </div>
          <Link
            to="/shop"
            style={{
              color: "#000",
              fontSize: "0.9rem",
              fontWeight: 900,
              textTransform: "uppercase",
              textDecoration: "underline",
              display: "flex",
              alignItems: "center",
              gap: "4px",
            }}
          >
            See All Products ({products.length}) →
          </Link>
        </div>

        {/* Category Filter Buttons */}
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCat === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCat(cat.id)}
                style={{
                  padding: "0.65rem 1.25rem",
                  background: isSelected 
                    ? "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)" 
                    : "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
                  border: "1.5px solid #334155",
                  boxShadow: isSelected 
                    ? "0 1px 0 #0f172a, 0 2px 4px rgba(15,23,42,0.1)" 
                    : "0 3px 0 #334155, 0 4px 8px rgba(15,23,42,0.06)",
                  borderRadius: "8px",
                  transform: isSelected ? "translateY(2px)" : "none",
                  color: isSelected ? "#ffffff" : "#0f172a",
                  fontWeight: 800,
                  fontSize: "0.88rem",
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                  transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                <span>{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ════════ FEATURED PRODUCTS GRID ════════ */}
      <section style={{ maxWidth: "1320px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div style={{ marginBottom: "2rem" }}>
          <div
            style={{
              display: "inline-block",
              background: "linear-gradient(180deg, #334155 0%, #1e293b 100%)",
              color: "#fff",
              border: "1.5px solid #0f172a",
              boxShadow: "0 2px 0 #0f172a",
              borderRadius: "6px",
              padding: "3px 10px",
              fontSize: "0.75rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "0.4rem",
            }}
          >
            HANDPICKED FOR YOU
          </div>
          <h2 style={{ fontSize: "2rem", color: "#0f172a", fontWeight: 900, textTransform: "uppercase" }}>
            TRENDING FLAGSHIPS
          </h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "2rem",
          }}
        >
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* ════════ PROMOTIONAL VIP BANNER (CYBER25 COUPON) ════════ */}
      <section style={{ maxWidth: "1320px", margin: "0 auto 4.5rem", padding: "0 1.5rem" }}>
        <div
          style={{
            background: "linear-gradient(145deg, #1e293b 0%, #0f172a 100%)",
            border: "2px solid #0f172a",
            boxShadow: "0 10px 0 #cbd5e1, 0 20px 35px rgba(15, 23, 42, 0.18)",
            borderRadius: "16px",
            padding: "3rem 2.5rem",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "2rem",
              alignItems: "center",
            }}
          >
            <div>
              <div
                style={{
                  display: "inline-block",
                  background: "rgba(255, 255, 255, 0.12)",
                  border: "1px solid rgba(255, 255, 255, 0.2)",
                  color: "#f8fafc",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontSize: "0.75rem",
                  fontWeight: 800,
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "0.8rem",
                }}
              >
                EXCLUSIVE PROMO DROP
              </div>
              <h2
                style={{
                  fontSize: "clamp(2rem, 3.5vw, 2.8rem)",
                  color: "#ffffff !important",
                  fontWeight: 900,
                  lineHeight: 1.1,
                  marginBottom: "0.75rem",
                  textTransform: "uppercase",
                }}
              >
                GET 25% OFF YOUR ENTIRE CART
              </h2>
              <p style={{ color: "#cbd5e1", fontSize: "1rem", marginBottom: "1.5rem", maxWidth: "480px", fontWeight: 600 }}>
                Apply code <strong>CYBER25</strong> at checkout on all orders above ₹1,999. Includes insured express courier dispatch across India.
              </p>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <div
                  style={{
                    padding: "0.7rem 1.4rem",
                    background: "#ffffff",
                    border: "2px solid #0f172a",
                    boxShadow: "0 3px 0 #0f172a, 0 4px 8px rgba(0,0,0,0.15)",
                    borderRadius: "8px",
                    fontFamily: "monospace",
                    fontSize: "1.2rem",
                    fontWeight: 900,
                    letterSpacing: "2px",
                    color: "#0f172a",
                  }}
                >
                  CYBER25
                </div>
                <Link to="/shop" className="btn-primary" style={{ background: "linear-gradient(180deg, #334155 0%, #1e293b 100%)", border: "1.5px solid rgba(255,255,255,0.2)" }}>
                  SHOP DEAL NOW <ArrowRight size={18} />
                </Link>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  borderRadius: "10px",
                  padding: "1.2rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                }}
              >
                <CheckCircle2 size={24} color="#38bdf8" />
                <div>
                  <h4 style={{ color: "#ffffff", fontSize: "0.95rem", fontWeight: 800, textTransform: "uppercase" }}>
                    Instant Checkout Redemption
                  </h4>
                  <p style={{ fontSize: "0.82rem", color: "#94a3b8", fontWeight: 600 }}>
                    One-click auto-apply button on Cart &amp; Checkout pages
                  </p>
                </div>
              </div>
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
                  borderRadius: "10px",
                  padding: "1.2rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "1rem",
                }}
              >
                <CheckCircle2 size={24} color="#38bdf8" />
                <div>
                  <h4 style={{ color: "#ffffff", fontSize: "0.95rem", fontWeight: 800, textTransform: "uppercase" }}>
                    COD &amp; UPI Supported
                  </h4>
                  <p style={{ fontSize: "0.82rem", color: "#94a3b8", fontWeight: 600 }}>
                    Pay via Razorpay, Google Pay, PhonePe, or Cash on Delivery
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ════════ BEST SELLERS SECTION ════════ */}
      <section style={{ maxWidth: "1320px", margin: "0 auto", padding: "0 1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem" }}>
          <div>
            <div
              style={{
                display: "inline-block",
                background: "linear-gradient(180deg, #334155 0%, #1e293b 100%)",
                color: "#fff",
                border: "1.5px solid #0f172a",
                boxShadow: "0 2px 0 #0f172a",
                borderRadius: "6px",
                padding: "3px 10px",
                fontSize: "0.75rem",
                fontWeight: 800,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginBottom: "0.4rem",
              }}
            >
              TOP RATED
            </div>
            <h2 style={{ fontSize: "2rem", color: "#0f172a", fontWeight: 900, textTransform: "uppercase" }}>
              BEST SELLERS
            </h2>
          </div>
          <Link to="/wishlist" style={{ color: "#1e293b", fontWeight: 800, textTransform: "uppercase", textDecoration: "underline", fontSize: "0.9rem" }}>
            View Saved Favorites ({wishlist.length}) →
          </Link>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "2rem",
          }}
        >
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
}
