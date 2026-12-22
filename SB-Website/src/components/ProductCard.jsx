// src/components/ProductCard.jsx
import React, { useRef, useState, useEffect, useMemo } from "react";
import { wrapTooltip } from "../utils/wrapTooltip";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Heart, ShoppingBag, Star, Plus, Minus, ArrowRight } from "lucide-react";
import { fireMiniSparkles } from "../utils/confetti";
import { flyToCart } from "../utils/flyToCart";
import { formatINR } from "../utils/currency";

export default function ProductCard({ product }) {
  const { cart, wishlist, toggleWishlist, addToCart, updateQuantity, getAvailableStock } = useStore();
  const imgRef = useRef(null);
  const touchStartX = useRef(null);
  const isWishlisted = wishlist.includes(product.id);
  const [isHovered, setIsHovered] = useState(false);
  const [mediaIdx, setMediaIdx] = useState(0);

  const mediaList = useMemo(() => {
    const list = [];
    const pushUnique = (url, type) => {
      if (!url || list.some((m) => m.url === url)) return;
      const isVideo =
        type === "video" ||
        String(url).startsWith("data:video/") ||
        /\.(mp4|webm|ogg)(\?|$)/i.test(String(url));
      list.push({ url, isVideo });
    };
    if (Array.isArray(product?.mediaFiles)) {
      product.mediaFiles.forEach((m) => {
        if (typeof m === "string") pushUnique(m);
        else if (m && (m.url || m.src)) pushUnique(m.url || m.src, m.type || m.mediaType);
      });
    }
    pushUnique(product?.img);
    return list;
  }, [product?.mediaFiles, product?.img]);

  useEffect(() => {
    if (!isHovered || mediaList.length <= 1) return;
    const timer = setInterval(() => {
      setMediaIdx((prev) => (prev + 1) % mediaList.length);
    }, 1600);
    return () => clearInterval(timer);
  }, [isHovered, mediaList.length]);

  const currentMedia = mediaList[mediaIdx % Math.max(mediaList.length, 1)] || { url: product.img, isVideo: false };

  const defaultVariantObj =
    Array.isArray(product?.colorVariants) && product.colorVariants.length > 0
      ? product.colorVariants.find((v) => v?.stock === undefined || v?.stock === null || v?.stock === "" || Number(v.stock) > 0) || product.colorVariants[0]
      : null;
  const defaultVariant = defaultVariantObj?.color || "";
  const cartItem = cart.find(
    (item) =>
      String(item?.product?.id) === String(product.id) &&
      (item.selectedVariant || "") === defaultVariant
  );
  const cartQty = cartItem ? Number(cartItem.quantity) || 0 : 0;

  const discountPercent = product.originalPrice && product.originalPrice > product.price
    ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
    : 0;
  const ratingValue = Number(product.rating || 0);
  const reviewsCount = Number(product.reviewsCount || 0);

  return (
    <div
      className="glass-card animate-fade-in"
      style={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        position: "relative",
        height: "100%",
        borderRadius: "16px",
        transition: "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease, border-color 0.28s ease"
      }}
      onMouseEnter={(e) => {
        setIsHovered(true);
        e.currentTarget.style.transform = "translateY(-4px)";
        e.currentTarget.style.boxShadow = "0 18px 38px rgba(0, 0, 0, 0.52), 0 0 24px rgba(41, 151, 255, 0.12)";
        e.currentTarget.style.borderColor = "rgba(41, 151, 255, 0.38)";
      }}
      onMouseLeave={(e) => {
        setIsHovered(false);
        setMediaIdx(0);
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "var(--shadow-sm)";
        e.currentTarget.style.borderColor = "var(--border)";
      }}
    >
      {/* Product Image Area with Badges & Wishlist Trigger */}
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
          width: "100%",
          paddingTop: "75%",
          background: "linear-gradient(180deg, rgba(255, 255, 255, 0.02) 0%, rgba(0, 0, 0, 0.4) 100%)",
          overflow: "hidden"
        }}
      >
        <Link to={`/product/${product.id}`} style={{ display: "block" }}>
          {currentMedia.isVideo ? (
            <video
              key={currentMedia.url}
              src={currentMedia.url}
              autoPlay
              muted
              loop
              playsInline
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          ) : (
            <img
              ref={imgRef}
              src={currentMedia.url}
              alt={product.name}
              loading="lazy"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                transition: "transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1)"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.08)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            />
          )}
        </Link>

        {mediaList.length > 1 && (
          <div
            style={{
              position: "absolute",
              bottom: "10px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              gap: "5px",
              padding: "4px 8px",
              borderRadius: "999px",
              background: "rgba(10, 13, 24, 0.65)",
              backdropFilter: "blur(6px)",
              zIndex: 3,
            }}
          >
            {mediaList.map((m, mi) => (
              <button
                key={mi}
                type="button"
                aria-label={`View media ${mi + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMediaIdx(mi);
                }}
                style={{
                  width: mi === mediaIdx ? "16px" : "6px",
                  height: "6px",
                  borderRadius: "999px",
                  border: "none",
                  cursor: "pointer",
                  padding: 0,
                  background: mi === mediaIdx ? "#a78bfa" : "rgba(255, 255, 255, 0.5)",
                  transition: "all 0.2s ease",
                }}
              />
            ))}
          </div>
        )}

        {/* Floating Badges (High-contrast on any background) */}
        <div
          style={{
            position: "absolute",
            top: "10px",
            left: "10px",
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: "5px",
            zIndex: 2,
            maxWidth: "calc(100% - 62px)"
          }}
        >
          {product.badge && (
            <span
              className="badge"
              style={{
                width: "fit-content",
                background: "rgba(10, 14, 24, 0.84)",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                color: "#f8fafc",
                backdropFilter: "blur(8px)",
                WebkitBackdropFilter: "blur(8px)",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.35)",
                whiteSpace: "nowrap"
              }}
            >
              {product.badge}
            </span>
          )}
          {discountPercent > 0 && (
            <span
              className="badge"
              style={{
                width: "fit-content",
                background: "#059669",
                border: "1px solid rgba(255, 255, 255, 0.16)",
                color: "#ffffff",
                boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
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
            top: "10px",
            right: "10px",
            width: "34px",
            height: "34px",
            borderRadius: "50%",
            background: "rgba(10, 14, 24, 0.82)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
            border: "1px solid rgba(255, 255, 255, 0.18)",
            display: "grid",
            placeItems: "center",
            color: isWishlisted ? "#f43f5e" : "#f8fafc",
            zIndex: 3,
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
            transition: "transform 0.2s ease"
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
            {ratingValue > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#fbbf24", flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
                <Star size={13} fill="#fbbf24" />
                <span style={{ fontWeight: 700, color: "#fff" }}>{ratingValue}</span>
                {reviewsCount > 0 && (
                  <span style={{ color: "var(--text-muted)" }}>({reviewsCount})</span>
                )}
              </div>
            )}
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
                fontSize: "1.32rem",
                fontWeight: 800,
                color: "#fff",
                fontVariantNumeric: "tabular-nums",
                fontFamily: "var(--font-display)"
              }}
            >
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span
                style={{
                  fontSize: "0.84rem",
                  color: "var(--text-muted)",
                  textDecoration: "line-through",
                  fontVariantNumeric: "tabular-nums"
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

            if (isOutOfStock) {
              return (
                <button
                  type="button"
                  className="btn-primary"
                  disabled
                  style={{
                    width: "100%",
                    padding: "0.65rem 1rem",
                    fontSize: "0.88rem",
                    borderRadius: "10px",
                    background: "rgba(239, 68, 68, 0.15)",
                    border: "1px solid rgba(239, 68, 68, 0.4)",
                    color: "#f87171",
                    cursor: "not-allowed",
                    boxShadow: "none",
                  }}
                >
                  Out of Stock
                </button>
              );
            }

            if (cartQty > 0) {
              const maxStock = getAvailableStock(product, defaultVariant);
              return (
                <div style={{ display: "flex", gap: "8px", alignItems: "stretch", width: "100%" }}>
                  {/* Inline Quantity Stepper */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "rgba(255, 255, 255, 0.06)",
                      border: "1px solid rgba(139, 92, 246, 0.45)",
                      borderRadius: "10px",
                      padding: "2px",
                      minWidth: "98px",
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => updateQuantity(product.id, -1, defaultVariant)}
                      aria-label="Decrease quantity"
                      style={{
                        width: "30px",
                        height: "34px",
                        borderRadius: "8px",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                        background: "transparent",
                        border: "none",
                      }}
                    >
                      <Minus size={14} />
                    </button>
                    <span
                      style={{
                        minWidth: "24px",
                        textAlign: "center",
                        fontWeight: 800,
                        fontSize: "0.9rem",
                        color: "#fff",
                      }}
                    >
                      {cartQty}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        const prevQty = cartQty;
                        updateQuantity(product.id, 1, defaultVariant);
                        if (prevQty < maxStock) {
                          flyToCart(imgRef.current || e.currentTarget, product.img);
                        }
                      }}
                      aria-label="Increase quantity"
                      style={{
                        width: "30px",
                        height: "34px",
                        borderRadius: "8px",
                        color: "#fff",
                        display: "grid",
                        placeItems: "center",
                        cursor: cartQty >= maxStock ? "not-allowed" : "pointer",
                        opacity: cartQty >= maxStock ? 0.45 : 1,
                        background: "transparent",
                        border: "none",
                      }}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  {/* Direct View Cart Button */}
                  <Link
                    to="/cart"
                    className="btn-primary"
                    style={{
                      flex: 1,
                      padding: "0.62rem 0.65rem",
                      fontSize: "0.84rem",
                      borderRadius: "10px",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "5px",
                      whiteSpace: "nowrap",
                      background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                      boxShadow: "0 4px 14px rgba(16, 185, 129, 0.35)",
                    }}
                  >
                    View Cart <ArrowRight size={14} />
                  </Link>
                </div>
              );
            }

            return (
              <button
                type="button"
                className="btn-primary"
                onClick={(e) => {
                  const added = addToCart(product, 1);
                  if (added) {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const x = (rect.left + rect.width / 2) / window.innerWidth;
                    const y = (rect.top + rect.height / 2) / window.innerHeight;
                    fireMiniSparkles(x, y);
                    flyToCart(imgRef.current || e.currentTarget, product.img);
                  }
                }}
                style={{
                  width: "100%",
                  padding: "0.65rem 1rem",
                  fontSize: "0.88rem",
                  borderRadius: "10px",
                }}
              >
                <ShoppingBag size={16} /> Add to Cart
              </button>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
