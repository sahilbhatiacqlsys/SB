// src/pages/ProductDetailPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import CuteLoader from "../components/CuteLoader";
import { Star, ShoppingBag, Heart, ShieldCheck, Truck, RotateCcw, RefreshCw, Banknote, PackageCheck, Lock, Check, Sparkles, ArrowLeft } from "lucide-react";
import { fireMiniSparkles } from "../utils/confetti";
import { flyToCart } from "../utils/flyToCart";
import { formatINR } from "../utils/currency";

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const mediaContainerRef = useRef(null);
  const { products, productsLoading, addToCart, getAvailableStock, wishlist, toggleWishlist } = useStore();

  const product = products.find((p) => String(p.id) === String(id));
  const isWishlisted = product ? wishlist.includes(product.id) : false;

  const [quantity, setQuantity] = useState(1);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [reviewMediaPreview, setReviewMediaPreview] = useState(null);
  const [activeTab, setActiveTab] = useState("features"); // 'features', 'specs', 'reviews'

  const mediaList =
    Array.isArray(product?.mediaFiles) && product.mediaFiles.length > 0
      ? product.mediaFiles
      : product?.img
        ? [{ type: "image", url: product.img, name: product.name }]
        : [];
  const activeMedia = mediaList[activeMediaIdx] || mediaList[0];
  const colorVariants = Array.isArray(product?.colorVariants) ? product.colorVariants : [];
  const colors = colorVariants.map((v) => v.color);
  const [selectedColor, setSelectedColor] = useState(colors[0] || "");
  useEffect(() => {
    setSelectedColor(colors[0] || "");
    setActiveMediaIdx(0);
    setQuantity(1);
  }, [product?.id, colors.length]);

  if (productsLoading && !product) {
    return (
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "5rem 1.5rem", textAlign: "center" }}>
        <CuteLoader text="Loading product details..." />
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ maxWidth: "1280px", margin: "0 auto", padding: "5rem 1.5rem", textAlign: "center" }}>
        <h2 style={{ color: "#fff", marginBottom: "0.75rem" }}>Product Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested product does not exist or is no longer available.
        </p>
        <Link to="/shop" className="btn-primary" style={{ display: "inline-flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
          <ArrowLeft size={16} /> Back to Shop
        </Link>
      </div>
    );
  }
  const selectedVariantObj = colorVariants.find((v) => v.color === selectedColor);
  const activePrice = selectedVariantObj && Number(selectedVariantObj.price) > 0
    ? Number(selectedVariantObj.price)
    : product?.price;
  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);

  const handleBuyNow = () => {
    addToCart(
      activePrice !== product.price ? { ...product, price: activePrice } : product,
      quantity,
      { selectedVariant: selectedColor }
    );
    navigate("/checkout");
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: "1280px", margin: "0 auto", padding: "2rem 1.5rem 5rem" }}>
      {/* Back button */}
      <Link
        to="/shop"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          color: "var(--text-secondary)",
          fontSize: "0.88rem",
          marginBottom: "2rem",
          fontWeight: 600,
          transition: "color 0.2s"
        }}
      >
        <ArrowLeft size={16} /> Back to Catalog
      </Link>

      {/* Main Product Showcase Section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start",
          marginBottom: "4rem"
        }}
      >
        {/* Left Gallery / Main Visual with Zoom effect */}
        <div style={{ position: "relative" }}>
          <div
            ref={mediaContainerRef}
            className="product-detail-img-box"
            style={{
              position: "relative",
              width: "100%",
              height: "480px",
              borderRadius: "24px",
              overflow: "hidden",
              border: "1px solid var(--border)",
              boxShadow: "0 20px 45px rgba(0, 0, 0, 0.6), var(--shadow-glow)"
            }}
          >
            {activeMedia?.type === "video" ? (
              <video
                src={activeMedia.url}
                controls
                onClick={() => setLightboxOpen(true)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  background: "#000",
                  cursor: "pointer",
                }}
              />
            ) : (
              <img
                src={activeMedia?.url || product.img}
                alt={product.name}
                onClick={() => setLightboxOpen(true)}
                title="Click to view full image"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transition: "transform 0.5s ease",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
              />
            )}

            {/* Badges */}
            <div style={{ position: "absolute", top: "18px", left: "18px", display: "flex", gap: "8px" }}>
              {product.badge && <span className="badge badge-purple">{product.badge}</span>}
              <span className="badge badge-emerald">Verified Stock</span>
            </div>

            {/* Wishlist Button */}
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              style={{
                position: "absolute",
                top: "18px",
                right: "18px",
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "rgba(10, 13, 24, 0.8)",
                backdropFilter: "blur(10px)",
                border: "1px solid rgba(255, 255, 255, 0.15)",
                display: "grid",
                placeItems: "center",
                color: isWishlisted ? "#f43f5e" : "#fff",
                cursor: "pointer",
                transition: "transform 0.2s ease"
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.15)")}
              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
            >
              <Heart size={22} fill={isWishlisted ? "#f43f5e" : "none"} />
            </button>
          </div>
          {mediaList.length > 1 && (
            <div style={{ display: "flex", gap: "10px", marginTop: "12px", overflowX: "auto", paddingBottom: "4px" }}>
              {mediaList.map((m, idx) => (
                <button
                  key={m.id || idx}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  style={{
                    width: "68px",
                    height: "68px",
                    flexShrink: 0,
                    borderRadius: "12px",
                    overflow: "hidden",
                    padding: 0,
                    cursor: "pointer",
                    border: idx === activeMediaIdx ? "2px solid #8b5cf6" : "1px solid var(--border)",
                    background: "#0d0f17",
                    opacity: idx === activeMediaIdx ? 1 : 0.7,
                  }}
                >
                  {m.type === "video" ? (
                    <video src={m.url} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <img src={m.url} alt={m.name || `thumb-${idx}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Product Buy Box */}
        <div>
          {/* Category & Rating */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "0.6rem" }}>
            <span style={{ color: "var(--accent-purple-light)", fontWeight: 700, fontSize: "0.85rem", textTransform: "uppercase" }}>
              {product.category}{product.subCategory ? ` › ${product.subCategory}` : ""}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#fbbf24", fontSize: "0.88rem" }}>
              <Star size={16} fill="#fbbf24" />
              <strong style={{ color: "#fff" }}>{product.rating}</strong>
              <span style={{ color: "var(--text-muted)" }}>({product.reviewsCount} customer reviews)</span>
            </div>
          </div>

          {/* Title */}
          <h1 style={{ fontSize: "2.3rem", color: "#fff", lineHeight: 1.2, marginBottom: "1rem", overflowWrap: "anywhere", wordBreak: "break-word" }}>
            {product.name}
          </h1>

          {/* Pricing */}
          <div style={{ display: "flex", alignItems: "baseline", gap: "12px", marginBottom: "1.5rem" }}>
            <span style={{ fontSize: "2.2rem", fontWeight: 900, color: "#fff", fontFamily: "var(--font-display)" }}>
              {formatINR(activePrice)}
            </span>
            {product.originalPrice > activePrice && (
              <span style={{ fontSize: "1.15rem", color: "var(--text-muted)", textDecoration: "line-through" }}>
                {formatINR(product.originalPrice)}
              </span>
            )}
            {product.originalPrice > activePrice && (
              <span className="badge badge-emerald">Save {formatINR(product.originalPrice - activePrice)}</span>
            )}
          </div>

          {Array.isArray(product.features) && product.features.length > 0 && (
            <div style={{ marginBottom: "1.8rem" }}>
              <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.65rem" }}>
                Key Highlights
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {product.features.map((f, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--accent-purple-light)", flexShrink: 0 }} />
                    <span style={{ color: "#e2e8f0", fontSize: "0.94rem", lineHeight: 1.45 }}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Color Finish Variant Selector (only shown when product has color variants) */}
          {colors.length > 0 && (
            <div style={{ marginBottom: "1.8rem" }}>
              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "0.6rem" }}>
                Color: <strong style={{ color: "#fff" }}>{selectedColor}</strong>
              </label>
              <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                {colors.map((color) => {
                  const isSelected = selectedColor === color;
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        if (selectedColor !== color) {
                          setSelectedColor(color);
                          setQuantity(1);
                        }
                      }}
                      style={{
                        padding: "0.5rem 1rem",
                        borderRadius: "10px",
                        background: isSelected ? "rgba(139, 92, 246, 0.25)" : "rgba(255, 255, 255, 0.04)",
                        border: isSelected ? "1px solid var(--accent-purple-light)" : "1px solid var(--border)",
                        color: isSelected ? "#fff" : "var(--text-secondary)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px"
                      }}
                    >
                      {isSelected && <Check size={14} color="#a78bfa" />}
                      {color}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Selector & Primary CTAs */}
          <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap", marginBottom: "2rem" }}>
            {/* Quantity */}
            {!(product.status === "outstock" || (product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0)) && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  padding: "4px"
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  style={{
                    width: "36px",
                    height: "36px",
                    color: "#fff",
                    fontSize: "1.2rem",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer"
                  }}
                >
                  -
                </button>
                <span style={{ width: "36px", textAlign: "center", fontWeight: 800, color: "#fff" }}>
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const maxStock = getAvailableStock(product, selectedColor);
                    setQuantity((q) => (q < maxStock ? q + 1 : q));
                  }}
                  style={{
                    width: "36px",
                    height: "36px",
                    color: "#fff",
                    fontSize: "1.2rem",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer"
                  }}
                >
                  +
                </button>
              </div>
            )}

            {(() => {
              const isOutOfStock =
                product.status === "outstock" ||
                (product.stock !== undefined && product.stock !== null && Number(product.stock) <= 0);
              return (
                <>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={isOutOfStock}
                    onClick={(e) => {
                      if (isOutOfStock) return;
                      const added = addToCart(
                        activePrice !== product.price ? { ...product, price: activePrice } : product,
                        quantity,
                        { selectedVariant: selectedColor }
                      );
                      if (added) {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const x = (rect.left + rect.width / 2) / window.innerWidth;
                        const y = (rect.top + rect.height / 2) / window.innerHeight;
                        fireMiniSparkles(x, y);
                        flyToCart(
                          mediaContainerRef.current || e.currentTarget,
                          activeMedia?.type === "video" ? product.img : (activeMedia?.url || product.img)
                        );
                      }
                    }}
                    style={{
                      flex: 1,
                      minWidth: "180px",
                      padding: "0.85rem 1.5rem",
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
                    {isOutOfStock ? "Out of Stock" : <><ShoppingBag size={18} /> Add to Cart</>}
                  </button>

                  {!isOutOfStock && (
                    <button
                      type="button"
                      className="btn-emerald"
                      onClick={handleBuyNow}
                      style={{ flex: 1, minWidth: "160px", padding: "0.85rem 1.5rem" }}
                    >
                      Buy Now with CYBER25
                    </button>
                  )}
                </>
              );
            })()}
          </div>

          {/* Dynamic Delivery & Assurance Checklist (only shown when enabled in Admin) */}
          {Array.isArray(product?.highlights) && product.highlights.length > 0 && (
            <div
              className="glass-card responsive-pair-grid"
              style={{
                padding: "1.25rem",
                gap: "1rem"
              }}
            >
              {product.highlights.map((label) => {
                let icon = <Sparkles size={18} color="#fbbf24" />;
                if (label === "Express Delivery") icon = <Truck size={18} color="#38bdf8" />;
                else if (label === "Free Delivery") icon = <PackageCheck size={18} color="#34d399" />;
                else if (label === "1 Year Warranty") icon = <ShieldCheck size={18} color="#34d399" />;
                else if (label === "7 Days Replacement" || label === "10 Days Replacement") icon = <RefreshCw size={18} color="#a78bfa" />;
                else if (label === "7 Days Return" || label === "10 Days Return") icon = <RotateCcw size={18} color="#f43f5e" />;
                else if (label === "Pay on Delivery") icon = <Banknote size={18} color="#fbbf24" />;
                else if (label === "Secure Transaction") icon = <Lock size={18} color="#34d399" />;

                return (
                  <div key={label} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                    {icon}
                    <span>{label}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Specifications, Features & Verified Reviews */}
      <div style={{ marginBottom: "4rem" }}>
        <div style={{ display: "flex", gap: "1rem", borderBottom: "1px solid var(--border)", marginBottom: "2rem" }}>
          {[
            { id: "features", label: "About this item" },
            { id: "reviews", label: `Customer Reviews (${product.reviews?.length || 0})` }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: "0.75rem 1.25rem",
                  color: isActive ? "#a78bfa" : "var(--text-secondary)",
                  fontWeight: 700,
                  fontSize: "1rem",
                  borderBottom: isActive ? "2px solid #a78bfa" : "2px solid transparent",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "features" && (
          <div className="glass-panel" style={{ borderRadius: "20px", padding: "2rem" }}>
            {product.description ? (
              <p style={{ color: "var(--text-secondary)", fontSize: "0.98rem", lineHeight: 1.7, whiteSpace: "pre-line", margin: 0 }}>
                {product.description}
              </p>
            ) : (
              <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", margin: 0 }}>
                No description available for this item.
              </p>
            )}
          </div>
        )}

        {activeTab === "reviews" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
              product.reviews.map((rev) => (
                <div key={rev.id} className="glass-panel" style={{ borderRadius: "16px", padding: "1.5rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "var(--accent-purple)", color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: "0.85rem" }}>
                        {rev.user[0]}
                      </div>
                      <div>
                        <h4 style={{ color: "#fff", fontSize: "0.95rem" }}>{rev.user}</h4>
                        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Verified Purchaser • {rev.date}</span>
                      </div>
                    </div>
                    <div style={{ display: "flex", color: "#fbbf24" }}>
                      {[...Array(rev.rating)].map((_, idx) => (
                        <Star key={idx} size={14} fill="#fbbf24" />
                      ))}
                    </div>
                  </div>
                  {rev.comment && rev.comment.trim() && (
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>"{rev.comment}"</p>
                  )}
                  {Array.isArray(rev.attachments) && rev.attachments.length > 0 && (
                    <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap", marginTop: "0.75rem" }}>
                      {rev.attachments.map((att, aIdx) =>
                        att.type === "video" ? (
                          <button
                            key={aIdx}
                            type="button"
                            onClick={() => setReviewMediaPreview({ list: rev.attachments, idx: aIdx })}
                            title="Click to play video"
                            style={{
                              position: "relative",
                              width: "120px",
                              height: "84px",
                              borderRadius: "10px",
                              overflow: "hidden",
                              border: "1px solid var(--border)",
                              padding: 0,
                              cursor: "pointer",
                              background: "#0f172a",
                            }}
                          >
                            <video
                              src={att.url}
                              muted
                              preload="metadata"
                              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                            />
                            <span
                              style={{
                                position: "absolute",
                                inset: 0,
                                display: "grid",
                                placeItems: "center",
                                background: "rgba(0,0,0,0.35)",
                                color: "#fff",
                                fontSize: "1.3rem",
                              }}
                            >
                              ▶
                            </span>
                          </button>
                        ) : (
                          <button
                            key={aIdx}
                            type="button"
                            onClick={() => setReviewMediaPreview({ list: rev.attachments, idx: aIdx })}
                            title="Click to view image"
                            style={{
                              width: "84px",
                              height: "84px",
                              borderRadius: "10px",
                              overflow: "hidden",
                              border: "1px solid var(--border)",
                              padding: 0,
                              cursor: "pointer",
                              background: "#0f172a",
                            }}
                          >
                            <img
                              src={att.url}
                              alt={att.name || "review-attachment"}
                              style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                            />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="glass-panel" style={{ borderRadius: "20px", padding: "2rem", textAlign: "center" }}>
                <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", margin: 0 }}>
                  No customer reviews yet for this product.
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Related Gear Suggestions */}
      <div>
        <h3 style={{ fontSize: "1.6rem", color: "#fff", marginBottom: "1.5rem" }}>You May Also Like</h3>
        {relatedProducts.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))", gap: "1.75rem" }}>
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="glass-panel" style={{ borderRadius: "16px", padding: "1.75rem", textAlign: "center" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", margin: 0 }}>
              No related products available right now.
            </p>
          </div>
        )}
      </div>

      {lightboxOpen && activeMedia && createPortal(
        <div
          onClick={() => setLightboxOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.7)",
            backdropFilter: "blur(6px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
          }}
        >
          {mediaList.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveMediaIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
              }}
              style={{
                position: "absolute",
                left: "20px",
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(0, 0, 0, 0.65)",
                color: "#fff",
                fontSize: "1.5rem",
                cursor: "pointer",
                zIndex: 3,
                display: "grid",
                placeItems: "center",
              }}
              title="Previous"
            >
              ‹
            </button>
          )}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              maxWidth: "85vw",
              maxHeight: "88vh",
              borderRadius: "12px",
              overflow: "hidden",
              background: "#0d0f17",
              border: "1px solid var(--border)",
            }}
          >
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border: "none",
                background: "rgba(0, 0, 0, 0.75)",
                color: "#fff",
                fontSize: "1.1rem",
                cursor: "pointer",
                zIndex: 2,
              }}
            >
              ×
            </button>
            {activeMedia.type === "video" ? (
              <video
                src={activeMedia.url}
                controls
                autoPlay
                style={{ maxWidth: "85vw", maxHeight: "85vh", display: "block" }}
              />
            ) : (
              <img
                src={activeMedia.url}
                alt={activeMedia.name || product.name}
                style={{ maxWidth: "85vw", maxHeight: "85vh", objectFit: "contain", display: "block" }}
              />
            )}
          </div>
          {mediaList.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveMediaIdx((prev) => (prev + 1) % mediaList.length);
              }}
              style={{
                position: "absolute",
                right: "20px",
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(0, 0, 0, 0.65)",
                color: "#fff",
                fontSize: "1.5rem",
                cursor: "pointer",
                zIndex: 3,
                display: "grid",
                placeItems: "center",
              }}
              title="Next"
            >
              ›
            </button>
          )}
        </div>,
        document.body
      )}

      {reviewMediaPreview && reviewMediaPreview.list?.[reviewMediaPreview.idx] && createPortal(
        (() => {
          const current = reviewMediaPreview.list[reviewMediaPreview.idx];
          const total = reviewMediaPreview.list.length;
          return (
            <div
              onClick={() => setReviewMediaPreview(null)}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0, 0, 0, 0.8)",
                backdropFilter: "blur(6px)",
                zIndex: 10000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "1.5rem",
              }}
            >
              {total > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReviewMediaPreview((prev) => ({
                      ...prev,
                      idx: (prev.idx - 1 + total) % total,
                    }));
                  }}
                  title="Previous"
                  style={{
                    position: "absolute",
                    left: "20px",
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "rgba(0, 0, 0, 0.65)",
                    color: "#fff",
                    fontSize: "1.5rem",
                    cursor: "pointer",
                    zIndex: 3,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  ‹
                </button>
              )}
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  position: "relative",
                  maxWidth: "90vw",
                  maxHeight: "90vh",
                  borderRadius: "14px",
                  overflow: "hidden",
                  background: "#0f172a",
                  border: "1px solid rgba(255,255,255,0.15)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setReviewMediaPreview(null)}
                  title="Close"
                  style={{
                    position: "absolute",
                    top: "10px",
                    right: "10px",
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    border: "1px solid rgba(255,255,255,0.25)",
                    background: "rgba(0,0,0,0.65)",
                    color: "#fff",
                    fontSize: "1rem",
                    cursor: "pointer",
                    zIndex: 5,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  ✕
                </button>
                {current.type === "video" ? (
                  <video
                    key={current.url}
                    src={current.url}
                    controls
                    autoPlay
                    style={{ maxWidth: "85vw", maxHeight: "85vh", display: "block" }}
                  />
                ) : (
                  <img
                    src={current.url}
                    alt={current.name || "review-media"}
                    style={{ maxWidth: "85vw", maxHeight: "85vh", objectFit: "contain", display: "block" }}
                  />
                )}
              </div>
              {total > 1 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setReviewMediaPreview((prev) => ({
                      ...prev,
                      idx: (prev.idx + 1) % total,
                    }));
                  }}
                  title="Next"
                  style={{
                    position: "absolute",
                    right: "20px",
                    width: "44px",
                    height: "44px",
                    borderRadius: "50%",
                    border: "1px solid rgba(255,255,255,0.2)",
                    background: "rgba(0, 0, 0, 0.65)",
                    color: "#fff",
                    fontSize: "1.5rem",
                    cursor: "pointer",
                    zIndex: 3,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  ›
                </button>
              )}
            </div>
          );
        })(),
        document.body
      )}
    </div>
  );
}
