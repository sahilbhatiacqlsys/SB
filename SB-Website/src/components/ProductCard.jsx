// src/components/ProductCard.jsx
import React from "react";
import { wrapTooltip } from "../utils/wrapTooltip";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Heart, ShoppingBag, Star, Zap } from "lucide-react";
import { fireMiniSparkles } from "../utils/confetti";
import { formatINR } from "../utils/currency";

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, addToCart } = useStore();
  const isWishlisted = wishlist.includes(product.id);

  const discountPercent = product.originalPrice
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;

  return (
    <div
      className="glass-card animate-fade-in"
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
        transformStyle: "preserve-3d",
        transition: "transform 0.4s cubic-bezier(0.2, 0.8, 0.2, 1), box-shadow 0.4s ease, border-color 0.4s ease"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "perspective(1000px) translateY(-10px) rotateX(3deg) scale(1.02)";
        e.currentTarget.style.boxShadow = "0 30px 60px rgba(0, 0, 0, 0.7), 0 0 35px rgba(139, 92, 246, 0.4)";
        e.currentTarget.style.borderColor = "rgba(139, 92, 246, 0.6)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "perspective(1000px) translateY(0) rotateX(0deg) scale(1)";
        e.currentTarget.style.boxShadow = "var(--shadow-md)";
        e.currentTarget.style.borderColor = "var(--border)";
      }}
    >
      {/* Product Image Area with Badges & Wishlist Trigger */}
      <div
        style={{
          position: "relative",
          width: "100%",
          paddingTop: "90%",
          background: "linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(0, 0, 0, 0.4) 100%)",
          overflow: "hidden"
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
              transition: "transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)"
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.08)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          />
        </Link>

        {/* Floating Badges */}
        <div
          style={{
            position: "absolute",
            top: "12px",
            left: "12px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "6px",
            zIndex: 2,
            maxWidth: "calc(100% - 70px)"
          }}
        >
          {product.badge && (
            <span
              className="badge badge-purple"
              style={{
                width: "fit-content",
                backdropFilter: "blur(8px)",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
                whiteSpace: "nowrap"
              }}
            >
              {product.badge}
            </span>
          )}
          {discountPercent > 0 && (
            <span
              className="badge badge-emerald"
              style={{
                width: "fit-content",
                backdropFilter: "blur(8px)",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
                whiteSpace: "nowrap"
              }}
            >
              -{discountPercent}% OFF
            </span>
          )}
        </div>

        {/* Wishlist Button */}
        <button
          type="button"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = (rect.left + rect.width / 2) / window.innerWidth;
            const y = (rect.top + rect.height / 2) / window.innerHeight;
            if (!isWishlisted) {
              fireMiniSparkles(x, y);
            }
            toggleWishlist(product.id);
          }}
          style={{
            position: "absolute",
            top: "12px",
            right: "12px",
            width: "36px",
            height: "36px",
            borderRadius: "50%",
            background: "rgba(10, 13, 24, 0.75)",
            backdropFilter: "blur(8px)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            display: "grid",
            placeItems: "center",
            color: isWishlisted ? "#f43f5e" : "#fff",
            zIndex: 3,
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.15)")}
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
          title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
        >
          <Heart size={18} fill={isWishlisted ? "#f43f5e" : "none"} />
        </button>
      </div>

      {/* Card Info Details */}
      <div
        style={{
          padding: "1.25rem",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between"
        }}
      >
        <div>
          {/* Category & Rating */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "8px",
              marginBottom: "0.45rem",
              fontSize: "0.78rem"
            }}
          >
            <span
              title={`${product.category}${product.subCategory ? ` › ${product.subCategory}` : ""}`}
              style={{
                color: "var(--accent-purple-light)",
                fontWeight: 600,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {product.category}{product.subCategory ? ` › ${product.subCategory}` : ""}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#fbbf24", flexShrink: 0 }}>
              <Star size={13} fill="#fbbf24" />
              <span style={{ fontWeight: 700, color: "#fff" }}>{product.rating}</span>
              <span style={{ color: "var(--text-muted)" }}>({product.reviewsCount})</span>
            </div>
          </div>

          {/* Product Title */}
          <Link
            to={`/product/${product.id}`}
            title={wrapTooltip(product.name)}
            style={{
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minHeight: "2.7em",
              fontSize: "1.02rem",
              fontWeight: 700,
              color: "#fff",
              marginBottom: "0.5rem",
              lineHeight: 1.35,
              transition: "color 0.2s ease"
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--accent-purple-light)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "#fff")}
          >
            {product.name}
          </Link>
        </div>

        {/* Pricing & Add to Cart button */}
        <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: "8px", marginBottom: "0.85rem" }}>
            <span
              style={{
                fontSize: "1.35rem",
                fontWeight: 900,
                color: "#fff",
                fontFamily: "var(--font-display)"
              }}
            >
              {formatINR(product.price)}
            </span>
            {product.originalPrice && (
              <span
                style={{
                  fontSize: "0.85rem",
                  color: "var(--text-muted)",
                  textDecoration: "line-through"
                }}
              >
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          {(() => {
            const isOutOfStock =
              product.status === "outstock" ||
              (product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0);
            return (
              <button
                type="button"
                className="btn-primary"
                disabled={isOutOfStock}
                onClick={(e) => {
                  if (isOutOfStock) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = (rect.left + rect.width / 2) / window.innerWidth;
                  const y = (rect.top + rect.height / 2) / window.innerHeight;
                  fireMiniSparkles(x, y);
                  addToCart(product, 1);
                }}
                style={{
                  width: "100%",
                  padding: "0.65rem 1rem",
                  fontSize: "0.88rem",
                  borderRadius: "10px",
                  ...(isOutOfStock
                    ? {
                        background: "rgba(239, 68, 68, 0.15)",
                        border: "1px solid rgba(239, 68, 68, 0.4)",
                        color: "#f87171",
                        cursor: "not-allowed",
                        boxShadow: "none",
                      }
                    : {}),
                }}
              >
                {isOutOfStock ? "Out of Stock" : <><ShoppingBag size={16} /> Add to Cart</>}
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
