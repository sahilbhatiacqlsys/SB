// src/components/ProductCard.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Heart, ShoppingBag, Star } from "lucide-react";

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const isWishlisted = wishlist.includes(product.id);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div
      className="card-hover-lift"
      style={{
        display: "flex",
        flexDirection: "column",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Product Image Area */}
      <div
        style={{
          position: "relative",
          width: "100%",
          paddingTop: "90%",
          background: "linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%)",
          borderBottom: "2px solid rgba(15, 23, 42, 0.75)",
          overflow: "hidden",
        }}
      >
        <Link to={`/product/${product.id}`} style={{ display: "block" }}>
          <img
            src={product.img}
            alt={product.name}
            loading="lazy"
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transition: "transform 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "scale(1.06)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "scale(1)";
            }}
          />
        </Link>

        {/* 3D Elevated Badges */}
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
            zIndex: 3,
          }}
        >
          {product.badge && (
            <span
              style={{
                background: "linear-gradient(145deg, #fef08a, #fde047)",
                color: "#0f172a",
                border: "1.5px solid #0f172a",
                boxShadow: "0 3px 0 #0f172a, 0 4px 8px rgba(0,0,0,0.1)",
                borderRadius: "6px",
                fontSize: "0.72rem",
                fontWeight: 900,
                textTransform: "uppercase",
                padding: "3px 8px",
              }}
            >
              {product.badge}
            </span>
          )}
          {discountPercent > 0 && (
            <span
              style={{
                background: "linear-gradient(145deg, #34d399, #10b981)",
                color: "#ffffff",
                textShadow: "0 1px 2px rgba(0,0,0,0.25)",
                border: "1.5px solid #0f172a",
                boxShadow: "0 3px 0 #0f172a, 0 4px 8px rgba(0,0,0,0.1)",
                borderRadius: "6px",
                fontSize: "0.72rem",
                fontWeight: 900,
                textTransform: "uppercase",
                padding: "3px 8px",
              }}
            >
              SAVE {discountPercent}%
            </span>
          )}
        </div>

        {/* Wishlist Button with 3D tactile feel */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            width: "38px",
            height: "38px",
            background: isWishlisted 
              ? "linear-gradient(145deg, #f43f5e, #e11d48)" 
              : "linear-gradient(145deg, #ffffff, #f1f5f9)",
            border: "1.5px solid #0f172a",
            boxShadow: "0 3px 0 #0f172a, 0 4px 8px rgba(0,0,0,0.1)",
            borderRadius: "8px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            zIndex: 4,
            transition: "all 0.15s cubic-bezier(0.2, 0, 0, 1)",
          }}
          onMouseDown={(e) => {
            e.currentTarget.style.transform = "translateY(2px)";
            e.currentTarget.style.boxShadow = "0 1px 0 #0f172a";
          }}
          onMouseUp={(e) => {
            e.currentTarget.style.transform = "translateY(0px)";
            e.currentTarget.style.boxShadow = "0 3px 0 #0f172a, 0 4px 8px rgba(0,0,0,0.1)";
          }}
          title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        >
          <Heart size={18} color={isWishlisted ? "#ffffff" : "#0f172a"} fill={isWishlisted ? "#ffffff" : "none"} />
        </button>
      </div>

      {/* Card Body */}
      <div
        style={{
          padding: "1.2rem",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          gap: "0.5rem",
        }}
      >
        {/* Category & Rating */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "0.78rem",
            fontWeight: 800,
            textTransform: "uppercase",
          }}
        >
          <span style={{ color: "#000", background: "#fef08a", padding: "1px 6px", border: "1px solid #000" }}>
            {product.category}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
            <Star size={14} fill="#000" color="#000" />
            <span style={{ fontWeight: 900 }}>{product.rating}</span>
            <span style={{ color: "#666" }}>({product.reviewsCount})</span>
          </div>
        </div>

        {/* Product Title */}
        <Link to={`/product/${product.id}`}>
          <h3
            style={{
              fontSize: "1.05rem",
              fontWeight: 900,
              color: "#000",
              lineHeight: 1.3,
              marginTop: "4px",
            }}
          >
            {product.name}
          </h3>
        </Link>

        {/* Price & Cart CTA */}
        <div
          style={{
            marginTop: "auto",
            paddingTop: "0.85rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px dashed #000",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
              <span
                style={{
                  fontSize: "1.3rem",
                  fontWeight: 900,
                  color: "#000",
                }}
              >
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              {product.originalPrice && (
                <span
                  style={{
                    fontSize: "0.82rem",
                    color: "#737373",
                    textDecoration: "line-through",
                    fontWeight: 700,
                  }}
                >
                  ₹{product.originalPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => addToCart(product)}
            className="btn-primary"
            style={{
              padding: "0.45rem 0.85rem",
              fontSize: "0.82rem",
              boxShadow: "3px 3px 0px #000",
            }}
          >
            <ShoppingBag size={14} color="#000" />
            <span>BUY</span>
          </button>
        </div>
      </div>
    </div>
  );
}
