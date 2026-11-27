// src/pages/ProductDetailPage.jsx
import React, { useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import { Star, ShoppingBag, Heart, ShieldCheck, Truck, RotateCcw, Check, Sparkles, ArrowLeft } from "lucide-react";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, addToCart, wishlist, toggleWishlist } = useStore();

  const product = products.find((p) => String(p.id) === String(id)) || products[0];
  const isWishlisted = wishlist.includes(product.id);

  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("features"); // 'features', 'reviews'
  const [selectedColor, setSelectedColor] = useState("Midnight Titanium");

  const colors = ["Midnight Titanium", "Cyber Silver", "Deep Violet"];
  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);

  const handleBuyNow = () => {
    addToCart(product, quantity, { selectedVariant: selectedColor });
    navigate("/checkout");
  };

  return (
    <div style={{ maxWidth: "1320px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Back button */}
      <Link
        to="/shop"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          color: "#000",
          fontSize: "0.9rem",
          fontWeight: 900,
          textTransform: "uppercase",
          marginBottom: "2rem",
          background: "#ffffff",
          border: "2px solid #000",
          boxShadow: "3px 3px 0px #000",
          padding: "6px 14px",
        }}
      >
        <ArrowLeft size={16} /> Back to Catalog
      </Link>

      {/* Main Product Showcase Section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "3.5rem",
          alignItems: "flex-start",
          marginBottom: "4.5rem",
        }}
      >
        {/* Left Gallery / Main Visual */}
        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "relative",
              width: "100%",
              height: "480px",
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              overflow: "hidden",
            }}
          >
            <img
              src={product.img}
              alt={product.name}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />

            {/* Badges on image */}
            <div style={{ position: "absolute", top: "14px", left: "14px", display: "flex", gap: "8px", zIndex: 3 }}>
              {product.badge && (
                <span
                  style={{
                    background: "var(--brutal-purple)",
                    color: "#fff",
                    border: "2px solid #000",
                    boxShadow: "2px 2px 0px #000",
                    padding: "3px 8px",
                    fontSize: "0.75rem",
                    fontWeight: 900,
                    textTransform: "uppercase",
                  }}
                >
                  {product.badge}
                </span>
              )}
              <span
                style={{
                  background: "var(--brutal-green)",
                  color: "#000",
                  border: "2px solid #000",
                  boxShadow: "2px 2px 0px #000",
                  padding: "3px 8px",
                  fontSize: "0.75rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                }}
              >
                VERIFIED STOCK
              </span>
            </div>

            {/* Wishlist button */}
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              style={{
                position: "absolute",
                top: "14px",
                right: "14px",
                width: "42px",
                height: "42px",
                background: isWishlisted ? "var(--brutal-pink)" : "#ffffff",
                border: "2px solid #000",
                boxShadow: "3px 3px 0px #000",
                display: "grid",
                placeItems: "center",
                cursor: "pointer",
                zIndex: 4,
              }}
              title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            >
              <Heart size={20} color="#000" fill={isWishlisted ? "#000" : "none"} />
            </button>
          </div>
        </div>

        {/* Right Info Column */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.6rem" }}>
            <span
              style={{
                background: "var(--brutal-yellow)",
                color: "#000",
                padding: "2px 8px",
                border: "1.5px solid #000",
                fontWeight: 900,
                fontSize: "0.8rem",
                textTransform: "uppercase",
              }}
            >
              {product.category}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "0.88rem" }}>
              <Star size={16} fill="#000" color="#000" />
              <strong style={{ color: "#000", fontWeight: 900 }}>{product.rating}</strong>
              <span style={{ color: "#525252", fontWeight: 700 }}>({product.reviewsCount} customer reviews)</span>
            </div>
          </div>

          {/* Title */}
          <h1 style={{ fontSize: "2.4rem", color: "#000", lineHeight: 1.1, marginBottom: "1rem", fontWeight: 900, textTransform: "uppercase" }}>
            {product.name}
          </h1>

          {/* Pricing */}
          <div style={{ display: "flex", alignItems: "baseline", gap: "12px", marginBottom: "1.5rem" }}>
            <span style={{ fontSize: "2.4rem", fontWeight: 900, color: "#000" }}>
              ₹{product.price.toLocaleString("en-IN")}
            </span>
            {product.originalPrice && (
              <span style={{ fontSize: "1.15rem", color: "#737373", textDecoration: "line-through", fontWeight: 800 }}>
                ₹{product.originalPrice.toLocaleString("en-IN")}
              </span>
            )}
            <span
              style={{
                background: "var(--brutal-green)",
                color: "#000",
                border: "2px solid #000",
                boxShadow: "2px 2px 0px #000",
                padding: "2px 8px",
                fontWeight: 900,
                fontSize: "0.8rem",
                textTransform: "uppercase",
              }}
            >
              SAVE ₹{(product.originalPrice - product.price).toLocaleString("en-IN")}
            </span>
          </div>

          <p style={{ color: "#262626", fontSize: "1rem", lineHeight: 1.6, marginBottom: "2rem", fontWeight: 600 }}>
            {product.description}
          </p>

          {/* Neo-Brutalist Color Finish Variant Selector */}
          <div style={{ marginBottom: "2rem" }}>
            <label style={{ display: "block", fontSize: "0.9rem", fontWeight: 900, color: "#000", textTransform: "uppercase", marginBottom: "0.6rem" }}>
              COLOR FINISH: <span style={{ background: "var(--brutal-yellow)", padding: "1px 6px", border: "1px solid #000" }}>{selectedColor}</span>
            </label>
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {colors.map((color) => {
                const isSelected = selectedColor === color;
                return (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSelectedColor(color)}
                    style={{
                      padding: "0.6rem 1.1rem",
                      background: isSelected ? "var(--brutal-yellow)" : "#ffffff",
                      border: "2px solid #000000",
                      boxShadow: isSelected ? "2px 2px 0px #000000" : "4px 4px 0px #000000",
                      transform: isSelected ? "translate(2px, 2px)" : "none",
                      color: "#000000",
                      fontSize: "0.85rem",
                      fontWeight: 900,
                      textTransform: "uppercase",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "all 0.1s ease",
                    }}
                  >
                    {isSelected && <Check size={16} color="#000" strokeWidth={3} />}
                    {color}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity Selector & Primary CTAs */}
          <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", marginBottom: "2rem" }}>
            {/* Quantity */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "#ffffff",
                border: "3px solid #000000",
                boxShadow: "4px 4px 0px #000000",
              }}
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                style={{
                  width: "40px",
                  height: "44px",
                  color: "#000",
                  fontSize: "1.4rem",
                  fontWeight: 900,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  borderRight: "2px solid #000",
                }}
              >
                -
              </button>
              <span style={{ width: "42px", textAlign: "center", fontWeight: 900, color: "#000", fontSize: "1.1rem" }}>
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                style={{
                  width: "40px",
                  height: "44px",
                  color: "#000",
                  fontSize: "1.4rem",
                  fontWeight: 900,
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                  borderLeft: "2px solid #000",
                }}
              >
                +
              </button>
            </div>

            <button
              type="button"
              className="btn-primary"
              onClick={() => addToCart(product, quantity, { selectedVariant: selectedColor })}
              style={{ flex: 1, minWidth: "180px", padding: "0.85rem 1.5rem" }}
            >
              <ShoppingBag size={18} color="#000" /> ADD TO CART
            </button>

            <button
              type="button"
              className="btn-emerald"
              onClick={handleBuyNow}
              style={{ flex: 1, minWidth: "160px", padding: "0.85rem 1.5rem" }}
            >
              BUY NOW WITH CYBER25
            </button>
          </div>

          {/* Delivery & Assurance Checklist */}
          <div
            style={{
              padding: "1.25rem",
              background: "#ffffff",
              border: "3px solid #000000",
              boxShadow: "5px 5px 0px #000000",
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>
              <Truck size={18} color="#000" />
              <span>Express Delivery in 2-3 Days</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>
              <ShieldCheck size={18} color="#000" />
              <span>1 Year Official Warranty</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>
              <RotateCcw size={18} color="#000" />
              <span>7 Days Hassle-free Returns</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>
              <Sparkles size={18} color="#000" />
              <span>COD / UPI / Card Options</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs: Specifications, Features & Verified Reviews */}
      <div style={{ marginBottom: "4rem" }}>
        <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.5rem" }}>
          {[
            { id: "features", label: "Key Highlights & Engineering" },
            { id: "reviews", label: `Customer Reviews (${product.reviews?.length || 0})` }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: "0.75rem 1.4rem",
                  color: "#000",
                  fontWeight: 900,
                  fontSize: "0.95rem",
                  textTransform: "uppercase",
                  background: isActive ? "var(--brutal-yellow)" : "#ffffff",
                  border: "2px solid #000000",
                  boxShadow: isActive ? "2px 2px 0px #000000" : "4px 4px 0px #000000",
                  transform: isActive ? "translate(2px, 2px)" : "none",
                  cursor: "pointer",
                  transition: "all 0.12s ease",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "features" && (
          <div style={{ background: "#ffffff", border: "3px solid #000000", boxShadow: "6px 6px 0px #000000", padding: "2rem" }}>
            <h3 style={{ color: "#000", marginBottom: "1.2rem", fontSize: "1.2rem", fontWeight: 900, textTransform: "uppercase" }}>
              Technical Specifications:
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.25rem" }}>
              {product.features?.map((f, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "10px", height: "10px", background: "var(--brutal-yellow)", border: "1.5px solid #000" }} />
                  <span style={{ color: "#000", fontSize: "0.95rem", fontWeight: 700 }}>{f}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {product.reviews?.map((rev) => (
              <div key={rev.id} style={{ background: "#ffffff", border: "3px solid #000000", boxShadow: "4px 4px 0px #000000", padding: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "36px", height: "36px", background: "var(--brutal-cyan)", border: "2px solid #000", color: "#000", display: "grid", placeItems: "center", fontWeight: 900, fontSize: "0.95rem" }}>
                      {rev.user[0]}
                    </div>
                    <div>
                      <h4 style={{ color: "#000", fontSize: "1rem", fontWeight: 900 }}>{rev.user}</h4>
                      <span style={{ fontSize: "0.75rem", color: "#525252", fontWeight: 700 }}>Verified Purchaser • {rev.date}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", color: "#000" }}>
                    {[...Array(rev.rating)].map((_, idx) => (
                      <Star key={idx} size={16} fill="#000" />
                    ))}
                  </div>
                </div>
                <p style={{ color: "#262626", fontSize: "0.92rem", fontWeight: 600 }}>"{rev.comment}"</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Related Gear Suggestions */}
      <div>
        <h3 style={{ fontSize: "1.6rem", color: "#000", marginBottom: "1.5rem", fontWeight: 900, textTransform: "uppercase" }}>
          You May Also Like
        </h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "2rem" }}>
          {relatedProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
