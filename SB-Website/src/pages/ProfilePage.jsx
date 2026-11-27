// src/pages/ProfilePage.jsx
import React, { useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { User, Mail, Phone, MapPin, Plus, Check, ShieldCheck, Edit3, Trash2, Camera, Save, X, LogIn } from "lucide-react";

export default function ProfilePage() {
  const { user, setUser, logout, showToast } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80");
  const [isAvatarDirty, setIsAvatarDirty] = useState(false);

  // Toggle Edit mode for Personal Information
  const [isEditingInfo, setIsEditingInfo] = useState(false);

  const fileInputRef = useRef(null);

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

  // If user is guest/null, render Guest View with 1-click Login
  if (!user) {
    return (
      <div style={{ maxWidth: "600px", margin: "5rem auto 6rem", padding: "0 1.5rem" }}>
        <div
          style={{
            background: "#ffffff",
            border: "4px solid #000000",
            boxShadow: "8px 8px 0px #000000",
            padding: "3rem 2rem",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: "72px",
              height: "72px",
              background: "var(--brutal-yellow)",
              border: "3px solid #000",
              boxShadow: "4px 4px 0px #000",
              display: "grid",
              placeItems: "center",
              margin: "0 auto 1.5rem",
            }}
          >
            <User size={36} color="#000" />
          </div>
          <h2 style={{ fontSize: "1.8rem", color: "#000", fontWeight: 900, textTransform: "uppercase", marginBottom: "0.5rem" }}>
            YOU ARE IN GUEST MODE
          </h2>
          <p style={{ color: "#404040", fontWeight: 700, marginBottom: "2rem", lineHeight: 1.5 }}>
            Sign in with your mobile number to view your delivery addresses, past orders, and manage profile preferences.
          </p>
          <Link
            to="/login?redirect=/profile"
            className="btn-primary"
            style={{ padding: "0.9rem 2rem", fontSize: "1rem" }}
          >
            <LogIn size={18} /> SIGN IN WITH PHONE NUMBER
          </Link>
        </div>
      </div>
    );
  }

  // Handle local image file upload directly from the avatar
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("Image must be smaller than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
        setIsAvatarDirty(true);
      };
      reader.readAsDataURL(file);
    }
  };

  // Save Avatar Directly
  const handleSaveAvatar = () => {
    setUser({ ...user, avatar: avatarPreview });
    setIsAvatarDirty(false);
    showToast("Profile picture updated & saved! 📸");
  };

  const handleCancelAvatar = () => {
    setAvatarPreview(user.avatar);
    setIsAvatarDirty(false);
  };

  // Save Personal Information form
  const handleSaveInfo = (e) => {
    e.preventDefault();
    setUser({ ...user, name, email, phone });
    setIsEditingInfo(false);
    showToast("Personal Information saved successfully! ✨");
  };

  // Cancel Personal Information edit
  const handleCancelInfo = () => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setIsEditingInfo(false);
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddr.address || !newAddr.city || !newAddr.pincode) {
      alert("Please fill in address, city, and pincode.");
      return;
    }

    const resolvedTitle = labelType === "Other"
      ? (customLabel.trim() || "Other")
      : labelType;

    const updatedAddresses = [
      ...(user.addresses || []),
      {
        id: `addr-${Date.now()}`,
        isDefault: (user.addresses || []).length === 0,
        ...newAddr,
        title: resolvedTitle
      }
    ];
    setUser({ ...user, addresses: updatedAddresses });
    setShowAddressModal(false);
    setLabelType("Home");
    setCustomLabel("");
    setNewAddr({ title: "Home", address: "", city: "", state: "", pincode: "", phone: user.phone });
    showToast("New delivery address added!");
  };

  const handleSetDefaultAddress = (id) => {
    const updated = (user.addresses || []).map((a) => ({
      ...a,
      isDefault: a.id === id
    }));
    setUser({ ...user, addresses: updated });
    showToast("Default address updated");
  };

  const handleDeleteAddress = (id) => {
    if ((user.addresses || []).length <= 1) {
      alert("You must keep at least one delivery address.");
      return;
    }
    const updated = (user.addresses || []).filter((a) => a.id !== id);
    setUser({ ...user, addresses: updated });
    showToast("Address removed");
  };

  return (
    <div style={{ maxWidth: "1200px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Header Profile Hero Card */}
      <div
        style={{
          background: "#ffffff",
          border: "4px solid #000000",
          boxShadow: "8px 8px 0px #000000",
          padding: "2rem",
          marginBottom: "2.5rem",
          display: "flex",
          alignItems: "center",
          gap: "2.5rem",
          flexWrap: "wrap",
        }}
      >
        {/* Profile Picture with Camera Upload Button */}
        <div style={{ position: "relative", display: "inline-block" }}>
          <img
            src={avatarPreview}
            alt={user.name}
            style={{
              width: "105px",
              height: "105px",
              border: "3px solid #000000",
              boxShadow: "5px 5px 0px #000000",
              objectFit: "cover",
              display: "block",
            }}
          />

          {/* Hidden File Input */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageChange}
            accept="image/*"
            style={{ display: "none" }}
          />

          {/* Upload Camera Trigger */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            style={{
              position: "absolute",
              bottom: "-8px",
              right: "-8px",
              background: "var(--brutal-yellow)",
              border: "2px solid #000000",
              boxShadow: "3px 3px 0px #000000",
              color: "#000000",
              width: "36px",
              height: "36px",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
            title="Upload photo"
          >
            <Camera size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* User Info Details */}
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "0.5rem", flexWrap: "wrap" }}>
            <h1 style={{ fontSize: "2rem", color: "#000000", fontWeight: 900, textTransform: "uppercase" }}>
              {user.name}
            </h1>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                background: "var(--brutal-green)",
                color: "#000000",
                border: "2px solid #000000",
                boxShadow: "3px 3px 0px #000000",
                padding: "4px 10px",
                fontSize: "0.78rem",
                fontWeight: 900,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              <ShieldCheck size={16} strokeWidth={3} color="#000" />
              <span>VERIFIED CUSTOMER</span>
            </span>
          </div>

          <div style={{ display: "flex", gap: "1.5rem", fontSize: "0.9rem", fontWeight: 800, flexWrap: "wrap", marginBottom: isAvatarDirty ? "0.8rem" : "0" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "#000" }}>
              <Mail size={16} color="#000" /> {user.email}
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "#000" }}>
              <Phone size={16} color="#000" /> {user.phone}
            </span>
          </div>

          {/* Conditional Picture Save Bar */}
          {isAvatarDirty && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "10px",
                background: "var(--brutal-yellow)",
                border: "2px solid #000000",
                boxShadow: "3px 3px 0px #000000",
                padding: "6px 12px",
              }}
            >
              <span style={{ fontSize: "0.8rem", fontWeight: 900 }}>NEW PHOTO READY:</span>
              <button
                type="button"
                onClick={handleSaveAvatar}
                className="btn-emerald"
                style={{
                  padding: "0.35rem 0.85rem",
                  fontSize: "0.78rem",
                  boxShadow: "2px 2px 0px #000",
                }}
              >
                <Save size={14} /> SAVE PHOTO
              </button>
              <button
                type="button"
                onClick={handleCancelAvatar}
                style={{
                  background: "#ffffff",
                  border: "2px solid #000",
                  padding: "0.35rem 0.75rem",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  cursor: "pointer",
                }}
              >
                CANCEL
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "2.5rem" }}>
        {/* Personal Information Box with View / Edit Mode Toggle */}
        <div
          style={{
            background: "#ffffff",
            border: "3px solid #000000",
            boxShadow: "6px 6px 0px #000000",
            padding: "2rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h3
              style={{
                fontSize: "1.25rem",
                color: "#000",
                fontWeight: 900,
                textTransform: "uppercase",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <Edit3 size={20} color="#000" />
              <span>Personal Information</span>
            </h3>

            {/* Top Right Edit Button */}
            {!isEditingInfo && (
              <button
                type="button"
                onClick={() => setIsEditingInfo(true)}
                style={{
                  background: "var(--brutal-cyan)",
                  border: "2px solid #000000",
                  boxShadow: "3px 3px 0px #000000",
                  color: "#000",
                  padding: "0.45rem 0.95rem",
                  fontSize: "0.82rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  cursor: "pointer",
                }}
              >
                <Edit3 size={15} /> EDIT
              </button>
            )}
          </div>

          {/* VIEW MODE (When not editing) */}
          {!isEditingInfo ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
              <div style={{ borderBottom: "2px dashed #000", paddingBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 900, color: "#525252", textTransform: "uppercase", display: "block" }}>
                  FULL NAME
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "#000000" }}>
                  {user.name}
                </span>
              </div>

              <div style={{ borderBottom: "2px dashed #000", paddingBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 900, color: "#525252", textTransform: "uppercase", display: "block" }}>
                  EMAIL ADDRESS
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "#000000" }}>
                  {user.email}
                </span>
              </div>

              <div style={{ borderBottom: "2px dashed #000", paddingBottom: "0.75rem" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 900, color: "#525252", textTransform: "uppercase", display: "block" }}>
                  PHONE NUMBER
                </span>
                <span style={{ fontSize: "1.1rem", fontWeight: 900, color: "#000000" }}>
                  {user.phone}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsEditingInfo(true)}
                className="btn-primary"
                style={{
                  marginTop: "0.8rem",
                  background: "var(--brutal-yellow)",
                  width: "100%",
                }}
              >
                <Edit3 size={16} /> EDIT PERSONAL INFORMATION
              </button>
            </div>
          ) : (
            /* EDIT MODE (Form with exact SAVE button) */
            <form onSubmit={handleSaveInfo} style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
              <div>
                <label
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    color: "#000",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Full Name
                </label>
                <input
                  type="text"
                  value={name}
                  required
                  onChange={(e) => setName(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    color: "#000",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  required
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>

              <div>
                <label
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    color: "#000",
                    display: "block",
                    marginBottom: "6px",
                  }}
                >
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  required
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", marginTop: "0.6rem" }}>
                <button
                  type="submit"
                  className="btn-primary"
                  style={{
                    flex: 1,
                    background: "var(--brutal-cyan)",
                    gap: "8px",
                  }}
                >
                  <Save size={18} /> SAVE
                </button>
                <button
                  type="button"
                  onClick={handleCancelInfo}
                  className="btn-secondary"
                  style={{
                    flex: 1,
                    gap: "8px",
                  }}
                >
                  <X size={18} /> CANCEL
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Saved Delivery Addresses */}
        <div
          style={{
            background: "#ffffff",
            border: "3px solid #000000",
            boxShadow: "6px 6px 0px #000000",
            padding: "2rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h3
              style={{
                fontSize: "1.25rem",
                color: "#000",
                fontWeight: 900,
                textTransform: "uppercase",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <MapPin size={20} color="#000" />
              <span>Saved Addresses</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowAddressModal(true)}
              style={{
                background: "var(--brutal-yellow)",
                border: "2px solid #000000",
                boxShadow: "3px 3px 0px #000000",
                color: "#000",
                padding: "0.45rem 0.9rem",
                fontSize: "0.82rem",
                fontWeight: 900,
                textTransform: "uppercase",
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                cursor: "pointer",
              }}
            >
              <Plus size={16} /> Add New
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {(user.addresses || []).map((addr) => (
              <div
                key={addr.id}
                style={{
                  padding: "1.1rem",
                  background: addr.isDefault ? "var(--brutal-yellow)" : "#ffffff",
                  border: "2px solid #000000",
                  boxShadow: "4px 4px 0px #000000",
                  position: "relative",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <strong style={{ color: "#000", fontSize: "1rem", fontWeight: 900 }}>{addr.title}</strong>
                    {addr.isDefault && (
                      <span
                        style={{
                          background: "#000000",
                          color: "#ffffff",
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
                  <div style={{ display: "flex", gap: "10px", fontSize: "0.8rem", fontWeight: 900 }}>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        style={{ color: "#000", textDecoration: "underline", cursor: "pointer" }}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      style={{ color: "#b91c1c", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "2px" }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>

                <p style={{ color: "#000", fontSize: "0.88rem", lineHeight: 1.4, fontWeight: 700 }}>
                  {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                </p>

                {/* Explicit Address Phone */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "8px", fontSize: "0.8rem", fontWeight: 900 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", background: "#ffffff", border: "1px solid #000", padding: "1px 6px" }}>
                    <Phone size={12} /> {addr.phone || user.phone}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal for adding new address */}
      {showAddressModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.6)",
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
              maxWidth: "500px",
              width: "100%",
              padding: "2rem",
            }}
          >
            <h3 style={{ fontSize: "1.3rem", fontWeight: 900, textTransform: "uppercase", marginBottom: "1.2rem", color: "#000" }}>
              Add New Delivery Address
            </h3>
            <form onSubmit={handleAddAddress} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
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
                  Save Address
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setShowAddressModal(false)}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
