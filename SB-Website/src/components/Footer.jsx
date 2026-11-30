// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Truck, RotateCcw, Headphones } from "lucide-react";

export default function Footer() {
  return (
    <footer
      style={{
        background: "rgba(8, 11, 20, 0.98)",
        borderTop: "1px solid rgba(139, 92, 246, 0.2)",
        marginTop: "5rem",
        position: "relative",
        overflow: "hidden"
      }}
    >
      {/* 4 Feature Highlights Band */}
      <div
        style={{
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
          padding: "2.5rem 1.5rem",
          background: "rgba(15, 20, 36, 0.5)"
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {/* Card 1 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1rem 1.25rem",
              background: "rgba(255, 255, 255, 0.02)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.05)"
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                background: "rgba(139, 92, 246, 0.15)",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                display: "grid",
                placeItems: "center",
                color: "#a78bfa",
                flexShrink: 0
              }}
            >
              <Truck size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#fff", marginBottom: "2px", fontWeight: 700 }}>
                Express Delivery
              </h4>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
                Fast doorstep dispatch across India
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1rem 1.25rem",
              background: "rgba(255, 255, 255, 0.02)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.05)"
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                background: "rgba(16, 185, 129, 0.15)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                display: "grid",
                placeItems: "center",
                color: "#34d399",
                flexShrink: 0
              }}
            >
              <ShieldCheck size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#fff", marginBottom: "2px", fontWeight: 700 }}>
                100% Authentic
              </h4>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
                Direct verified manufacturer gear
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1rem 1.25rem",
              background: "rgba(255, 255, 255, 0.02)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.05)"
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                background: "rgba(6, 182, 212, 0.15)",
                border: "1px solid rgba(6, 182, 212, 0.3)",
                display: "grid",
                placeItems: "center",
                color: "#38bdf8",
                flexShrink: 0
              }}
            >
              <RotateCcw size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#fff", marginBottom: "2px", fontWeight: 700 }}>
                Easy Replace / Return
              </h4>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
                Hassle-free replacement policy
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1rem 1.25rem",
              background: "rgba(255, 255, 255, 0.02)",
              borderRadius: "14px",
              border: "1px solid rgba(255, 255, 255, 0.05)"
            }}
          >
            <div
              style={{
                width: "46px",
                height: "46px",
                borderRadius: "12px",
                background: "rgba(244, 63, 94, 0.15)",
                border: "1px solid rgba(244, 63, 94, 0.3)",
                display: "grid",
                placeItems: "center",
                color: "#fb7185",
                flexShrink: 0
              }}
            >
              <Headphones size={22} />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#fff", marginBottom: "2px", fontWeight: 700 }}>
                Dedicated Support
              </h4>
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", lineHeight: 1.4 }}>
                Quick assistance &amp; resolution
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links - Perfectly Proportioned 3-Column Layout */}
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          padding: "3.5rem 1.5rem 3rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
          gap: "2.5rem",
          alignItems: "flex-start"
        }}
      >
        {/* Column 1: Brand Info & Social Link */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                fontWeight: 900,
                fontSize: "1.15rem",
                boxShadow: "0 0 15px rgba(139, 92, 246, 0.4)"
              }}
            >
              ⚡
            </div>
            <div>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontSize: "1.35rem", color: "#fff", letterSpacing: "-0.5px" }}>
                SB <span style={{ color: "#a78bfa" }}>STORE</span>
              </span>
              <span style={{ display: "block", fontSize: "0.68rem", color: "var(--text-muted)", letterSpacing: "1px", textTransform: "uppercase", fontWeight: 700 }}>
                Lifestyle &amp; Tech
              </span>
            </div>
          </div>

          <p style={{ fontSize: "0.88rem", color: "var(--text-muted)", lineHeight: 1.7, maxWidth: "340px", margin: 0 }}>
            Redefining modern online commerce. Curated collections of verified electronics, runner shoes, apparel, and lifestyle accessories designed for effortless shopping.
          </p>

          <div>
            <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)", fontWeight: 600, display: "block", marginBottom: "0.6rem" }}>
              Connect with us:
            </span>
            <a
              href="https://www.instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on Instagram"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "10px",
                padding: "0.65rem 1.25rem",
                background: "linear-gradient(135deg, rgba(236, 72, 153, 0.15) 0%, rgba(139, 92, 246, 0.15) 100%)",
                border: "1.5px solid rgba(236, 72, 153, 0.4)",
                borderRadius: "12px",
                fontSize: "0.88rem",
                fontWeight: 700,
                color: "#fff",
                textDecoration: "none",
                cursor: "pointer",
                boxShadow: "0 4px 15px rgba(236, 72, 153, 0.2)",
                transition: "all 0.25s ease"
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "#f43f5e";
                e.currentTarget.style.background = "linear-gradient(135deg, rgba(236, 72, 153, 0.3) 0%, rgba(139, 92, 246, 0.3) 100%)";
                e.currentTarget.style.boxShadow = "0 6px 20px rgba(236, 72, 153, 0.4)";
                e.currentTarget.style.transform = "translateY(-2px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "rgba(236, 72, 153, 0.4)";
                e.currentTarget.style.background = "linear-gradient(135deg, rgba(236, 72, 153, 0.15) 0%, rgba(139, 92, 246, 0.15) 100%)";
                e.currentTarget.style.boxShadow = "0 4px 15px rgba(236, 72, 153, 0.2)";
                e.currentTarget.style.transform = "translateY(0)";
              }}
            >
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "8px",
                  background: "linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  boxShadow: "0 2px 8px rgba(220, 39, 67, 0.4)"
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </div>
              <span style={{ letterSpacing: "0.2px" }}>Follow on Instagram</span>
            </a>
          </div>
        </div>

        {/* Column 2: Categories */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <h4
            style={{
              color: "#fff",
              fontSize: "1rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              paddingBottom: "0.5rem",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              margin: 0
            }}
          >
            Categories
          </h4>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              fontSize: "0.88rem"
            }}
          >
            <li>
              <Link
                to="/shop?category=electric"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                ⚡ Electric Product &amp; Audio
              </Link>
            </li>
            <li>
              <Link
                to="/shop?category=shoes"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                👟 Shoes Product &amp; Runners
              </Link>
            </li>
            <li>
              <Link
                to="/shop?category=fashion"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                👔 Fashion &amp; Apparel
              </Link>
            </li>
            <li>
              <Link
                to="/shop?category=accessories"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                🎧 Accessories &amp; EDC Gear
              </Link>
            </li>
            <li>
              <Link
                to="/shop"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                ✨ All Products (Catalog)
              </Link>
            </li>
          </ul>
        </div>

        {/* Column 3: Customer Care & Services */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          <h4
            style={{
              color: "#fff",
              fontSize: "1rem",
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              paddingBottom: "0.5rem",
              borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              margin: 0
            }}
          >
            Customer Services
          </h4>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              fontSize: "0.88rem"
            }}
          >
            <li>
              <Link
                to="/orders"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                📦 Track Order Status
              </Link>
            </li>
            <li>
              <Link
                to="/wishlist"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                ❤️ Saved Favorites Wishlist
              </Link>
            </li>
            <li>
              <Link
                to="/profile"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                👤 Manage Profile &amp; Addresses
              </Link>
            </li>
            <li>
              <Link
                to="/terms"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                📜 Terms, Privacy &amp; About Us
              </Link>
            </li>
            <li>
              <Link
                to="/contact"
                style={{ color: "var(--text-secondary)", textDecoration: "none", transition: "color 0.2s ease" }}
                onMouseEnter={(e) => (e.target.style.color = "#a78bfa")}
                onMouseLeave={(e) => (e.target.style.color = "var(--text-secondary)")}
              >
                💬 Contact Us &amp; Help Queries
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Clean Bottom Copyright Bar */}
      <div
        style={{
          borderTop: "1px solid rgba(255, 255, 255, 0.06)",
          padding: "1.5rem",
          background: "rgba(5, 7, 14, 0.8)",
          textAlign: "center"
        }}
      >
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            fontSize: "0.84rem",
            color: "var(--text-muted)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "1.5rem",
            flexWrap: "wrap"
          }}
        >
          <span>© {new Date().getFullYear()} SB Store. All rights reserved.</span>
          <span style={{ opacity: 0.3 }}>•</span>
          <Link to="/terms?tab=terms" style={{ color: "var(--text-secondary)", textDecoration: "none" }}>
            Terms &amp; Conditions
          </Link>
          <span style={{ opacity: 0.3 }}>•</span>
          <Link to="/terms?tab=privacy" style={{ color: "var(--text-secondary)", textDecoration: "none" }}>
            Privacy Policy
          </Link>
          <span style={{ opacity: 0.3 }}>•</span>
          <Link to="/terms?tab=about" style={{ color: "var(--text-secondary)", textDecoration: "none" }}>
            About Us
          </Link>
        </div>
      </div>
    </footer>
  );
}
