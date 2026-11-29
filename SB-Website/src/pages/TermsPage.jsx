// src/pages/TermsPage.jsx
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, FileText, Info, HelpCircle, ArrowLeft, CheckCircle2, Mail, ExternalLink } from "lucide-react";

export default function TermsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Check URL tab parameter or route pathname
  const getTabFromLocation = () => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get("tab");
    if (tabParam) return tabParam;

    const path = location.pathname.toLowerCase();
    if (path.includes("about")) return "about";
    if (path.includes("privacy")) return "privacy";
    if (path.includes("terms")) return "all"; // /terms alone opens Complete Overview

    return "all";
  };

  const [activeTab, setActiveTab] = useState(getTabFromLocation);

  // Sync tab whenever URL pathname or search changes
  useEffect(() => {
    const tab = getTabFromLocation();
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname, location.search]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "all") {
      navigate("/terms", { replace: true });
    } else {
      navigate(`/terms?tab=${tabId}`, { replace: true });
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: "1000px", margin: "2rem auto 5rem", padding: "0 1.5rem" }}>
      {/* Breadcrumb & Navigation */}
      <div style={{ marginBottom: "1.5rem" }}>
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: "var(--accent-purple-light)",
            fontSize: "0.88rem",
            textDecoration: "none",
            fontWeight: 600
          }}
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>
      </div>

      {/* Page Header */}
      <div
        className="glass-panel"
        style={{
          borderRadius: "22px",
          padding: "2.5rem 2rem",
          marginBottom: "2rem",
          background: "linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(37, 99, 235, 0.12) 100%)",
          border: "1px solid rgba(139, 92, 246, 0.35)",
          textAlign: "center"
        }}
      >
        <div
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "rgba(139, 92, 246, 0.2)",
            border: "1px solid rgba(139, 92, 246, 0.4)",
            display: "grid",
            placeItems: "center",
            color: "#a78bfa",
            margin: "0 auto 1.25rem"
          }}
        >
          <FileText size={30} />
        </div>
        <h1 style={{ fontSize: "2.2rem", color: "#fff", fontWeight: 800, marginBottom: "0.6rem" }}>
          Terms, Privacy &amp; Company Overview
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", maxWidth: "620px", margin: "0 auto" }}>
          All-in-one comprehensive disclosure: Our company story, customer privacy protections, and purchase terms in one unified agreement.
        </p>

        {/* Filter Tabs */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "10px",
            marginTop: "1.75rem",
            flexWrap: "wrap"
          }}
        >
          {[
            { id: "all", label: "Complete Overview" },
            { id: "about", label: "About Us & Story" },
            { id: "privacy", label: "Privacy Policy" },
            { id: "terms", label: "Terms of Service" }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              style={{
                padding: "0.55rem 1.25rem",
                borderRadius: "20px",
                fontSize: "0.85rem",
                fontWeight: 600,
                border: activeTab === tab.id ? "1.5px solid #a78bfa" : "1px solid var(--border)",
                background: activeTab === tab.id ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.04)",
                color: activeTab === tab.id ? "#fff" : "var(--text-secondary)",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        {/* SECTION 1: ABOUT US */}
        {(activeTab === "all" || activeTab === "about") && (
          <div
            className="glass-panel"
            style={{
              borderRadius: "20px",
              padding: "2rem 2.25rem",
              background: "rgba(15, 20, 36, 0.75)",
              border: "1px solid var(--border)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.25rem" }}>
              <span style={{ fontSize: "1.6rem" }}>🚀</span>
              <div>
                <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                  1. About Us &amp; Our Mission
                </h2>
                <span style={{ fontSize: "0.8rem", color: "#38bdf8" }}>Company Identity &amp; Engineering Ethos</span>
              </div>
            </div>

            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.7, marginBottom: "1.2rem" }}>
              Welcome to <strong>SB Store (Sound &amp; Beyond)</strong>. We are a direct-to-consumer technology and lifestyle brand dedicated to engineering top-tier consumer electronics, audiophile sound gear, and precision athletic footwear.
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem", margin: "1.5rem 0" }}>
              <div style={{ padding: "1rem", borderRadius: "14px", background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                <strong style={{ color: "#fff", display: "block", marginBottom: "4px" }}>🎯 Zero Compromise Build</strong>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Aerospace-grade materials, carbon composites, and verified quality controls.</span>
              </div>
              <div style={{ padding: "1rem", borderRadius: "14px", background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                <strong style={{ color: "#fff", display: "block", marginBottom: "4px" }}>💡 Direct Value</strong>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Curated flagship selections delivered directly to consumers with zero middlemen markups.</span>
              </div>
              <div style={{ padding: "1rem", borderRadius: "14px", background: "rgba(255, 255, 255, 0.03)", border: "1px solid rgba(255, 255, 255, 0.06)" }}>
                <strong style={{ color: "#fff", display: "block", marginBottom: "4px" }}>🤝 Dedicated Support</strong>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Live ticket tracking and direct technical guidance from verified support engineers.</span>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 2: PRIVACY POLICY */}
        {(activeTab === "all" || activeTab === "privacy") && (
          <div
            className="glass-panel"
            style={{
              borderRadius: "20px",
              padding: "2rem 2.25rem",
              background: "rgba(15, 20, 36, 0.75)",
              border: "1px solid var(--border)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.25rem" }}>
              <span style={{ fontSize: "1.6rem" }}>🛡️</span>
              <div>
                <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                  2. Privacy Policy &amp; Data Security
                </h2>
                <span style={{ fontSize: "0.8rem", color: "#34d399" }}>User Protection &amp; Confidentiality Guarantee</span>
              </div>
            </div>

            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.7, marginBottom: "1.2rem" }}>
              At SB, customer privacy is paramount. We adhere to high data privacy standards and clear user consent rules:
            </p>

            <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "1rem" }}>
              <li style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0, marginTop: "2px" }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  <strong style={{ color: "#fff" }}>Data We Collect:</strong> Only necessary order information (mobile number, delivery address, recipient name). We never sell or rent your personal contact information to third parties.
                </span>
              </li>
              <li style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0, marginTop: "2px" }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  <strong style={{ color: "#fff" }}>Secure Transactions:</strong> All payments through UPI, Cards, and Net Banking are 100% tokenized via PCI-DSS certified payment gateways. No sensitive payment credentials or CVVs are stored on our servers.
                </span>
              </li>
              <li style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0, marginTop: "2px" }} />
                <span style={{ fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  <strong style={{ color: "#fff" }}>User Preference Controls:</strong> You can manage or toggle your notification channels (SMS, WhatsApp, Email alerts) directly from your Profile settings at any time.
                </span>
              </li>
            </ul>
          </div>
        )}

        {/* SECTION 3: TERMS OF SERVICE */}
        {(activeTab === "all" || activeTab === "terms") && (
          <div
            className="glass-panel"
            style={{
              borderRadius: "20px",
              padding: "2rem 2.25rem",
              background: "rgba(15, 20, 36, 0.75)",
              border: "1px solid var(--border)"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "1.25rem" }}>
              <span style={{ fontSize: "1.6rem" }}>⚖️</span>
              <div>
                <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                  3. Terms of Service &amp; Conditions
                </h2>
                <span style={{ fontSize: "0.8rem", color: "#a78bfa" }}>Purchasing, Orders &amp; Guarantee Policies</span>
              </div>
            </div>

            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", lineHeight: 1.7, marginBottom: "1.2rem" }}>
              By accessing our store, creating an account, or placing an order, you agree to the following operational terms:
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", fontSize: "0.88rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>
              <div>
                <strong style={{ color: "#fff", display: "block", marginBottom: "3px" }}>A. Order Fulfillment &amp; Pricing</strong>
                All prices listed in Indian Rupees (₹) include applicable GST taxes. Orders are dispatched with live courier tracking. We reserve the right to cancel orders flagged for fraudulent activity.
              </div>

              <div>
                <strong style={{ color: "#fff", display: "block", marginBottom: "3px" }}>B. Returns &amp; Replacement Assurance</strong>
                All eligible products feature a 7-Day Replacement &amp; Return window covering manufacturing defects or incorrect shipments. Items must remain in original packaging with serial tags intact.
              </div>

              <div>
                <strong style={{ color: "#fff", display: "block", marginBottom: "3px" }}>C. Limited Hardware Warranty</strong>
                All electronics and flagship smart devices carry a 1-Year Limited Manufacturer Warranty for hardware issues.
              </div>

              <div>
                <strong style={{ color: "#fff", display: "block", marginBottom: "3px" }}>D. Helpdesk Inquiries</strong>
                Have questions or need assistance? Reach our customer care team anytime via the{" "}
                <Link to="/contact" style={{ color: "#38bdf8", textDecoration: "none", fontWeight: 600 }}>
                  Support &amp; Queries Portal
                </Link>{" "}
                or email us at <code>support@sb-store.com</code>.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
