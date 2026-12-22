// src/pages/CheckoutPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { wrapTooltip } from "../utils/wrapTooltip";
import { createPortal } from "react-dom";
import { useNavigate, Link, Navigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { INDIAN_STATES } from "../data/storeData";
import { ShieldCheck, CheckCircle2, CreditCard, Banknote, Smartphone, ArrowRight, Lock, Plus, Home, Briefcase, Tag, X, Trash2, AlertTriangle, Edit3 } from "lucide-react";
import CuteLoader from "../components/CuteLoader";
import { firePartyPopper } from "../utils/confetti";
import { formatINR } from "../utils/currency";

export default function CheckoutPage() {
  const { user } = useStore();
  if (!user) {
    return <Navigate to="/login?redirect=/checkout" replace />;
  }
  return <CheckoutContent />;
}

function CheckoutContent() {
  const { cart, products, cartSubtotal, discountAmount, shippingCost, cartTotal, appliedCoupon, user, setUser, placeOrder, showToast } = useStore();
  const navigate = useNavigate();

  // Selected address state
  const defaultAddress = user?.addresses?.[0] || {
    id: "addr-default",
    title: "Home",
    isDefault: true,
    recipientName: user?.name || "Customer",
    address: "Flat / House No, Street Area",
    city: "New Delhi",
    state: "Delhi",
    pincode: "110001",
    phone: user?.phone || "+91 9876543210"
  };

  const defaultAddrId = user?.addresses?.find((a) => a.isDefault)?.id;
  const [selectedAddressId, setSelectedAddressId] = useState(
    defaultAddrId || user?.addresses?.[0]?.id || "addr-default"
  );

  useEffect(() => {
    if (defaultAddrId) {
      setSelectedAddressId(defaultAddrId);
    }
  }, [defaultAddrId]);
  const [paymentMode, setPaymentMode] = useState("upi"); // 'upi', 'card', 'cod'
  const [upiId, setUpiId] = useState("customer@okhdfcbank");
  const [isProcessing, setIsProcessing] = useState(false);
  const [pendingNavUrl, setPendingNavUrl] = useState(null);
  const allowReloadRef = useRef(false);

  useEffect(() => {
    if (isProcessing) return;
    const handleDocumentClick = (e) => {
      const anchor = e.target.closest("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("/checkout") || anchor.target === "_blank") return;
      e.preventDefault();
      e.stopPropagation();
      setPendingNavUrl(href);
    };
    const handleKeyDown = (e) => {
      const isReloadKey =
        e.key === "F5" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r");
      if (isReloadKey) {
        e.preventDefault();
        setPendingNavUrl("__RELOAD__");
      }
    };
    const handleBeforeUnload = (e) => {
      if (allowReloadRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isProcessing]);

  // In-Page Add Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null); // null if adding new, or addr.id if editing
  const [addressType, setAddressType] = useState("Home"); // "Home" | "Office" | "Others"
  const [customOtherNote, setCustomOtherNote] = useState("");
  const [newAddr, setNewAddr] = useState({
    recipientName: user?.name || "",
    phone: user?.phone || "",
    address: "",
    city: "",
    state: "",
    pincode: ""
  });

  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressType("Home");
    setCustomOtherNote("");
    setNewAddr({
      recipientName: user?.name || "",
      phone: user?.phone || "",
      address: "",
      city: "",
      state: "",
      pincode: ""
    });
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr, e) => {
    if (e) e.stopPropagation();
    setEditingAddressId(addr.id);
    const isStandardType = ["Home", "Office"].includes(addr.addressType || addr.title);
    if (isStandardType) {
      setAddressType(addr.addressType || addr.title);
      setCustomOtherNote("");
    } else {
      setAddressType("Others");
      setCustomOtherNote(addr.customNote || (addr.title?.startsWith("Other (") ? addr.title.slice(7, -1) : ""));
    }
    setNewAddr({
      recipientName: addr.recipientName || user?.name || "",
      phone: addr.phone || user?.phone || "",
      address: addr.address || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || ""
    });
    setShowAddressModal(true);
  };

  // Re-sync user defaults if user object updates
  useEffect(() => {
    if (user && !newAddr.recipientName) {
      setNewAddr((prev) => ({
        ...prev,
        recipientName: user.name || "",
        phone: user.phone || ""
      }));
    }
  }, [user]);

  // Lock background scroll when address modal is open
  useEffect(() => {
    if (showAddressModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showAddressModal]);

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddr.address || !newAddr.city || !newAddr.pincode) {
      alert("Please fill in the complete address, city, and pincode.");
      return;
    }

    const titleLabel =
      addressType === "Others" && customOtherNote.trim()
        ? `Other (${customOtherNote.trim()})`
        : addressType;

    const currentAddresses = user?.addresses?.length ? user.addresses : [defaultAddress];
    let updatedAddresses;

    if (editingAddressId) {
      updatedAddresses = currentAddresses.map((a) => {
        if (a.id === editingAddressId) {
          return {
            ...a,
            title: titleLabel,
            addressType,
            customNote: customOtherNote.trim(),
            ...newAddr
          };
        }
        return a;
      });
      showToast("Delivery address updated! ✨");
    } else {
      const newId = `addr-${Date.now()}`;
      const newAddressObj = {
        id: newId,
        title: titleLabel,
        isDefault: false,
        addressType,
        customNote: customOtherNote.trim(),
        ...newAddr
      };
      updatedAddresses = [...currentAddresses, newAddressObj];
      setSelectedAddressId(newId);
      showToast("New delivery address added & selected! ✨");
    }

    setUser({ ...user, addresses: updatedAddresses });
    setShowAddressModal(false);
    setEditingAddressId(null);
    setAddressType("Home");
    setCustomOtherNote("");
    setNewAddr({
      recipientName: user.name || "",
      phone: user.phone || "",
      address: "",
      city: "",
      state: "",
      pincode: ""
    });
  };

  const handleDeleteAddress = (id, e) => {
    if (e) e.stopPropagation();
    const currentAddresses = user?.addresses?.length ? user.addresses : [defaultAddress];
    if (currentAddresses.length <= 1) {
      alert("You must keep at least one delivery address.");
      return;
    }
    let updated = currentAddresses.filter((a) => a.id !== id);
    if (updated.length === 1 || !updated.some((a) => a.isDefault)) {
      updated = updated.map((a, idx) => (idx === 0 ? { ...a, isDefault: true } : a));
    }
    if (selectedAddressId === id && updated[0]) {
      setSelectedAddressId(updated[0].id);
    }
    setUser({ ...user, addresses: updated });
    showToast("Address removed");
  };

  const addresses = user?.addresses?.length ? user.addresses : [defaultAddress];
  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const handleCompleteOrder = (e) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(async () => {
      const modeLabel = paymentMode === "upi" ? "UPI (Instant PhonePe / GPay)" : paymentMode === "card" ? "Credit / Debit Card" : "Cash on Delivery (COD)";
      const createdOrder = await placeOrder({
        paymentMode: modeLabel,
        address: selectedAddress
      });

      firePartyPopper();

      setIsProcessing(false);
      navigate(`/orders?success=${encodeURIComponent(createdOrder.id)}`);
    }, 900);
  };

  if (cart.length === 0) {
    return (
      <div style={{ maxWidth: "600px", margin: "5rem auto", textAlign: "center", padding: "0 1.5rem", position: "relative", zIndex: 10 }}>
        <h2 style={{ color: "#fff", marginBottom: "1rem" }}>No items in cart for checkout</h2>
        <button
          type="button"
          className="btn-primary"
          onClick={() => navigate("/shop")}
          style={{ cursor: "pointer", position: "relative", zIndex: 11 }}
        >
          Go to Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in page-wrap" style={{ maxWidth: "1140px" }}>
      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h1 style={{ fontSize: "2.3rem", color: "#fff", marginBottom: "0.3rem" }}>Fast &amp; Secured Checkout</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", display: "flex", alignItems: "center", gap: "6px" }}>
          <Lock size={15} color="#34d399" /> Logged in with mobile {user?.phone} • 100% Secure Checkout
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start"
        }}
      >
        {/* Left Form: Delivery Address & Payment Method */}
        <form onSubmit={handleCompleteOrder} style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          {/* 1. Delivery Address Selection */}
          <div className="glass-panel" style={{ borderRadius: "20px", padding: "1.75rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "1.15rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px" }}>
                <span>📍</span>
                <span>Select Delivery Address</span>
              </h3>
              <button
                type="button"
                onClick={handleOpenAddAddress}
                style={{
                  background: "rgba(139, 92, 246, 0.15)",
                  border: "1px solid rgba(139, 92, 246, 0.35)",
                  borderRadius: "8px",
                  padding: "0.4rem 0.85rem",
                  fontSize: "0.82rem",
                  color: "var(--accent-purple-light)",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  transition: "all 0.2s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(139, 92, 246, 0.25)";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(139, 92, 246, 0.15)";
                  e.currentTarget.style.color = "var(--accent-purple-light)";
                }}
              >
                <Plus size={14} />
                <span>Add New Address</span>
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
              {addresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    style={{
                      padding: "1rem",
                      borderRadius: "14px",
                      background: isSelected ? "rgba(139, 92, 246, 0.12)" : "rgba(255, 255, 255, 0.03)",
                      border: isSelected ? "2px solid var(--accent-purple-light)" : "1px solid var(--border)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "12px",
                      transition: "all 0.2s ease"
                    }}
                  >
                    <input
                      type="radio"
                      name="delivery_address"
                      checked={isSelected}
                      onChange={() => setSelectedAddressId(addr.id)}
                      style={{ marginTop: "4px", accentColor: "var(--accent-purple)" }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px", marginBottom: "4px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <strong style={{ color: "#fff", fontSize: "0.95rem" }}>{addr.title}</strong>
                            {addr.isDefault && <span className="badge badge-purple">Default</span>}
                          </div>
                          <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#38bdf8" }}>
                            👤 {addr.recipientName || user?.name || "Recipient"}
                          </span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditAddress(addr, e)}
                            title="Edit this address"
                            style={{
                              fontSize: "0.78rem",
                              color: "var(--accent-cyan-light)",
                              background: "rgba(56, 189, 248, 0.12)",
                              border: "1px solid rgba(56, 189, 248, 0.3)",
                              borderRadius: "6px",
                              padding: "2px 8px",
                              cursor: "pointer",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              flexShrink: 0
                            }}
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteAddress(addr.id, e)}
                            style={{ fontSize: "0.78rem", color: "#f87171", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", lineHeight: 1.4, margin: "2px 0 4px" }}>
                        {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        <span>📞 Contact: {addr.phone || user?.phone}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Payment Method Selection */}
          <div className="glass-panel" style={{ borderRadius: "20px", padding: "1.75rem" }}>
            <h3 style={{ fontSize: "1.15rem", color: "#fff", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "8px" }}>
              <span>💳</span>
              <span>Payment Mode</span>
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "0.85rem", marginBottom: "1.5rem" }}>
              {/* Option 1: UPI */}
              <div
                onClick={() => setPaymentMode("upi")}
                style={{
                  padding: "1rem",
                  borderRadius: "14px",
                  background: paymentMode === "upi" ? "rgba(139, 92, 246, 0.15)" : "rgba(255, 255, 255, 0.03)",
                  border: paymentMode === "upi" ? "2px solid #a78bfa" : "1px solid var(--border)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Smartphone size={22} color="#a78bfa" />
                  <div>
                    <strong style={{ color: "#fff", fontSize: "0.95rem", display: "block" }}>
                      Instant UPI / QR / PhonePe / GPay
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Zero extra gateway fees</span>
                  </div>
                </div>
              </div>

              {/* Option 2: Cards & Net Banking */}
              <div
                onClick={() => setPaymentMode("card")}
                style={{
                  padding: "1rem",
                  borderRadius: "14px",
                  background: paymentMode === "card" ? "rgba(139, 92, 246, 0.15)" : "rgba(255, 255, 255, 0.03)",
                  border: paymentMode === "card" ? "2px solid #a78bfa" : "1px solid var(--border)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <CreditCard size={22} color="#38bdf8" />
                  <div>
                    <strong style={{ color: "#fff", fontSize: "0.95rem", display: "block" }}>
                      Credit / Debit Cards &amp; Net Banking
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Visa, Mastercard, RuPay, Amex</span>
                  </div>
                </div>
              </div>

              {/* Option 3: COD */}
              <div
                onClick={() => setPaymentMode("cod")}
                style={{
                  padding: "1rem",
                  borderRadius: "14px",
                  background: paymentMode === "cod" ? "rgba(139, 92, 246, 0.15)" : "rgba(255, 255, 255, 0.03)",
                  border: paymentMode === "cod" ? "2px solid #a78bfa" : "1px solid var(--border)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Banknote size={22} color="#34d399" />
                  <div>
                    <strong style={{ color: "#fff", fontSize: "0.95rem", display: "block" }}>
                      Cash on Delivery (COD)
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Pay upon receiving package at doorstep</span>
                  </div>
                </div>
              </div>
            </div>

            {paymentMode === "upi" && (
              <div style={{ padding: "0.85rem", background: "rgba(0, 0, 0, 0.3)", borderRadius: "10px" }}>
                <label style={{ fontSize: "0.8rem", color: "var(--text-secondary)", display: "block", marginBottom: "4px" }}>
                  Verify Virtual Payment Address (VPA):
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "0.6rem 0.85rem",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.9rem",
                    outline: "none"
                  }}
                />
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isProcessing}
            className="btn-emerald"
            style={{
              padding: "1.1rem",
              fontSize: "1.08rem",
              justifyContent: "center",
              cursor: isProcessing ? "wait" : "pointer",
              opacity: isProcessing ? 0.85 : 1
            }}
          >
            {isProcessing ? (
              <CuteLoader inline size="normal" text="Securing & Placing Order..." />
            ) : (
              `Confirm & Pay ${formatINR(cartTotal)}`
            )}
          </button>
        </form>

        {/* Right Column: Order Review */}
        <div className="glass-panel" style={{ borderRadius: "20px", padding: "1.75rem" }}>
          <h3 style={{ fontSize: "1.2rem", color: "#fff", marginBottom: "1.25rem" }}>Order Summary</h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginBottom: "1.5rem" }}>
            {cart.map((item) => {
              const thumbSrc = item.product.img || products.find((p) => String(p.id) === String(item.product.id))?.img || "";
              return (
                <div
                  key={`${item.product.id}-${item.selectedVariant || ""}`}
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "12px",
                    padding: "0.75rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid rgba(255, 255, 255, 0.07)"
                  }}
                >
                  {thumbSrc ? (
                    <img
                      src={thumbSrc}
                      alt={item.product.name}
                      style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "10px",
                        objectFit: "cover",
                        flexShrink: 0,
                        border: "1px solid rgba(255, 255, 255, 0.1)"
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: "56px",
                        height: "56px",
                        borderRadius: "10px",
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid var(--border)",
                        flexShrink: 0
                      }}
                    />
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
                      <div
                        title={wrapTooltip(item.product.name)}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          color: "#f8fafc",
                          fontSize: "0.85rem",
                          fontWeight: 600,
                          lineHeight: 1.4,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          wordBreak: "break-word"
                        }}
                      >
                        {item.product.name}
                      </div>
                      <div
                        style={{
                          color: "#fff",
                          fontWeight: 700,
                          fontSize: "0.92rem",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                          lineHeight: 1.4
                        }}
                      >
                        {formatINR(item.product.price * item.quantity)}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        gap: "6px",
                        marginTop: "6px"
                      }}
                    >
                      {item.selectedVariant && (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            color: "#c4b5fd",
                            background: "rgba(139, 92, 246, 0.14)",
                            border: "1px solid rgba(139, 92, 246, 0.28)",
                            padding: "2px 8px",
                            borderRadius: "999px",
                            whiteSpace: "nowrap"
                          }}
                        >
                          Color: {item.selectedVariant}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          color: "var(--text-secondary)",
                          background: "rgba(255, 255, 255, 0.06)",
                          border: "1px solid rgba(255, 255, 255, 0.1)",
                          padding: "2px 8px",
                          borderRadius: "999px",
                          whiteSpace: "nowrap"
                        }}
                      >
                        Qty: {item.quantity}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "1rem", display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.9rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)" }}>
              <span>Subtotal</span>
              <span style={{ color: "#fff" }}>{formatINR(cartSubtotal)}</span>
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
              <span style={{ color: shippingCost === 0 ? "#34d399" : "#fff" }}>
                {shippingCost === 0 ? "FREE" : formatINR(shippingCost)}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--border)", paddingTop: "0.75rem", fontSize: "1.2rem", fontWeight: 800, color: "#fff" }}>
              <span>Grand Total</span>
              <span style={{ color: "#a78bfa" }}>{formatINR(cartTotal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* In-Page Add Address Modal with Home / Office / Others Tabs */}
      {showAddressModal && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddressModal(false);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.55)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 2000,
            padding: "1.5rem",
            animation: "fadeIn 0.2s ease"
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "520px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "22px",
              padding: "1.75rem",
              background: "rgba(15, 20, 36, 0.94)",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.5), 0 0 30px rgba(139, 92, 246, 0.2)"
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem" }}>
              <h3 style={{ fontSize: "1.3rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
                <span>📍</span> {editingAddressId ? "Edit Delivery Address" : "Add Delivery Address"}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(false)}
                style={{
                  background: "rgba(255, 255, 255, 0.1)",
                  border: "none",
                  borderRadius: "50%",
                  width: "28px",
                  height: "28px",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  cursor: "pointer"
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddAddress} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
              {/* Address Type Tabs: Home, Office, Others */}
              <div>
                <label style={{ display: "block", fontSize: "0.85rem", color: "var(--text-secondary)", marginBottom: "0.6rem", fontWeight: 600 }}>
                  Select Address Type
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
                  {[
                    { id: "Home", label: "Home", icon: <Home size={15} /> },
                    { id: "Office", label: "Office", icon: <Briefcase size={15} /> },
                    { id: "Others", label: "Others", icon: <Tag size={15} /> }
                  ].map((tab) => {
                    const isSelected = addressType === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setAddressType(tab.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "6px",
                          padding: "0.65rem 0.5rem",
                          borderRadius: "10px",
                          background: isSelected ? "linear-gradient(135deg, #8b5cf6, #6366f1)" : "rgba(255, 255, 255, 0.05)",
                          border: isSelected ? "1px solid #a78bfa" : "1px solid var(--border)",
                          color: isSelected ? "#fff" : "var(--text-secondary)",
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          transition: "all 0.18s ease"
                        }}
                      >
                        {tab.icon}
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Conditional Optional Input when "Others" is selected */}
              {addressType === "Others" && (
                <div className="animate-fade-in">
                  <label style={{ display: "block", fontSize: "0.82rem", color: "#a78bfa", marginBottom: "0.4rem", fontWeight: 600 }}>
                    Specify Other Location <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Friend's Flat, Studio, Warehouse..."
                    value={customOtherNote}
                    onChange={(e) => setCustomOtherNote(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.06)",
                      border: "1.5px solid rgba(139, 92, 246, 0.4)",
                      color: "#fff",
                      fontSize: "0.9rem",
                      outline: "none"
                    }}
                  />
                </div>
              )}

              {/* Contact Recipient Details (Pre-filled from logged-in account, editable) */}
              <div className="responsive-pair-grid" style={{ gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Full Name <span style={{ color: "#38bdf8", fontSize: "0.75rem" }}>(Can change)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Recipient's Name"
                    value={newAddr.recipientName}
                    onChange={(e) => setNewAddr({ ...newAddr, recipientName: e.target.value })}
                    required
                    style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "rgba(255, 255, 255, 0.05)", border: "1px solid var(--border)", color: "#fff", outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                    Delivery Phone <span style={{ color: "#38bdf8", fontSize: "0.75rem" }}>(Can change)</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Mobile number"
                    value={newAddr.phone}
                    onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                    required
                    style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "rgba(255, 255, 255, 0.05)", border: "1px solid var(--border)", color: "#fff", outline: "none" }}
                  />
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
                  Flat / House No., Building, Street
                </label>
                <input
                  type="text"
                  placeholder="Enter house no, street name"
                  value={newAddr.address}
                  onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })}
                  required
                  style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "rgba(255, 255, 255, 0.05)", border: "1px solid var(--border)", color: "#fff", outline: "none" }}
                />
              </div>

              {/* City and Pincode */}
              <div className="responsive-pair-grid" style={{ gap: "0.75rem" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>City</label>
                  <input
                    type="text"
                    placeholder="City"
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    required
                    style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "rgba(255, 255, 255, 0.05)", border: "1px solid var(--border)", color: "#fff", outline: "none" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Pincode</label>
                  <input
                    type="text"
                    placeholder="Pincode"
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value.replace(/\D/g, "") })}
                    maxLength="6"
                    required
                    style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "rgba(255, 255, 255, 0.05)", border: "1px solid var(--border)", color: "#fff", outline: "none" }}
                  />
                </div>
              </div>

              {/* State */}
              <div>
                <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem" }}>State</label>
                <select
                  value={newAddr.state}
                  onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                  style={{ width: "100%", padding: "0.75rem 1rem", borderRadius: "10px", background: "#12172a", border: "1px solid var(--border)", color: newAddr.state ? "#fff" : "var(--text-muted)", outline: "none", cursor: "pointer" }}
                >
                  <option value="" style={{ background: "#12172a", color: "#94a3b8" }}>Select State / UT</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st} style={{ background: "#12172a", color: "#fff" }}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              {/* Modal Buttons */}
              <div style={{ display: "flex", gap: "10px", marginTop: "0.75rem" }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, padding: "0.85rem", justifyContent: "center" }}>
                  {editingAddressId ? "Update & Deliver Here" : "Save & Deliver Here"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  style={{
                    padding: "0.85rem 1.5rem",
                    borderRadius: "10px",
                    background: "rgba(255,255,255,0.05)",
                    color: "#fff",
                    border: "1px solid var(--border)",
                    cursor: "pointer"
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Leave Checkout Confirmation Modal */}
      {pendingNavUrl &&
        createPortal(
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(10, 14, 26, 0.7)",
              backdropFilter: "blur(6px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "1rem",
            }}
            onClick={() => setPendingNavUrl(null)}
          >
            <div
              className="glass-panel"
              onClick={(e) => e.stopPropagation()}
              style={{
                width: "100%",
                maxWidth: "400px",
                borderRadius: "20px",
                padding: "1.75rem",
                background: "linear-gradient(145deg, rgba(15, 20, 36, 0.98), rgba(20, 27, 48, 0.98))",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7)",
                textAlign: "center",
              }}
            >
              <div style={{ fontSize: "2.25rem", marginBottom: "0.75rem" }}>⚠️</div>
              <h3 style={{ color: "#fff", fontSize: "1.2rem", marginBottom: "0.5rem" }}>
                Leave Checkout?
              </h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
                You are in the middle of checkout. Do you want to stay here or leave this page?
              </p>
              <div style={{ display: "flex", gap: "0.75rem" }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setPendingNavUrl(null)}
                  style={{ flex: 1, padding: "0.75rem", justifyContent: "center" }}
                >
                  Stay Here
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const target = pendingNavUrl;
                    setPendingNavUrl(null);
                    if (target === "__RELOAD__") {
                      allowReloadRef.current = true;
                      window.location.reload();
                    } else {
                      navigate(target);
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: "0.75rem",
                    borderRadius: "12px",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Leave
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
