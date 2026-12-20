// src/pages/CartPage.jsx
import React, { useState, useEffect } from "react";
import { wrapTooltip } from "../utils/wrapTooltip";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Trash2, Plus, Minus, ArrowRight, ShieldCheck, Tag, ShoppingBag, Sparkles } from "lucide-react";
import { firePartyPopper } from "../utils/confetti";
import CuteLoader from "../components/CuteLoader";
import { formatINR } from "../utils/currency";

export default function CartPage() {
  const {
    cart,
    products,
    productsLoading,
    removeFromCart,
    updateQuantity,
    cartSubtotal,
    discountAmount,
    shippingCost,
    cartTotal,
    appliedCoupon,
    couponsList,
    refreshStoreCatalog,
    applyCouponCode,
    removeCoupon
  } = useStore();

  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  useEffect(() => {
    if (refreshStoreCatalog) refreshStoreCatalog();
  }, []);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError("");
    if (!couponInput.trim()) return;

    setIsApplyingCoupon(true);
    try {
      const res = await applyCouponCode(couponInput);
      if (!res.success) {
        setCouponError(res.message);
      } else {
        setCouponInput("");
        firePartyPopper();
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleQuickApply = async (code) => {
    setCouponError("");
    setIsApplyingCoupon(true);
    try {
      const res = await applyCouponCode(code);
      if (!res.success) {
        setCouponError(res.message);
      } else {
        setCouponError("");
        firePartyPopper();
      }
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div
        className="animate-fade-in"
        style={{
          maxWidth: "600px",
          margin: "5rem auto",
          padding: "3rem 2rem",
          textAlign: "center"
        }}
      >
        <div
          style={{
            width: "80px",
            height: "80px",
            borderRadius: "50%",
            background: "rgba(139, 92, 246, 0.15)",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 1.5rem",
            color: "#a78bfa"
          }}
        >
          <ShoppingBag size={38} />
        </div>
        <h2 style={{ fontSize: "2rem", color: "#fff", marginBottom: "0.5rem" }}>Your Bag is Empty</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "2rem" }}>
          Explore our trending audio gear, carbon propulsion shoes, and titanium smartwatches.
        </p>
        <Link to="/shop" className="btn-primary" style={{ padding: "0.85rem 2rem" }}>
          Start Shopping <ArrowRight size={18} />
        </Link>
      </div>
    );
  }

  return (
    <div className="animate-fade-in page-wrap">
      <h1 style={{ fontSize: "2.3rem", color: "#fff", marginBottom: "0.5rem" }}>Shopping Bag</h1>
      <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", marginBottom: "2.5rem" }}>
        Review items, apply promo vouchers, and proceed to secured checkout.
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start"
        }}
      >
        {/* Left Column: Cart Items List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {cart.filter((item) => item?.product?.id).map((item) => (
            <div
              key={`${item.product.id}-${item.selectedVariant || ""}`}
              className="glass-panel cart-item-card"
              style={{
                borderRadius: "18px",
                padding: "1.25rem",
                display: "flex",
                gap: "1.25rem",
                alignItems: "center"
              }}
            >
              {/* Product Thumbnail */}
              <Link to={`/product/${item.product.id}`}>
                {(() => {
                  const thumbSrc = item.product.img || products.find((p) => String(p.id) === String(item.product.id))?.img || "";
                  return thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={item.product.name}
                      style={{
                        width: "90px",
                        height: "90px",
                        borderRadius: "14px",
                        objectFit: "cover",
                        border: "1px solid var(--border)"
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "90px",
                        height: "90px",
                        borderRadius: "14px",
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid var(--border)",
                        display: "grid",
                        placeItems: "center",
                        color: "var(--text-muted)"
                      }}
                    >
                      <ShoppingBag size={24} />
                    </div>
                  );
                })()}
              </Link>

              {/* Item Info */}
              <div style={{ flex: 1, minWidth: "140px" }}>
                <span style={{ fontSize: "0.75rem", color: "var(--accent-purple-light)", fontWeight: 700 }}>
                  {item.product.category}{item.product.subCategory ? ` › ${item.product.subCategory}` : ""}
                </span>
                <Link
                  to={`/product/${item.product.id}`}
                  title={wrapTooltip(item.product.name)}
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    overflowWrap: "anywhere",
                    fontWeight: 700,
                    color: "#fff",
                    fontSize: "1.05rem",
                    lineHeight: 1.35,
                    marginBottom: "4px"
                  }}
                >
                  {item.product.name}
                </Link>
                {item.selectedVariant && (
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "6px" }}>
                    Color: {item.selectedVariant}
                  </div>
                )}
                <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "#fff" }}>
                  {formatINR(item.product.price * item.quantity)}
                </div>
              </div>

              {/* Item Controls Group (Quantity + Delete) */}
              <div
                className="cart-item-actions"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.85rem",
                  flexShrink: 0
                }}
              >
                {/* Quantity Changer */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid var(--border)",
                    borderRadius: "10px",
                    padding: "2px"
                  }}
                >
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.product.id, -1, item.selectedVariant || "")}
                    style={{ width: "30px", height: "30px", color: "#fff", display: "grid", placeItems: "center" }}
                  >
                    <Minus size={14} />
                  </button>
                  <span style={{ width: "30px", textAlign: "center", fontWeight: 700, fontSize: "0.9rem", color: "#fff" }}>
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(item.product.id, 1, item.selectedVariant || "")}
                    style={{ width: "30px", height: "30px", color: "#fff", display: "grid", placeItems: "center" }}
                  >
                    <Plus size={14} />
                  </button>
                </div>

                {/* Delete Item */}
                <button
                  type="button"
                  onClick={() => removeFromCart(item.product.id, item.selectedVariant || "")}
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "10px",
                    background: "rgba(244, 63, 94, 0.12)",
                    border: "1px solid rgba(244, 63, 94, 0.3)",
                    color: "#f43f5e",
                    display: "grid",
                    placeItems: "center",
                    cursor: "pointer",
                    transition: "transform 0.2s"
                  }}
                  title="Remove item"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}

          {/* Quick return/continue shopping link */}
          <Link
            to="/shop"
            style={{
              color: "var(--accent-purple-light)",
              fontSize: "0.88rem",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              marginTop: "0.5rem"
            }}
          >
            ← Add more items to your bag
          </Link>
        </div>

        {/* Right Column: Order Summary & Coupon Vouchers */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Coupon Redemption Card */}
          <div className="glass-panel" style={{ borderRadius: "20px", padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", color: "#fff", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tag size={18} color="#a78bfa" />
              <span>Apply Promo Voucher</span>
            </h3>

            {appliedCoupon ? (
              <div
                style={{
                  padding: "0.85rem 1rem",
                  borderRadius: "12px",
                  background: "rgba(16, 185, 129, 0.15)",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, color: "#34d399", fontSize: "0.95rem" }}>
                    ✓ {appliedCoupon.code} Applied
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#cbd5e1", marginTop: "2px" }}>
                    {appliedCoupon.label || appliedCoupon.title || "Promotional discount active"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCouponError("");
                    removeCoupon();
                  }}
                  style={{
                    color: "#f87171",
                    fontSize: "0.82rem",
                    fontWeight: 700,
                    textDecoration: "underline",
                    cursor: "pointer"
                  }}
                >
                  Remove
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "0.75rem" }}>
                <input
                  type="text"
                  placeholder="Enter code (e.g. CYBER25)"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase().replace(/\s+/g, ""));
                    if (couponError) setCouponError("");
                  }}
                  style={{
                    flex: "1 1 150px",
                    minWidth: 0,
                    padding: "0.65rem 0.85rem",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    textTransform: "uppercase",
                    fontWeight: 700,
                    outline: "none"
                  }}
                />
                <button
                  type="submit"
                  disabled={isApplyingCoupon}
                  className="btn-primary"
                  style={{ padding: "0.65rem 1.25rem", minWidth: "90px" }}
                >
                  {isApplyingCoupon ? <CuteLoader inline size="small" text="" /> : "Apply"}
                </button>
              </form>
            )}

            {couponError && (
              <div style={{ fontSize: "0.8rem", color: "#f87171", marginBottom: "0.75rem" }}>
                ⚠️ {couponError}
              </div>
            )}

            {/* Quick 1-click apply suggestion pills */}
            {(() => {
              const visibleCoupons = (couponsList || []).filter((c) => {
                if (!c || c.status !== "active" || c.showInCart === false) return false;
                const limit = Number(c.usageLimit ?? c.usage_limit ?? 0);
                const count = Number(c.usageCount ?? c.usage_count ?? 0);
                return !(limit > 0 && count >= limit);
              });
              if (visibleCoupons.length === 0) return null;
              return (
                <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "1px solid rgba(255, 255, 255, 0.06)" }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block", marginBottom: "6px" }}>
                    Available Store Coupons:
                  </span>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {visibleCoupons.map((c) => {
                      const code = c.code.toUpperCase();
                      const isApplied = appliedCoupon?.code?.toUpperCase() === code;
                      const benefitText = c.freeShipping || c.type === "shipping"
                        ? "Free Delivery"
                        : c.isFixed || c.type === "fixed"
                        ? `${formatINR(c.discount ?? c.discountValue ?? 0)} OFF`
                        : `${Math.round((c.discount <= 1 ? c.discount * 100 : c.discount) || 0)}% OFF`;
                      return (
                        <button
                          key={code}
                          type="button"
                          disabled={isApplied}
                          title={c.label || c.title || benefitText}
                          onClick={() => handleQuickApply(code)}
                          style={{
                            padding: "5px 10px",
                            borderRadius: "6px",
                            background: isApplied ? "rgba(16, 185, 129, 0.18)" : "rgba(139, 92, 246, 0.12)",
                            border: isApplied ? "1.5px solid #34d399" : "1px dashed rgba(139, 92, 246, 0.4)",
                            color: isApplied ? "#34d399" : "#a78bfa",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: isApplied ? "default" : "pointer",
                            transition: "all 0.2s ease",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px"
                          }}
                        >
                          <span>{isApplied ? `✓ ${code}` : `+ ${code}`}</span>
                          <span style={{ opacity: 0.8, fontWeight: 600, fontSize: "0.7rem", color: isApplied ? "#6ee7b7" : "#cbd5e1" }}>
                            ({benefitText})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Price Calculation Card */}
          <div className="glass-panel" style={{ borderRadius: "20px", padding: "1.75rem" }}>
            <h3 style={{ fontSize: "1.2rem", color: "#fff", marginBottom: "1.25rem" }}>Order Summary</h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.95rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)" }}>
                <span>Subtotal ({cart.length} items)</span>
                <span style={{ color: "#fff", fontWeight: 600 }}>{formatINR(cartSubtotal)}</span>
              </div>

              {(appliedCoupon || discountAmount > 0) && (
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <span>Coupon Applied:</span>
                    {appliedCoupon?.code && (
                      <span
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          color: "#c084fc",
                          background: "rgba(139, 92, 246, 0.16)",
                          border: "1px solid rgba(139, 92, 246, 0.35)",
                          padding: "1px 6px",
                          borderRadius: "6px",
                        }}
                      >
                        {appliedCoupon.code}
                      </span>
                    )}
                  </span>
                  <span style={{ color: "#34d399", fontWeight: 700 }}>
                    {discountAmount > 0 ? `-${formatINR(discountAmount)}` : "FREE SHIP"}
                  </span>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)" }}>
                <span>Delivery Charges</span>
                <span style={{ color: productsLoading ? "var(--text-muted)" : shippingCost === 0 ? "#34d399" : "#fff", fontWeight: 600 }}>
                  {productsLoading ? "Calculating..." : shippingCost === 0 ? "FREE" : formatINR(shippingCost)}
                </span>
              </div>

              <div
                style={{
                  margin: "0.75rem 0",
                  borderTop: "1px solid var(--border)",
                  paddingTop: "0.85rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline"
                }}
              >
                <div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fff" }}>Total Amount</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Inclusive of all GST taxes</div>
                </div>
                <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "#a78bfa", fontFamily: "var(--font-display)" }}>
                  {formatINR(cartTotal)}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="btn-emerald"
              onClick={() => {
                navigate("/checkout");
              }}
              style={{
                width: "100%",
                padding: "0.9rem",
                fontSize: "1rem",
                marginTop: "1.25rem",
                justifyContent: "center"
              }}
            >
              Proceed to Checkout <ArrowRight size={18} />
            </button>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", marginTop: "1rem", fontSize: "0.78rem", color: "var(--text-muted)" }}>
              <ShieldCheck size={14} color="#34d399" />
              <span>256-Bit SSL Secured Checkout Encryption</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
