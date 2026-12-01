// src/pages/ContactQueriesPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import { MessageSquare, Send, CheckCircle, User, Mail, Phone, Lock, ChevronRight, X, Clock, LogIn, Paperclip } from "lucide-react";
import { readFilesAsAttachments } from "../utils/attachments";

const formatQueryDisplayId = (id) => {
  if (!id) return "";
  return id.startsWith("#") ? id : "#" + id;
};

const getStatusBadgeStyle = (status) => {
  if (status === "Resolved") {
    return {
      background: "rgba(16, 185, 129, 0.16)",
      color: "#6ee7b7",
      border: "1px solid rgba(16, 185, 129, 0.35)",
    };
  }
  if (status === "In Progress" || status === "Replied by Admin") {
    return {
      background: "rgba(251, 191, 36, 0.16)",
      color: "#fde68a",
      border: "1px solid rgba(251, 191, 36, 0.35)",
    };
  }
  return {
    background: "rgba(248, 113, 113, 0.16)",
    color: "#fca5a5",
    border: "1px solid rgba(248, 113, 113, 0.35)",
  };
};

export default function ContactQueriesPage() {
  const navigate = useNavigate();
  const { queries, submitQuery, replyToQuery, user } = useStore();
  const [showRegisteredPopup, setShowRegisteredPopup] = useState(false);

  const [name, setName] = useState(user?.name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [message, setMessage] = useState("");
  const [viewingTicketId, setViewingTicketId] = useState(null);
  const [userFollowUpText, setUserFollowUpText] = useState("");
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Keep viewing ticket synced dynamically with store queries
  const viewingTicket = queries.find((q) => q.id === viewingTicketId) || null;
  const chatContainerRef = useRef(null);
  const [formAttachments, setFormAttachments] = useState([]);
  const formFileInputRef = useRef(null);

  const handleFormFileChange = async (e) => {
    const newFiles = await readFilesAsAttachments(e.target.files);
    if (newFiles.length > 0) {
      setFormAttachments((prev) => [...prev, ...newFiles]);
    }
    e.target.value = "";
  };

  useEffect(() => {
    if (viewingTicketId && chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [viewingTicketId, viewingTicket?.messages?.length]);

  // Sync if user logs in, updates profile, or logs out
  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
    } else {
      setName("");
      setEmail("");
      setPhone("");
    }
  }, [user]);

  // Lock background scroll when modal popup is open
  useEffect(() => {
    if (viewingTicket) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [viewingTicket]);

  const isUserLoggedIn = Boolean(user);

  // Format phone number with +91 if 10 digits
  const formatPhoneWithCode = (rawPhone) => {
    if (!rawPhone) return "";
    const cleanDigits = String(rawPhone).replace(/\D/g, "");
    if (cleanDigits.length === 10) {
      return `+91 ${cleanDigits}`;
    }
    if (String(rawPhone).startsWith("+91")) {
      return rawPhone;
    }
    return `+91 ${cleanDigits}`;
  };

  const handleSendFollowUp = (e) => {
    e.preventDefault();
    if (!userFollowUpText.trim() || !viewingTicket) return;

    replyToQuery(viewingTicket.id, userFollowUpText.trim());
    setUserFollowUpText("");
  };

  // Email validation regex (standard format check)
  const isValidEmail = (emailStr) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailStr.trim());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    // If logged in, fetch verified user details directly without blocking guest validation
    let finalName = name.trim();
    let finalEmail = email.trim();
    let finalPhone = phone.trim();

    if (isUserLoggedIn) {
      finalName = user?.name || finalName || "Logged-in User";
      finalEmail = user?.email || finalEmail || "";
      finalPhone = user?.phone || finalPhone || "";
    } else {
      // Guest validations: Name, Email, and exact 10-digit Phone
      if (!finalName) {
        setErrorMsg("Please enter your name.");
        return;
      }

      if (!finalEmail || !isValidEmail(finalEmail)) {
        setErrorMsg("Please enter a valid email address (e.g. name@example.com).");
        return;
      }

      const digitsOnly = finalPhone.replace(/\D/g, "");
      if (digitsOnly.length !== 10) {
        setErrorMsg("Please enter a valid 10-digit phone number.");
        return;
      }

      // Check if this phone number is already registered in MySQL
      try {
        const check = await apiFetch(`/auth/check-phone?phone=${encodeURIComponent(digitsOnly)}`);
        if (check && check.registered) {
          setErrorMsg("This phone number is already registered. Please login to continue.");
          setShowRegisteredPopup(true);
          return;
        }
      } catch { }
    }

    if (!message.trim()) {
      setErrorMsg("Please describe the issue you are facing.");
      return;
    }

    const created = submitQuery({
      name: finalName,
      email: finalEmail,
      phone: finalPhone,
      message: message.trim(),
      attachments: formAttachments
    });

    // Clear text boxes after submission (for guest users, clear name, email, phone as well)
    setMessage("");
    setFormAttachments([]);
    if (!isUserLoggedIn) {
      setName("");
      setEmail("");
      setPhone("");
    }
    setErrorMsg("");
    setSubmittedSuccess(true);
    setTimeout(() => setSubmittedSuccess(false), 4000);
  };

  return (
    <div className="animate-fade-in page-wrap">
      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h1 style={{ fontSize: "2.3rem", color: "#fff", marginBottom: "0.3rem" }}>
          Contact Us &amp; Support
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          Have a question or facing an issue? Send us your message and our team will get back to you promptly.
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
        {/* Left Column: Contact Form */}
        <div className="glass-panel" style={{ borderRadius: "20px", padding: "2rem" }}>
          <h3 style={{ fontSize: "1.2rem", color: "#fff", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "8px" }}>
            <MessageSquare size={18} color="#a78bfa" />
            <span>Send Us a Message</span>
          </h3>

          {errorMsg && (
            <div
              style={{
                background: "rgba(239, 68, 68, 0.15)",
                border: "1px solid rgba(239, 68, 68, 0.35)",
                borderRadius: "12px",
                padding: "0.85rem 1rem",
                color: "#fca5a5",
                fontSize: "0.88rem",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "1.2rem"
              }}
            >
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {submittedSuccess && (
            <div
              style={{
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                borderRadius: "12px",
                padding: "0.85rem 1rem",
                color: "#34d399",
                fontSize: "0.9rem",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "1.2rem"
              }}
            >
              <CheckCircle size={18} />
              <span>Your message has been sent successfully! Our team will contact you soon.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
            {/* Name Field */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <User size={14} color="#a78bfa" /> Name
                </label>
                {isUserLoggedIn && (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Lock size={11} /> Auto-filled from profile
                  </span>
                )}
              </div>
              <input
                type="text"
                required
                readOnly={isUserLoggedIn}
                disabled={isUserLoggedIn}
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: isUserLoggedIn ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.05)",
                  border: isUserLoggedIn ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid var(--border)",
                  color: isUserLoggedIn ? "#94a3b8" : "#fff",
                  outline: "none",
                  cursor: isUserLoggedIn ? "not-allowed" : "text"
                }}
              />
            </div>

            {/* Email Field */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Mail size={14} color="#a78bfa" /> Email Address
                </label>
                {isUserLoggedIn && (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Lock size={11} /> Auto-filled from profile
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                readOnly={isUserLoggedIn}
                disabled={isUserLoggedIn}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => {
                  setErrorMsg("");
                  setEmail(e.target.value);
                }}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: isUserLoggedIn ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.05)",
                  border: isUserLoggedIn ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid var(--border)",
                  color: isUserLoggedIn ? "#94a3b8" : "#fff",
                  outline: "none",
                  cursor: isUserLoggedIn ? "not-allowed" : "text"
                }}
              />
            </div>

            {/* Phone Field */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Phone size={14} color="#a78bfa" /> Phone Number
                </label>
                {isUserLoggedIn && (
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Lock size={11} /> Auto-filled from profile
                  </span>
                )}
              </div>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                readOnly={isUserLoggedIn}
                disabled={isUserLoggedIn}
                placeholder="Enter your phone number"
                value={phone}
                onKeyDown={(e) => {
                  // Prevent typing any alphabets or non-numeric symbols directly
                  if (
                    !isUserLoggedIn &&
                    !["Backspace", "Delete", "ArrowLeft", "ArrowRight", "Tab"].includes(e.key) &&
                    !/^\d$/.test(e.key)
                  ) {
                    e.preventDefault();
                  }
                }}
                onChange={(e) => {
                  setErrorMsg("");
                  // Filter out any non-numeric characters and cap at 10 digits
                  const numericVal = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setPhone(numericVal);
                }}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: isUserLoggedIn ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.05)",
                  border: isUserLoggedIn ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid var(--border)",
                  color: isUserLoggedIn ? "#94a3b8" : "#fff",
                  outline: "none",
                  cursor: isUserLoggedIn ? "not-allowed" : "text"
                }}
              />
            </div>

            {/* Message Field */}
            <div>
              <label style={{ fontSize: "0.85rem", color: "var(--text-secondary)", display: "block", marginBottom: "6px" }}>
                Message &amp; Issue Description
              </label>
              <textarea
                rows={5}
                required
                placeholder="Describe the issue you are facing or question you have in detail..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid var(--border)",
                  color: "#fff",
                  outline: "none",
                  resize: "vertical"
                }}
              />
            </div>

            <div>
              <input
                ref={formFileInputRef}
                type="file"
                multiple
                accept="image/*,video/*,application/pdf,.pdf"
                onChange={handleFormFileChange}
                style={{ display: "none" }}
              />
              <button
                type="button"
                onClick={() => formFileInputRef.current?.click()}
                style={{
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "#cbd5e1",
                  padding: "0.55rem 0.9rem",
                  borderRadius: "8px",
                  fontSize: "0.82rem",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Paperclip size={15} /> Attach Image, Video or PDF
              </button>
              {formAttachments.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.6rem" }}>
                  {formAttachments.map((att, idx) => (
                    <span
                      key={idx}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "4px 9px",
                        borderRadius: "6px",
                        background: "rgba(139, 92, 246, 0.18)",
                        border: "1px solid rgba(139, 92, 246, 0.35)",
                        color: "#e2e8f0",
                        fontSize: "0.76rem",
                      }}
                    >
                      {att.name}
                      <button
                        type="button"
                        onClick={() => setFormAttachments((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", padding: 0, display: "flex" }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary" style={{ padding: "0.85rem", marginTop: "0.5rem" }}>
              <Send size={16} /> Send Message
            </button>
          </form>
        </div>

        {/* Right Column: Existing Tickets & Responses */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <h3 style={{ fontSize: "1.2rem", color: "#fff", margin: 0 }}>
            Your Support History{queries.length > 0 ? ` (${queries.length})` : ""}
          </h3>

          {queries.length === 0 ? (
            <div
              className="glass-card"
              style={{
                padding: "2rem",
                borderRadius: "18px",
                textAlign: "center",
                color: "var(--text-muted)"
              }}
            >
              <MessageSquare size={36} color="var(--accent-purple-light)" style={{ margin: "0 auto 12px", opacity: 0.7 }} />
              <p style={{ fontSize: "0.95rem", color: "#cbd5e1" }}>No inquiries or issues submitted yet.</p>
              <p style={{ fontSize: "0.82rem", marginTop: "4px" }}>Fill out the form on the left to reach our customer support team.</p>
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "0.9rem",
                maxHeight: "560px",
                overflowY: "auto",
                padding: "6px 6px 6px 2px"
              }}
            >
              {queries.map((q) => {
                const isResolved = q.status === "Resolved";
                const firstMessage = q.messages?.[0]?.text || q.subject || "";

                return (
                  <div
                    key={q.id}
                    style={{
                      padding: "1rem 1.25rem",
                      borderRadius: "14px",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--border)",
                      transition: "border-color 0.2s ease, background 0.2s ease"
                    }}
                  >
                    {/* Top Bar: Ticket ID, Status Badge & Date */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <code
                          style={{
                            color: "var(--accent-purple-light)",
                            fontSize: "0.8rem",
                            fontWeight: 700,
                            background: "rgba(139, 92, 246, 0.15)",
                            padding: "2px 7px",
                            borderRadius: "5px"
                          }}
                        >
                          {formatQueryDisplayId(q.id)}
                        </code>
                        <span
                          className="badge"
                          style={{
                            fontSize: "0.72rem",
                            padding: "2px 7px",
                            borderRadius: "5px",
                            fontWeight: 600,
                            ...getStatusBadgeStyle(q.status),
                          }}
                        >
                          {q.status}
                        </span>
                      </div>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{q.date}</span>
                    </div>

                    {/* Description: 2 lines with ellipsis (...) */}
                    <p
                      style={{
                        color: "#cbd5e1",
                        fontSize: "0.84rem",
                        lineHeight: "1.4",
                        marginBottom: "0.55rem",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        textOverflow: "ellipsis"
                      }}
                    >
                      {firstMessage}
                    </p>

                    {/* Bottom Action: View Details Button */}
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      <button
                        type="button"
                        onClick={() => {
                          navigate(`/contact/${encodeURIComponent(q.id)}`);
                        }}
                        style={{
                          background: "linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(99, 102, 241, 0.25) 100%)",
                          border: "1px solid rgba(139, 92, 246, 0.4)",
                          color: "#c4b5fd",
                          padding: "0.38rem 0.85rem",
                          borderRadius: "8px",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "5px",
                          boxShadow: "0 2px 8px rgba(139, 92, 246, 0.15)",
                          transition: "all 0.2s ease"
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "linear-gradient(135deg, rgba(139, 92, 246, 0.4) 0%, rgba(99, 102, 241, 0.45) 100%)";
                          e.currentTarget.style.color = "#fff";
                          e.currentTarget.style.transform = "translateY(-1px)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "linear-gradient(135deg, rgba(139, 92, 246, 0.2) 0%, rgba(99, 102, 241, 0.25) 100%)";
                          e.currentTarget.style.color = "#c4b5fd";
                          e.currentTarget.style.transform = "translateY(0)";
                        }}
                      >
                        <span>View Details</span>
                        <ChevronRight size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Complete Ticket Details Modal */}
      {viewingTicket && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            backgroundColor: "rgba(10, 15, 29, 0.65)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.25rem",
            animation: "fadeIn 0.25s ease"
          }}
          onClick={() => setViewingTicket(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "640px",
              maxHeight: "88vh",
              overflowY: "auto",
              background: "linear-gradient(145deg, #131b2e 0%, #1a233a 100%)",
              border: "1px solid rgba(139, 92, 246, 0.35)",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7), 0 0 35px rgba(139, 92, 246, 0.15)",
              borderRadius: "24px",
              padding: "2rem",
              position: "relative",
              boxSizing: "border-box"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.25rem",
                paddingBottom: "1.1rem",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)"
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
                  <code
                    style={{
                      color: "#c4b5fd",
                      fontSize: "0.95rem",
                      fontWeight: 700,
                      background: "rgba(139, 92, 246, 0.22)",
                      border: "1px solid rgba(139, 92, 246, 0.4)",
                      padding: "4px 10px",
                      borderRadius: "8px"
                    }}
                  >
                    {formatQueryDisplayId(viewingTicket.id)}
                  </code>
                  <span
                    className="badge"
                    style={{
                      fontSize: "0.78rem",
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontWeight: 600,
                      ...getStatusBadgeStyle(viewingTicket.status),
                    }}
                  >
                    {viewingTicket.status}
                  </span>
                </div>
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px", marginTop: "4px" }}>
                  <Clock size={12} /> Submitted on {viewingTicket.date}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setViewingTicketId(null)}
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "50%",
                  width: "36px",
                  height: "36px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#cbd5e1",
                  cursor: "pointer",
                  transition: "all 0.2s ease"
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)";
                  e.currentTarget.style.color = "#ef4444";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
                  e.currentTarget.style.color = "#cbd5e1";
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* User Meta Information */}
            {(viewingTicket.name || viewingTicket.email || viewingTicket.phone) && (
              <div
                style={{
                  background: "rgba(255, 255, 255, 0.04)",
                  border: "1px solid rgba(255, 255, 255, 0.08)",
                  borderRadius: "12px",
                  padding: "0.85rem 1.1rem",
                  marginBottom: "1.4rem",
                  fontSize: "0.84rem",
                  color: "#94a3b8",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "16px",
                  boxSizing: "border-box"
                }}
              >
                {viewingTicket.name && (
                  <span>
                    <strong style={{ color: "#e2e8f0" }}>User:</strong> {viewingTicket.name}
                  </span>
                )}
                {viewingTicket.email && (
                  <span>
                    <strong style={{ color: "#e2e8f0" }}>Email:</strong> {viewingTicket.email}
                  </span>
                )}
                {viewingTicket.phone && (
                  <span>
                    <strong style={{ color: "#e2e8f0" }}>Phone:</strong> {formatPhoneWithCode(viewingTicket.phone)}
                  </span>
                )}
              </div>
            )}

            {/* Conversation Messages */}
            <h4 style={{ color: "#fff", fontSize: "0.96rem", marginBottom: "0.9rem", display: "flex", alignItems: "center", gap: "6px" }}>
              <MessageSquare size={16} color="#a78bfa" />
              <span>Conversation &amp; Issue Updates</span>
            </h4>

            <div
              ref={chatContainerRef}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "1rem",
                width: "100%",
                boxSizing: "border-box",
                maxHeight: "min(320px, 42vh)",
                overflowY: "auto",
                paddingRight: "6px"
              }}
            >
              {viewingTicket.messages?.map((msg, i) => {
                const isAdmin = msg.sender === "admin";
                return (
                  <div
                    key={i}
                    style={{
                      padding: "1.1rem 1.25rem",
                      borderRadius: "14px",
                      background: isAdmin
                        ? "linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, rgba(16, 185, 129, 0.12) 100%)"
                        : "rgba(255, 255, 255, 0.05)",
                      border: isAdmin
                        ? "1px solid rgba(6, 182, 212, 0.3)"
                        : "1px solid rgba(255, 255, 255, 0.1)",
                      fontSize: "0.9rem",
                      width: "100%",
                      maxWidth: "100%",
                      boxSizing: "border-box",
                      overflowWrap: "anywhere",
                      wordBreak: "break-word"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <strong
                        style={{
                          color: isAdmin ? "#38bdf8" : "#c4b5fd",
                          fontSize: "0.82rem",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px"
                        }}
                      >
                        {isAdmin ? "🛡️ SB Store Support Team" : `👤 ${viewingTicket.name || "You"}`}
                      </strong>
                      <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{msg.time}</span>
                    </div>
                    <p
                      style={{
                        color: "#e2e8f0",
                        lineHeight: 1.6,
                        margin: 0,
                        whiteSpace: "pre-wrap",
                        wordBreak: "break-word",
                        overflowWrap: "anywhere"
                      }}
                    >
                      {msg.text}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Follow-up Reply Section: Available when Admin has replied and ticket is not resolved */}
            {(() => {
              const lastMessage = viewingTicket.messages?.[viewingTicket.messages.length - 1];
              const isResolved = viewingTicket.status === "Resolved";
              const canUserReply = !isResolved && lastMessage?.sender === "admin";
              const isWaitingForAdmin = !isResolved && lastMessage?.sender === "user";

              if (isResolved) {
                return (
                  <div
                    style={{
                      marginTop: "1.2rem",
                      padding: "0.85rem 1rem",
                      borderRadius: "12px",
                      background: "rgba(16, 185, 129, 0.1)",
                      border: "1px solid rgba(16, 185, 129, 0.25)",
                      color: "#34d399",
                      fontSize: "0.85rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px"
                    }}
                  >
                    <CheckCircle size={16} />
                    <span>This support ticket has been resolved. If you need help with anything else, please submit a new ticket.</span>
                  </div>
                );
              }

              if (canUserReply) {
                return (
                  <form
                    onSubmit={handleSendFollowUp}
                    style={{
                      marginTop: "1.4rem",
                      paddingTop: "1.2rem",
                      borderTop: "1px solid rgba(255, 255, 255, 0.08)"
                    }}
                  >
                    <label style={{ fontSize: "0.85rem", color: "#c4b5fd", display: "block", marginBottom: "6px", fontWeight: 600 }}>
                      Send Follow-up Message to Support Team
                    </label>
                    <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                      <textarea
                        rows={2}
                        required
                        placeholder="Type your reply here..."
                        value={userFollowUpText}
                        onChange={(e) => setUserFollowUpText(e.target.value)}
                        style={{
                          flex: 1,
                          padding: "0.75rem 1rem",
                          borderRadius: "10px",
                          background: "rgba(255, 255, 255, 0.06)",
                          border: "1px solid rgba(139, 92, 246, 0.3)",
                          color: "#fff",
                          outline: "none",
                          resize: "none",
                          fontSize: "0.88rem"
                        }}
                      />
                      <button
                        type="submit"
                        className="btn-primary"
                        style={{
                          padding: "0.75rem 1.25rem",
                          fontSize: "0.86rem",
                          height: "46px",
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          borderRadius: "10px",
                          whiteSpace: "nowrap"
                        }}
                      >
                        <Send size={15} />
                        <span>Send</span>
                      </button>
                    </div>
                  </form>
                );
              }

              if (isWaitingForAdmin) {
                return (
                  <div
                    style={{
                      marginTop: "1.2rem",
                      padding: "0.85rem 1rem",
                      borderRadius: "12px",
                      background: "rgba(139, 92, 246, 0.1)",
                      border: "1px solid rgba(139, 92, 246, 0.25)",
                      color: "#c4b5fd",
                      fontSize: "0.85rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px"
                    }}
                  >
                    <Clock size={16} />
                    <span>Your message is delivered. You can send another reply once the support team answers.</span>
                  </div>
                );
              }

              return null;
            })()}

            {/* Close Button */}
            <div style={{ marginTop: "1.75rem", display: "flex", justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn-outline"
                onClick={() => setViewingTicketId(null)}
                style={{
                  padding: "0.65rem 1.4rem",
                  fontSize: "0.88rem",
                  borderRadius: "10px",
                  borderColor: "rgba(139, 92, 246, 0.4)",
                  color: "#cbd5e1"
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Already Registered Phone Number Popup */}
      {showRegisteredPopup && (
        <div
          onClick={() => setShowRegisteredPopup(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 13, 24, 0.72)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.25rem",
            zIndex: 1000
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel"
            style={{
              maxWidth: "420px",
              width: "100%",
              padding: "1.75rem",
              borderRadius: "20px",
              border: "1px solid rgba(139, 92, 246, 0.45)",
              textAlign: "center"
            }}
          >
            <div style={{ fontSize: "2.25rem", marginBottom: "0.75rem" }}>🔐</div>
            <h3 style={{ color: "#fff", fontSize: "1.2rem", marginBottom: "0.5rem" }}>
              Number Already Registered
            </h3>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.5, marginBottom: "1.5rem" }}>
              This number is already registered. Please log in to continue.
            </p>
            <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => setShowRegisteredPopup(false)}
                className="btn-outline"
                style={{
                  padding: "0.65rem 1.25rem",
                  borderRadius: "10px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid rgba(139, 92, 246, 0.4)",
                  color: "#e2e8f0",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="btn-primary"
                style={{ padding: "0.65rem 1.35rem", borderRadius: "10px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <LogIn size={16} /> Go to Login
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
