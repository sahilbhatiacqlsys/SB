// src/pages/CheckoutPage.jsx
import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { ShieldCheck, CheckCircle2, CreditCard, Banknote, Smartphone, ArrowRight, Lock, Plus, MapPin, Mail, Phone, UserCheck } from "lucide-react";
import confetti from "canvas-confetti";

export default function CheckoutPage() {
  const { cart, cartSubtotal, discountAmount, shippingCost, cartTotal, appliedCoupon, user, setUser, placeOrder, showToast } = useStore();
  const navigate = useNavigate();

  // Redirect to Login if Guest tries to checkout
  useEffect(() => {
    if (!user) {
      navigate("/login?redirect=/checkout", { replace: true });
    }
  }, [user, navigate]);

  // Selected address state
  const addresses = user?.addresses || [];
  const [selectedAddressId, setSelectedAddressId] = useState(addresses[0]?.id || "addr-1");
  const [paymentMode, setPaymentMode] = useState("upi"); // 'upi', 'card', 'cod'
  const [isProcessing, setIsProcessing] = useState(false);

  // New Address Modal state
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [labelType, setLabelType] = useState("Home"); // 'Home', 'Office', 'Other'
  const [customLabel, setCustomLabel] = useState("");
  const [newAddr, setNewAddr] = useState({
    title: "Home",
    address: "",
    city: "",
    state: "",
    pincode: "",
    phone: user?.phone || ""
  });

  const selectedAddress = addresses.find((a) => a.id === selectedAddressId) || addresses[0];

  const handleAddNewAddress = (e) => {
    e.preventDefault();
    if (!newAddr.address || !newAddr.city || !newAddr.pincode) {
      alert("Please fill in street address, city, and pincode.");
      return;
    }

    const resolvedTitle = labelType === "Other"
      ? (customLabel.trim() || "Other")
      : labelType;

    const createdAddr = {
      id: `addr-${Date.now()}`,
      isDefault: addresses.length === 0,
      ...newAddr,
      title: resolvedTitle
    };

    const updated = [...addresses, createdAddr];
    setUser({ ...user, addresses: updated });
    setSelectedAddressId(createdAddr.id);
    setShowAddressModal(false);
    setLabelType("Home");
    setCustomLabel("");
    setNewAddr({
      title: "Home",
      address: "",
      city: "",
      state: "",
      pincode: "",
      phone: user?.phone || ""
    });
    showToast("New delivery address added!");
  };

  const handleCompleteOrder = (e) => {
    e.preventDefault();
    if (!selectedAddress) {
      alert("Please select or add a delivery address.");
      return;
    }

    setIsProcessing(true);

    setTimeout(() => {
      const modeLabel = paymentMode === "upi" ? "UPI (Instant PhonePe / GPay)" : paymentMode === "card" ? "Credit / Debit Card" : "Cash on Delivery (COD)";
      const createdOrder = placeOrder({
        paymentMode: modeLabel,
        address: selectedAddress
      });

      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.5 }
      });

      setIsProcessing(false);
      navigate(`/orders?success=${createdOrder.id}`);
    }, 1200);
  };

  if (!user) {
    return null; // Will redirect via useEffect
  }

  if (cart.length === 0) {
    return (
      <div style={{ maxWidth: "600px", margin: "5rem auto", textAlign: "center", padding: "0 1.5rem" }}>
        <h2 style={{ color: "#000", marginBottom: "1rem", fontWeight: 900 }}>NO ITEMS IN CART FOR CHECKOUT</h2>
        <Link to="/shop" className="btn-primary">GO TO CATALOG</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "1320px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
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
          STEP 2 // VERIFIED DISPATCH &amp; PAYMENT
        </div>
        <h1 style={{ fontSize: "2.4rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
          FAST &amp; SECURED CHECKOUT
        </h1>
        <p style={{ color: "#404040", fontSize: "0.95rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px" }}>
          <Lock size={16} color="#000" /> GUARANTEED SAFE ORDER FULFILLMENT // VERIFIED USER: <strong>{user.phone}</strong>
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start",
        }}
      >
        {/* Left Form: Delivery Address & Payment Method */}
        <form onSubmit={handleCompleteOrder} style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
          {/* 1. Delivery Address Selection (With Email in each card) */}
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              padding: "2rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "10px" }}>
              <h3 style={{ fontSize: "1.25rem", color: "#000", fontWeight: 900, textTransform: "uppercase", display: "flex", alignItems: "center", gap: "8px" }}>
                <MapPin size={20} color="#000" />
                <span>SELECT DELIVERY ADDRESS &amp; NOTIFICATION EMAIL</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddressModal(true)}
                style={{
                  background: "var(--brutal-yellow)",
                  border: "2px solid #000",
                  boxShadow: "3px 3px 0px #000",
                  padding: "4px 10px",
                  fontSize: "0.82rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  cursor: "pointer",
                }}
              >
                <Plus size={14} /> + ADD NEW ADDRESS
              </button>
            </div>

            {/* List of addresses */}
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {addresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    onClick={() => setSelectedAddressId(addr.id)}
                    style={{
                      padding: "1.1rem",
                      background: isSelected ? "var(--brutal-yellow)" : "#ffffff",
                      border: "3px solid #000000",
                      boxShadow: isSelected ? "5px 5px 0px #000000" : "2px 2px 0px #000000",
                      transform: isSelected ? "translate(-2px, -2px)" : "none",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "14px",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <input
                      type="radio"
                      name="delivery_address"
                      checked={isSelected}
                      onChange={() => setSelectedAddressId(addr.id)}
                      style={{ marginTop: "4px", width: "20px", height: "20px", cursor: "pointer" }}
                    />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <strong style={{ color: "#000", fontSize: "1rem", fontWeight: 900 }}>{addr.title}</strong>
                        {addr.isDefault && (
                          <span
                            style={{
                              background: "#000",
                              color: "#fff",
                              padding: "2px 6px",
                              fontSize: "0.7rem",
                              fontWeight: 900,
                              textTransform: "uppercase",
                            }}
                          >
                            DEFAULT
                          </span>
                        )}
                      </div>
                      <p style={{ color: "#000", fontSize: "0.88rem", lineHeight: 1.4, fontWeight: 700 }}>
                        {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                      </p>
                      
                      {/* Explicit Phone breakdown */}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginTop: "8px", fontSize: "0.82rem", fontWeight: 900, color: "#000" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", background: "#ffffff", border: "1px solid #000", padding: "2px 6px" }}>
                          <Phone size={14} /> {addr.phone || user.phone}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Payment Method Selection */}
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              padding: "2rem",
            }}
          >
            <h3 style={{ fontSize: "1.25rem", color: "#000", marginBottom: "1.5rem", fontWeight: 900, textTransform: "uppercase", display: "flex", alignItems: "center", gap: "8px" }}>
              <span>💳</span>
              <span>PAYMENT MODE</span>
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem", marginBottom: "1.5rem" }}>
              {/* Option 1: UPI */}
              <div
                onClick={() => setPaymentMode("upi")}
                style={{
                  padding: "1.1rem",
                  background: paymentMode === "upi" ? "var(--brutal-cyan)" : "#ffffff",
                  border: "3px solid #000000",
                  boxShadow: paymentMode === "upi" ? "5px 5px 0px #000" : "2px 2px 0px #000",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <Smartphone size={24} color="#000" />
                  <div>
                    <strong style={{ color: "#000", fontSize: "0.95rem", display: "block", fontWeight: 900 }}>
                      INSTANT UPI / QR / PHONEPE / GPAY
                    </strong>
                    <span style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>ZERO EXTRA GATEWAY CHARGES</span>
                  </div>
                </div>
                <span style={{ background: "var(--brutal-green)", border: "1.5px solid #000", padding: "2px 8px", fontSize: "0.75rem", fontWeight: 900 }}>
                  FASTEST
                </span>
              </div>

              {/* Option 2: Cards */}
              <div
                onClick={() => setPaymentMode("card")}
                style={{
                  padding: "1.1rem",
                  background: paymentMode === "card" ? "var(--brutal-cyan)" : "#ffffff",
                  border: "3px solid #000000",
                  boxShadow: paymentMode === "card" ? "5px 5px 0px #000" : "2px 2px 0px #000",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <CreditCard size={24} color="#000" />
                <div>
                  <strong style={{ color: "#000", fontSize: "0.95rem", display: "block", fontWeight: 900 }}>
                    CREDIT / DEBIT CARDS / NET BANKING
                  </strong>
                  <span style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>VISA, MASTERCARD, RUPAY, AMEX</span>
                </div>
              </div>

              {/* Option 3: COD */}
              <div
                onClick={() => setPaymentMode("cod")}
                style={{
                  padding: "1.1rem",
                  background: paymentMode === "cod" ? "var(--brutal-cyan)" : "#ffffff",
                  border: "3px solid #000000",
                  boxShadow: paymentMode === "cod" ? "5px 5px 0px #000" : "2px 2px 0px #000",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                }}
              >
                <Banknote size={24} color="#000" />
                <div>
                  <strong style={{ color: "#000", fontSize: "0.95rem", display: "block", fontWeight: 900 }}>
                    CASH ON DELIVERY (COD)
                  </strong>
                  <span style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>PAY AT DOORSTEP UPON ARRIVAL</span>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={isProcessing}
              className="btn-emerald"
              style={{
                width: "100%",
                padding: "1.1rem",
                fontSize: "1.1rem",
                justifyContent: "center",
              }}
            >
              {isProcessing ? "PROCESSING ORDER DISPATCH..." : `CONFIRM ORDER (₹${cartTotal.toLocaleString("en-IN")}) →`}
            </button>
          </div>
        </form>

        {/* Right Summary */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              padding: "2rem",
            }}
          >
            <h3 style={{ fontSize: "1.25rem", color: "#000", marginBottom: "1.25rem", fontWeight: 900, textTransform: "uppercase" }}>
              ORDER ITEMS ({cart.length})
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "1.5rem" }}>
              {cart.map((item, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1.5px dashed #000", paddingBottom: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <img src={item.product.img} alt={item.product.name} style={{ width: "42px", height: "42px", border: "1.5px solid #000", objectFit: "cover" }} />
                    <div>
                      <div style={{ fontSize: "0.88rem", fontWeight: 900, color: "#000" }}>{item.product.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "#525252", fontWeight: 800 }}>QTY: {item.quantity}</div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 900, color: "#000", fontSize: "0.95rem" }}>
                    ₹{(item.product.price * item.quantity).toLocaleString("en-IN")}
                  </div>
                </div>
              ))}
            </div>

            {/* Total Math */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "0.92rem", fontWeight: 900 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>SUBTOTAL</span>
                <span>₹{cartSubtotal.toLocaleString("en-IN")}</span>
              </div>
              {discountAmount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between", color: "#00e575" }}>
                  <span>DISCOUNT</span>
                  <span>-₹{discountAmount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>SHIPPING</span>
                <span>{shippingCost === 0 ? "FREE" : `₹${shippingCost}`}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.3rem", borderTop: "3px solid #000", paddingTop: "10px", marginTop: "6px" }}>
                <span>TOTAL</span>
                <span>₹{cartTotal.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL TO ADD NEW ADDRESS (WITH EMAIL FIELD) */}
      {showAddressModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.65)",
            display: "grid",
            placeItems: "center",
            padding: "1.5rem",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              border: "4px solid #000000",
              boxShadow: "8px 8px 0px #000000",
              maxWidth: "520px",
              width: "100%",
              padding: "2rem",
            }}
          >
            <h3 style={{ fontSize: "1.3rem", fontWeight: 900, textTransform: "uppercase", marginBottom: "1.2rem", color: "#000" }}>
              ADD DELIVERY ADDRESS
            </h3>
            <form onSubmit={handleAddNewAddress} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label style={{ fontSize: "0.8rem", fontWeight: 900, textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                  Address Label
                </label>
                <select
                  value={labelType}
                  onChange={(e) => setLabelType(e.target.value)}
                  style={{ width: "100%", marginBottom: labelType === "Other" ? "8px" : "0px" }}
                >
                  <option value="Home">Home</option>
                  <option value="Office">Office</option>
                  <option value="Other">Other</option>
                </select>

                {labelType === "Other" && (
                  <input
                    type="text"
                    placeholder="ENTER CUSTOM LABEL (OPTIONAL, E.G. WAREHOUSE, HOSTEL)"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    style={{ width: "100%", marginTop: "6px" }}
                  />
                )}
              </div>

              <div>
                <label style={{ fontSize: "0.8rem", fontWeight: 900, textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  placeholder="House/Flat No., Road, Landmark"
                  value={newAddr.address}
                  onChange={(e) => setNewAddr({ ...newAddr, address: e.target.value })}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div>
                  <label style={{ fontSize: "0.8rem", fontWeight: 900, textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddr.city}
                    onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                    style={{ width: "100%" }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: "0.8rem", fontWeight: 900, textTransform: "uppercase", display: "block", marginBottom: "4px" }}>
                    Pincode
                  </label>
                  <input
                    type="text"
                    required
                    value={newAddr.pincode}
                    onChange={(e) => setNewAddr({ ...newAddr, pincode: e.target.value })}
                    style={{ width: "100%" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", gap: "1rem", marginTop: "0.8rem" }}>
                <button type="submit" className="btn-primary" style={{ flex: 1 }}>
                  SAVE ADDRESS
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddressModal(false)}
                  style={{ flex: 1 }}
                >
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
