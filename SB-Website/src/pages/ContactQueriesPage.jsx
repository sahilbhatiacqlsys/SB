// src/pages/ContactQueriesPage.jsx
import React, { useState, useEffect } from "react";
import { useStore } from "../context/StoreContext";
import { MessageSquare, Send, CheckCircle, Clock, ShieldCheck, HelpCircle, Mail, Phone, UserCheck } from "lucide-react";

export default function ContactQueriesPage() {
  const { queries, submitQuery, showToast, user } = useStore();

  const [category, setCategory] = useState("Product Inquiry");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [activeQuery, setActiveQuery] = useState(queries[0] || null);

  // Automatically pick email and phone if user is logged in
  useEffect(() => {
    if (user) {
      if (user.email && !email) setEmail(user.email);
      if (user.phone && !phone) setPhone(user.phone);
    }
  }, [user]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !phone.trim() || !subject.trim() || !message.trim()) {
      alert("Please enter email, phone, subject and message.");
      return;
    }

    const created = submitQuery({ email, phone, subject, category, message });
    setActiveQuery(created);
    setSubject("");
    setMessage("");
    // Keep email and phone if logged in, clear otherwise
    if (!user) {
      setEmail("");
      setPhone("");
    }
    if (showToast) showToast("Ticket submitted to admin team! ⚡");
  };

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
          DIRECT ESCALATION // 24/7 HELPDESK
        </div>
        <h1 style={{ fontSize: "2.4rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
          HELP &amp; CUSTOMER SUPPORT
        </h1>
        <p style={{ color: "#404040", fontSize: "0.95rem", fontWeight: 700 }}>
          SYNCHRONIZED DIRECTLY WITH THE ADMIN QUERIES MODULE FOR LIGHTNING-FAST RESOLUTIONS.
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
        {/* Left Column: Submit New Query Form */}
        <div
          style={{
            background: "#ffffff",
            border: "4px solid #000000",
            boxShadow: "8px 8px 0px #000000",
            padding: "2rem",
          }}
        >
          <h3
            style={{
              fontSize: "1.25rem",
              color: "#000",
              fontWeight: 900,
              textTransform: "uppercase",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "10px",
            }}
          >
            <MessageSquare size={20} color="#000" />
            <span>SUBMIT A NEW QUERY</span>
          </h3>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
            {user && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  padding: "0.5rem 0.8rem",
                  background: "var(--brutal-yellow)",
                  border: "2px solid #000",
                  boxShadow: "2px 2px 0px #000",
                  fontSize: "0.78rem",
                  fontWeight: 900,
                  textTransform: "uppercase",
                }}
              >
                <UserCheck size={16} />
                <span>Auto-filled from active account: {user.name || user.phone}</span>
              </div>
            )}

            {/* Email and Phone Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem" }}>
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
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  required
                  placeholder="NAME@EXAMPLE.COM"
                  value={email}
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
                  PHONE NUMBER
                </label>
                <input
                  type="tel"
                  required
                  placeholder="E.G. +91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: "100%" }}
                />
              </div>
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
                TOPIC / CATEGORY
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                style={{ width: "100%" }}
              >
                <option value="Product Inquiry">Product Inquiry &amp; Specifications</option>
                <option value="Shipping">Shipping &amp; Delivery Tracking</option>
                <option value="Payment">Payment / Refund Status</option>
                <option value="Warranty">Warranty &amp; Service</option>
              </select>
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
                SUBJECT TITLE
              </label>
              <input
                type="text"
                required
                placeholder="E.G. DELIVERY ETA FOR AIRPODS PRO MAX"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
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
                MESSAGE &amp; DETAILED DESCRIPTION
              </label>
              <textarea
                rows={5}
                required
                placeholder="EXPLAIN WHAT ASSISTANCE OR CLARIFICATION YOU NEED FROM OUR TEAM..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                style={{ width: "100%", resize: "vertical" }}
              />
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{
                padding: "0.85rem 1.5rem",
                marginTop: "0.5rem",
                background: "var(--brutal-cyan)",
                gap: "8px",
              }}
            >
              <Send size={18} /> SEND TICKET TO ADMIN TEAM
            </button>
          </form>
        </div>

        {/* Right Column: Existing Tickets & Responses */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <h3 style={{ fontSize: "1.25rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
            YOUR HELP REQUESTS ({queries.length})
          </h3>

          {queries.map((q) => {
            const isSelected = activeQuery?.id === q.id;
            const isResolved = q.status === "Resolved";
            return (
              <div
                key={q.id}
                onClick={() => setActiveQuery(q)}
                style={{
                  padding: "1.5rem",
                  background: isSelected ? "#ffffff" : "#fdfdfd",
                  border: "4px solid #000000",
                  boxShadow: isSelected ? "8px 8px 0px #000000" : "4px 4px 0px #000000",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                {/* Header: ID, Badge, Date */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem", flexWrap: "wrap", gap: "8px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span
                      style={{
                        background: "#000000",
                        color: "#ffffff",
                        padding: "3px 8px",
                        fontSize: "0.8rem",
                        fontWeight: 900,
                        fontFamily: "var(--font-mono)",
                      }}
                    >
                      {q.id}
                    </span>
                    <span
                      style={{
                        background: isResolved ? "var(--brutal-green)" : "var(--brutal-yellow)",
                        color: "#000000",
                        border: "2px solid #000",
                        boxShadow: "2px 2px 0px #000",
                        padding: "3px 10px",
                        fontSize: "0.75rem",
                        fontWeight: 900,
                        textTransform: "uppercase",
                      }}
                    >
                      {q.status}
                    </span>
                  </div>
                  <span style={{ fontSize: "0.82rem", color: "#000", fontWeight: 800 }}>
                    {q.date}
                  </span>
                </div>

                {/* Subject & Category */}
                <h4 style={{ color: "#000000", fontSize: "1.15rem", fontWeight: 900, textTransform: "uppercase", marginBottom: "0.3rem" }}>
                  {q.subject}
                </h4>
                <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", fontSize: "0.82rem", color: "#525252", fontWeight: 800, textTransform: "uppercase", marginBottom: "1rem" }}>
                  <div>CATEGORY: <span style={{ color: "#000" }}>{q.category}</span></div>
                  {q.email && <div>EMAIL: <span style={{ color: "#000" }}>{q.email}</span></div>}
                  {q.phone && <div>TEL: <span style={{ color: "#000" }}>{q.phone}</span></div>}
                </div>

                {/* High Contrast Conversation Chat Thread */}
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", marginTop: "1rem", paddingTop: "1rem", borderTop: "2px dashed #000000" }}>
                  {q.messages?.map((msg, i) => {
                    const isAdmin = msg.sender === "admin";
                    return (
                      <div
                        key={i}
                        style={{
                          padding: "1rem 1.1rem",
                          background: isAdmin ? "var(--brutal-yellow)" : "#f4f4f4",
                          border: "2px solid #000000",
                          boxShadow: "3px 3px 0px #000000",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                          <span
                            style={{
                              background: isAdmin ? "#000000" : "var(--brutal-cyan)",
                              color: isAdmin ? "#ffffff" : "#000000",
                              padding: "2px 8px",
                              fontSize: "0.75rem",
                              fontWeight: 900,
                              textTransform: "uppercase",
                              border: "1.5px solid #000",
                            }}
                          >
                            {isAdmin ? "LS STORE SUPPORT TEAM" : "YOU"}
                          </span>
                          <span style={{ fontSize: "0.75rem", color: "#000", fontWeight: 800 }}>
                            {msg.time}
                          </span>
                        </div>
                        <p style={{ color: "#000000", fontSize: "0.92rem", lineHeight: 1.45, fontWeight: 800 }}>
                          {msg.text}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
