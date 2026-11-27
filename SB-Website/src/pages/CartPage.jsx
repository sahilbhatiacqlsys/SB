// src/pages/CartPage.jsx
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Trash2, Plus, Minus, ArrowRight, ShieldCheck, Tag, ShoppingBag, Sparkles, UserCheck, LogIn } from "lucide-react";
import confetti from "canvas-confetti";

export default function CartPage() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    cartSubtotal,
    discountAmount,
    shippingCost,
    cartTotal,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    user
  } = useStore();

  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");

  const handleApplyCoupon = (e) => {
    e.preventDefault();
    setCouponError("");
    if (!couponInput.trim()) return;

    const res = applyCouponCode(couponInput);
    if (!res.success) {
      setCouponError(res.message);
    } else {
      setCouponInput("");
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    }
  };

  const handleQuickApply = (code) => {
    const res = applyCouponCode(code);
    if (!res.success) {
      setCouponError(res.message);
    } else {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 }
      });
    }
  };

  // Checkout gate handler:
  // If user is already logged in, go straight to /checkout.
  // If guest, redirect to /login?redirect=/checkout where they enter phone number first.
  const handleProceedToCheckout = () => {
    if (!user) {
      navigate("/login?redirect=/checkout");
    } else {
      navigate("/checkout");
    }
  };

  if (cart.length === 0) {
    return (
      <div
        style={{
          maxWidth: "600px",
          margin: "5rem auto",
          padding: "3rem 2rem",
          textAlign: "center",
          background: "#ffffff",
          border: "4px solid #000000",
          boxShadow: "8px 8px 0px #000000",
        }}
      >
        <div
          style={{
            width: "80px",
            height: "80px",
            background: "var(--brutal-yellow)",
            border: "3px solid #000000",
            boxShadow: "4px 4px 0px #000000",
            display: "grid",
            placeItems: "center",
            margin: "0 auto 1.5rem",
          }}
        >
          <ShoppingBag size={40} color="#000" />
        </div>
        <h2 style={{ fontSize: "1.8rem", color: "#000", fontWeight: 900, textTransform: "uppercase", marginBottom: "0.5rem" }}>
          YOUR SHOPPING BAG IS EMPTY
        </h2>
        <p style={{ color: "#404040", fontWeight: 700, marginBottom: "2rem" }}>
          Explore our collection and add tech gear to proceed. Guest users can browse freely!
        </p>
        <Link to="/shop" className="btn-primary" style={{ padding: "0.85rem 2rem" }}>
          EXPLORE STORE NOW →
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1320px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Header Banner */}
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "inline-block",
            background: "var(--brutal-yellow)",
            border: "2px solid #000",
            boxShadow: "3px 3px 0px #000",
            padding: "2px 8px",
            fontSize: "0.75rem",
            fontWeight: 900,
            textTransform: "uppercase",
            marginBottom: "0.6rem",
          }}
        >
          SHOPPING CART // {cart.length} ITEMS
        </div>
        <h1 style={{ fontSize: "2.4rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
          REVIEW YOUR CART
        </h1>
        <p style={{ color: "#404040", fontSize: "0.95rem", fontWeight: 700 }}>
          FAST EXPRESS DELIVERY &amp; 7-DAY EASY REPLACEMENT ON ALL ORDERS.
        </p>
      </div>

      {/* Guest Notice Badge (if not logged in) */}
      {!user && (
        <div
          style={{
            background: "var(--brutal-yellow)",
            border: "3px solid #000",
            boxShadow: "5px 5px 0px #000",
            padding: "1rem 1.25rem",
            marginBottom: "2rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Sparkles size={20} color="#000" />
            <span style={{ fontSize: "0.9rem", fontWeight: 900, color: "#000" }}>
              YOU ARE BROWSING AS GUEST. WHEN YOU CLICK PROCEED, ENTER YOUR MOBILE NUMBER FOR INSTANT SIGN-IN.
            </span>
          </div>
          <Link
            to="/login?redirect=/cart"
            style={{
              background: "#000000",
              color: "#ffffff",
              padding: "4px 10px",
              fontSize: "0.8rem",
              fontWeight: 900,
              textTransform: "uppercase",
            }}
          >
            LOGIN NOW →
          </Link>
        </div>
      )}

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start",
        }}
      >
        {/* Left Column: Cart Items List */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {cart.map((item) => (
            <div
              key={item.product.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "1.25rem",
                padding: "1.25rem",
                background: "#ffffff",
                border: "3px solid #000000",
                boxShadow: "5px 5px 0px #000000",
                position: "relative",
              }}
            >
              {/* Product Image */}
              <Link to={`/product/${item.product.id}`}>
                <img
                  src={item.product.img}
                  alt={item.product.name}
                  style={{
                    width: "80px",
                    height: "80px",
                    objectFit: "cover",
                    border: "2px solid #000000",
                    boxShadow: "2px 2px 0px #000000",
                  }}
                />
              </Link>

              {/* Product Info */}
              <div style={{ flex: 1 }}>
                <Link
                  to={`/product/${item.product.id}`}
                  style={{
                    fontSize: "1.05rem",
                    fontWeight: 900,
                    color: "#000",
                    display: "block",
                    marginBottom: "4px",
                  }}
                >
                  {item.product.name}
                </Link>
                {item.selectedVariant && (
                  <div style={{ fontSize: "0.78rem", color: "#525252", fontWeight: 800, marginBottom: "6px" }}>
                    COLOR: {item.selectedVariant}
                  </div>
                )}
                <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#000" }}>
                  ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                </div>
              </div>

              {/* Quantity Changer */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "#ffffff",
                  border: "2px solid #000000",
                  boxShadow: "3px 3px 0px #000000",
                }}
              >
                <button
                  type="button"
                  onClick={() => updateQuantity(item.product.id, -1)}
                  style={{ width: "32px", height: "32px", color: "#000", fontWeight: 900, display: "grid", placeItems: "center" }}
                >
                  <Minus size={14} />
                </button>
                <span style={{ width: "32px", textAlign: "center", fontWeight: 900, fontSize: "0.95rem", color: "#000" }}>
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => updateQuantity(item.product.id, 1)}
                  style={{ width: "32px", height: "32px", color: "#000", fontWeight: 900, display: "grid", placeItems: "center" }}
                >
                  <Plus size={14} />
                </button>
              </div>

              {/* Delete Item */}
              <button
                type="button"
                onClick={() => removeFromCart(item.product.id)}
                style={{
                  width: "38px",
                  height: "38px",
                  background: "var(--brutal-pink)",
                  border: "2px solid #000000",
                  boxShadow: "2px 2px 0px #000000",
                  color: "#000000",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
                title="Remove item"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          {/* Return link */}
          <Link
            to="/shop"
            style={{
              color: "#000",
              fontSize: "0.9rem",
              fontWeight: 900,
              textTransform: "uppercase",
              textDecoration: "underline",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              marginTop: "0.5rem",
            }}
          >
            ← Add more items to your bag
          </Link>
        </div>

        {/* Right Column: Order Summary & Coupon Vouchers */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          {/* Coupon Redemption Card */}
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              padding: "1.75rem",
            }}
          >
            <h3 style={{ fontSize: "1.2rem", color: "#000", marginBottom: "0.85rem", fontWeight: 900, textTransform: "uppercase", display: "flex", alignItems: "center", gap: "8px" }}>
              <Tag size={18} color="#000" />
              <span>APPLY PROMO VOUCHER</span>
            </h3>

            {appliedCoupon ? (
              <div
                style={{
                  padding: "0.85rem 1rem",
                  background: "var(--brutal-green)",
                  border: "2px solid #000000",
                  boxShadow: "3px 3px 0px #000000",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1rem",
                }}
              >
                <div>
                  <div style={{ fontWeight: 900, fontSize: "0.95rem", color: "#000" }}>
                    PROMO APPLIED: {appliedCoupon.code}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "#000", fontWeight: 800 }}>
                    {appliedCoupon.title}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={removeCoupon}
                  style={{
                    background: "#000000",
                    color: "#ffffff",
                    padding: "3px 8px",
                    fontSize: "0.75rem",
                    fontWeight: 900,
                    cursor: "pointer",
                  }}
                >
                  REMOVE
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyCoupon} style={{ display: "flex", gap: "8px", marginBottom: "0.85rem" }}>
                <input
                  type="text"
                  placeholder="ENTER COUPON CODE"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn-primary" style={{ padding: "0.65rem 1.25rem" }}>
                  APPLY
                </button>
              </form>
            )}

            {couponError && (
              <div style={{ fontSize: "0.8rem", color: "#b91c1c", fontWeight: 900, marginBottom: "0.75rem" }}>
                ⚠️ {couponError}
              </div>
            )}

            {/* Quick 1-click apply suggestion pills */}
            <div style={{ marginTop: "1rem", paddingTop: "0.75rem", borderTop: "2px dashed #000000" }}>
              <span style={{ fontSize: "0.75rem", color: "#525252", fontWeight: 900, textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
                AVAILABLE STORE COUPONS:
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {["CYBER25", "FESTIVE15", "FLAT500"].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => handleQuickApply(code)}
                    style={{
                      padding: "4px 8px",
                      background: "var(--brutal-yellow)",
                      border: "1.5px solid #000000",
                      boxShadow: "2px 2px 0px #000000",
                      color: "#000",
                      fontSize: "0.75rem",
                      fontWeight: 900,
                      cursor: "pointer",
                    }}
                  >
                    + {code}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Price Calculation Card */}
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              padding: "1.75rem",
            }}
          >
            <h3 style={{ fontSize: "1.2rem", color: "#000", marginBottom: "1.25rem", fontWeight: 900, textTransform: "uppercase" }}>
              ORDER SUMMARY
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem", fontSize: "0.95rem", fontWeight: 900 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>SUBTOTAL ({cart.length} ITEMS)</span>
                <span>₹{cartSubtotal.toLocaleString("en-IN")}</span>
              </div>

              {discountAmount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", color: "#00e575" }}>
                  <span>PROMO DISCOUNT</span>
                  <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>INSURED EXPRESS SHIPPING</span>
                <span style={{ color: shippingCost === 0 ? "#00e575" : "#000" }}>
                  {shippingCost === 0 ? "FREE" : `₹${shippingCost}`}
                </span>
              </div>

              <div
                style={{
                  margin: "0.75rem 0",
                  borderTop: "3px solid #000",
                  paddingTop: "0.85rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                }}
              >
                <div>
                  <div style={{ fontSize: "1.2rem", fontWeight: 900, color: "#000" }}>TOTAL AMOUNT</div>
                  <div style={{ fontSize: "0.75rem", color: "#525252", fontWeight: 800 }}>INCLUSIVE OF ALL TAXES</div>
                </div>
                <div style={{ fontSize: "1.7rem", fontWeight: 900, color: "#000" }}>
                  ₹{cartTotal.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Main Action Button */}
            <button
              type="button"
              className="btn-emerald"
              onClick={handleProceedToCheckout}
              style={{
                width: "100%",
                padding: "1rem",
                fontSize: "1.05rem",
                marginTop: "1.25rem",
                justifyContent: "center",
              }}
            >
              {user ? (
                <>
                  PROCEED TO CHECKOUT <ArrowRight size={18} />
                </>
              ) : (
                <>
                  ENTER PHONE NUMBER TO CHECKOUT <ArrowRight size={18} />
                </>
              )}
            </button>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", marginTop: "1rem", fontSize: "0.78rem", color: "#525252", fontWeight: 800 }}>
              <ShieldCheck size={16} color="#000" />
              <span>256-BIT SSL SECURED CHECKOUT ENCRYPTION</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
