// src/pages/ProfilePage.jsx
import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { INDIAN_STATES } from "../data/storeData";
import { User, Phone, Mail, MapPin, Plus, Check, Edit3, X, LogIn, LogOut, Home, Briefcase, Tag } from "lucide-react";

export default function ProfilePage() {
  const { user } = useStore();

  if (!user) {
    return (
      <div className="animate-fade-in" style={{ maxWidth: "600px", margin: "5rem auto", padding: "3rem 2rem", textAlign: "center" }}>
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
          <User size={36} />
        </div>
        <h2 style={{ color: "#fff", marginBottom: "0.75rem", fontSize: "1.8rem" }}>Login to View My Profile</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "2rem", fontSize: "0.95rem" }}>
          Login with your mobile number to view and manage your profile details, addresses, and order history.
        </p>
        <Link to="/login?redirect=/profile" className="btn-primary" style={{ padding: "0.8rem 2rem", fontSize: "1rem" }}>
          <LogIn size={18} /> Login with Mobile
        </Link>
      </div>
    );
  }

  return <ProfileContent />;
}

function ProfileContent() {
  const { user, setUser, logout, showToast } = useStore();

  // Profile Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [email, setEmail] = useState(user.email || "");
  const [avatar, setAvatar] = useState(
    user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80"
  );
  const fileInputRef = React.useRef(null);

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showToast("Image size must be less than 5MB");
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        const newAvatarUrl = uploadEvent.target?.result;
        if (newAvatarUrl) {
          // Preview image during edit mode; actual user update happens when Save is clicked
          setAvatar(newAvatarUrl);
          showToast("Photo selected! Click 'Save' to apply changes. ✨");
        }
      };
      reader.readAsDataURL(file);
    }
  };


  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null); // null if adding new, or addr.id if editing
  const [addressType, setAddressType] = useState("Home"); // "Home" | "Office" | "Others"
  const [customOtherNote, setCustomOtherNote] = useState("");
  const [newAddr, setNewAddr] = useState({
    recipientName: user.name || "",
    phone: user.phone || "",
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
      recipientName: user.name || "",
      phone: user.phone || "",
      address: "",
      city: "",
      state: "",
      pincode: ""
    });
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr) => {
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
      recipientName: addr.recipientName || user.name || "",
      phone: addr.phone || user.phone || "",
      address: addr.address || "",
      city: addr.city || "",
      state: addr.state || "",
      pincode: addr.pincode || ""
    });
    setShowAddressModal(true);
  };

  useEffect(() => {
    if (user && !newAddr.recipientName) {
      setNewAddr((prev) => ({
        ...prev,
        recipientName: user.name || "",
        phone: user.phone || ""
      }));
    }
  }, [user]);

  // Lock background scroll when Address Modal is open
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

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      alert("Name cannot be empty.");
      return;
    }
    setUser({
      ...user,
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      avatar,
      isProfileComplete: true
    });
    setIsEditing(false);
    showToast("Profile updated successfully! ✨");
  };

  const handleCancelEdit = () => {
    setName(user.name || "");
    setPhone(user.phone || "");
    setEmail(user.email || "");
    setAvatar(user.avatar || "");
    setIsEditing(false);
  };

  const handleAddAddress = (e) => {
    e.preventDefault();
    if (!newAddr.address || !newAddr.city || !newAddr.pincode) {
      alert("Please fill in address, city, and pincode.");
      return;
    }

    let finalTitle = addressType;
    if (addressType === "Others" && customOtherNote.trim()) {
      finalTitle = `Other (${customOtherNote.trim()})`;
    } else if (addressType === "Others") {
      finalTitle = "Other";
    }

    const currentAddrs = user.addresses || [];
    let updatedAddresses;

    if (editingAddressId) {
      // Update existing address
      updatedAddresses = currentAddrs.map((a) => {
        if (a.id === editingAddressId) {
          return {
            ...a,
            title: finalTitle,
            addressType,
            customNote: customOtherNote.trim(),
            ...newAddr
          };
        }
        return a;
      });
      showToast("Address updated successfully! ✨");
    } else {
      // Add new address
      updatedAddresses = [
        ...currentAddrs,
        {
          id: `addr-${Date.now()}`,
          isDefault: currentAddrs.length === 0,
          title: finalTitle,
          addressType,
          customNote: customOtherNote.trim(),
          ...newAddr
        }
      ];
      showToast("New delivery address added! ✨");
    }

    if (updatedAddresses.length === 1) {
      updatedAddresses = updatedAddresses.map((a) => ({ ...a, isDefault: true }));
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

  const handleSetDefaultAddress = (id) => {
    const updated = (user.addresses || []).map((a) => ({
      ...a,
      isDefault: String(a.id) === String(id)
    }));
    setUser({ ...user, addresses: updated });
    showToast("Default address updated");
  };

  const handleDeleteAddress = (id) => {
    if ((user.addresses || []).length <= 1) {
      alert("You must keep at least one delivery address.");
      return;
    }
    let updated = (user.addresses || []).filter((a) => a.id !== id);
    if (updated.length === 1 || !updated.some((a) => a.isDefault)) {
      updated = updated.map((a, idx) => (idx === 0 ? { ...a, isDefault: true } : a));
    }
    setUser({ ...user, addresses: updated });
    showToast("Address removed");
  };

  return (
    <div className="animate-fade-in page-wrap" style={{ maxWidth: "1140px" }}>
      {/* Page Title & Breadcrumb */}
      <div style={{ marginBottom: "2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h1 style={{ fontSize: "2.2rem", color: "#fff", marginBottom: "0.25rem" }}>My Profile</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.92rem", margin: 0 }}>
            Manage your personal profile details, photo, and saved shipping addresses.
          </p>
        </div>

        <button
          type="button"
          onClick={logout}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "0.55rem 1.1rem",
            borderRadius: "10px",
            background: "rgba(244, 63, 94, 0.15)",
            border: "1px solid rgba(244, 63, 94, 0.35)",
            color: "#fb7185",
            fontSize: "0.85rem",
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          <LogOut size={16} /> Logout
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start"
        }}
      >
        {/* LEFT CARD: My Profile Details (Photo, Name, Phone, Email with Edit Toggle) */}
        <div className="glass-panel" style={{ borderRadius: "22px", padding: "2.25rem" }}>
          {/* Header with Title and Edit / Save Buttons */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.75rem" }}>
            <h3 style={{ fontSize: "1.25rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
              <User size={19} color="#a78bfa" /> Profile Details
            </h3>

            {!isEditing ? (
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0.45rem 0.95rem",
                  borderRadius: "8px",
                  background: "rgba(139, 92, 246, 0.15)",
                  border: "1px solid rgba(139, 92, 246, 0.35)",
                  color: "#a78bfa",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
              >
                <Edit3 size={15} />
                <span>Edit</span>
              </button>
            ) : (
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "0.4rem 0.75rem",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.05)",
                    border: "1px solid var(--border)",
                    color: "var(--text-muted)",
                    fontSize: "0.82rem",
                    cursor: "pointer"
                  }}
                >
                  <X size={14} /> Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  className="btn-emerald"
                  style={{
                    padding: "0.4rem 0.9rem",
                    fontSize: "0.82rem",
                    borderRadius: "8px",
                    cursor: "pointer"
                  }}
                >
                  <Check size={14} /> Save
                </button>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveProfile} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            {/* 1. Photo Section */}
            <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", paddingBottom: "1.25rem", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
              <div style={{ position: "relative", width: "84px", height: "84px" }}>
                <img
                  src={avatar}
                  alt={name || "User Avatar"}
                  style={{
                    width: "84px",
                    height: "84px",
                    borderRadius: "50%",
                    objectFit: "cover",
                    border: "3px solid #a78bfa",
                    boxShadow: "0 0 20px rgba(139, 92, 246, 0.4)",
                    display: "block"
                  }}
                />
                {/* Plus Icon Overlay Button for Changing Profile Picture (Visible ONLY when Edit is clicked) */}
                {isEditing && (
                  <>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleImageUpload}
                      accept="image/*"
                      style={{ display: "none" }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      title="Upload new profile picture"
                      style={{
                        position: "absolute",
                        bottom: "-2px",
                        right: "-2px",
                        width: "30px",
                        height: "30px",
                        borderRadius: "50%",
                        background: "linear-gradient(135deg, #8b5cf6, #6366f1)",
                        border: "2px solid #0f1424",
                        color: "#ffffff",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        cursor: "pointer",
                        boxShadow: "0 2px 8px rgba(0, 0, 0, 0.4)",
                        transition: "transform 0.15s ease, background 0.15s ease",
                        animation: "popIn 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.12)")}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                    >
                      <Plus size={18} strokeWidth={2.8} />
                    </button>
                  </>
                )}
              </div>

              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "1rem", fontWeight: 700, color: "#fff", marginBottom: "4px" }}>
                  {name || "User"}
                </div>
                <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                  {phone ? `+91 ${phone}` : "Profile Picture"}
                </div>
              </div>
            </div>

            {/* 2. Full Name */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem", fontWeight: 600 }}>
                Full Name
              </label>
              {isEditing ? (
                <div style={{ position: "relative" }}>
                  <User size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter full name"
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem 0.75rem 2.5rem",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.06)",
                      border: "1.5px solid var(--accent-purple-light)",
                      color: "#fff",
                      fontSize: "0.95rem",
                      outline: "none"
                    }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <User size={16} color="#a78bfa" />
                  <span>{user.name || "Customer"}</span>
                </div>
              )}
            </div>

            {/* 3. Phone Number */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem", fontWeight: 600 }}>
                Mobile Number
              </label>
              {isEditing ? (
                <div style={{ position: "relative" }}>
                  <Phone size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter mobile number"
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem 0.75rem 2.5rem",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.06)",
                      border: "1.5px solid var(--accent-purple-light)",
                      color: "#fff",
                      fontSize: "0.95rem",
                      outline: "none"
                    }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <Phone size={16} color="#34d399" />
                  <span>{user.phone || "Not provided"}</span>
                </div>
              )}
            </div>

            {/* 4. Email Address */}
            <div>
              <label style={{ display: "block", fontSize: "0.82rem", color: "var(--text-secondary)", marginBottom: "0.4rem", fontWeight: 600 }}>
                Email Address
              </label>
              {isEditing ? (
                <div style={{ position: "relative" }}>
                  <Mail size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    style={{
                      width: "100%",
                      padding: "0.75rem 1rem 0.75rem 2.5rem",
                      borderRadius: "10px",
                      background: "rgba(255, 255, 255, 0.06)",
                      border: "1.5px solid var(--accent-purple-light)",
                      color: "#fff",
                      fontSize: "0.95rem",
                      outline: "none"
                    }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    padding: "0.75rem 1rem",
                    borderRadius: "10px",
                    background: "rgba(255, 255, 255, 0.03)",
                    border: "1px solid var(--border)",
                    color: "#fff",
                    fontSize: "0.95rem",
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <Mail size={16} color="#38bdf8" />
                  <span>{user.email || "No email added"}</span>
                </div>
              )}
            </div>
          </form>
        </div>

        {/* RIGHT CARD: Saved Delivery Addresses */}
        <div className="glass-panel" style={{ borderRadius: "22px", padding: "2.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
            <h3 style={{ fontSize: "1.25rem", color: "#fff", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
              <MapPin size={19} color="#34d399" /> Delivery Addresses
            </h3>
            <button
              type="button"
              onClick={handleOpenAddAddress}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                padding: "0.45rem 0.95rem",
                borderRadius: "8px",
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.35)",
                fontSize: "0.85rem",
                color: "#34d399",
                cursor: "pointer",
                fontWeight: 700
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
                  padding: "1.25rem",
                  borderRadius: "14px",
                  background: addr.isDefault ? "rgba(139, 92, 246, 0.1)" : "rgba(255, 255, 255, 0.03)",
                  border: addr.isDefault ? "1px solid var(--accent-purple-light)" : "1px solid var(--border)"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.5rem" }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "0.95rem" }}>
                        {addr.title?.toLowerCase().includes("office") ? "🏢" : addr.title?.toLowerCase().includes("other") ? "🏷️" : "🏠"}
                      </span>
                      <strong style={{ color: "#fff", fontSize: "0.95rem" }}>{addr.title}</strong>
                      {addr.isDefault && <span className="badge badge-purple">Default</span>}
                    </div>
                    {/* Saved Recipient Name */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "#38bdf8" }}>
                        👤 {addr.recipientName || user.name || "Recipient"}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <button
                      type="button"
                      onClick={() => handleOpenEditAddress(addr)}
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
                        gap: "4px"
                      }}
                    >
                      <Edit3 size={12} /> Edit
                    </button>
                    {!addr.isDefault && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr.id)}
                        style={{ fontSize: "0.78rem", color: "#34d399", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      style={{ fontSize: "0.78rem", color: "#f87171", background: "none", border: "none", cursor: "pointer", fontWeight: 600 }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
                <p style={{ color: "var(--text-secondary)", fontSize: "0.88rem", lineHeight: 1.4, margin: "0.25rem 0" }}>
                  {addr.address}, {addr.city}, {addr.state} - {addr.pincode}
                </p>
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: "4px" }}>
                  <span>📞 Contact: {addr.phone || user.phone}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add Address Modal with Home / Office / Others Tabs */}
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
                  {editingAddressId ? "Update Address" : "Save Address"}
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
    </div>
  );
}
