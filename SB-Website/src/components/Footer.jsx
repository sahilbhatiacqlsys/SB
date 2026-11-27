// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";
import { ShieldCheck, Truck, RotateCcw, Headphones, ArrowRight, Heart, Zap, Mail } from "lucide-react";

// Official Instagram vector glyph
function InstagramIcon({ size = 16, color = "#000000" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: "inline-block", verticalAlign: "middle" }}
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function Footer() {
  return (
    <footer
      style={{
        background: "#ffffff",
        borderTop: "4px solid #000000",
        marginTop: "5rem",
        position: "relative",
      }}
    >
      {/* 4 Feature Highlights Band - Neo-Brutalist White & Hard Shadow */}
      <div
        style={{
          borderBottom: "3px solid #000000",
          padding: "2rem 1.5rem",
          background: "#ffffff",
        }}
      >
        <div
          style={{
            maxWidth: "1320px",
            margin: "0 auto",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
            gap: "1.5rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: "#ffffff",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "1rem",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                background: "var(--brutal-yellow)",
                border: "2px solid #000000",
                display: "grid",
                placeItems: "center",
                color: "#000",
              }}
            >
              <Truck size={22} color="#000" />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#000", fontWeight: 900 }}>Express Delivery</h4>
              <p style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>Fast courier dispatch</p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: "#ffffff",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "1rem",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                background: "var(--brutal-green)",
                border: "2px solid #000000",
                display: "grid",
                placeItems: "center",
                color: "#000",
              }}
            >
              <ShieldCheck size={22} color="#000" />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#000", fontWeight: 900 }}>100% Authentic</h4>
              <p style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>Verified manufacturers</p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: "#ffffff",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "1rem",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                background: "var(--brutal-cyan)",
                border: "2px solid #000000",
                display: "grid",
                placeItems: "center",
                color: "#000",
              }}
            >
              <RotateCcw size={22} color="#000" />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#000", fontWeight: 900 }}>Easy Replace and Return</h4>
              <p style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>Instant doorstep pickup</p>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "1rem",
              background: "#ffffff",
              border: "3px solid #000000",
              boxShadow: "4px 4px 0px #000000",
              padding: "1rem",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                background: "var(--brutal-pink)",
                border: "2px solid #000000",
                display: "grid",
                placeItems: "center",
                color: "#000",
              }}
            >
              <Headphones size={22} color="#000" />
            </div>
            <div>
              <h4 style={{ fontSize: "0.95rem", color: "#000", fontWeight: 900 }}>Dedicated Support</h4>
              <p style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 700 }}>Live chat 24/7</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div
        style={{
          maxWidth: "1320px",
          margin: "0 auto",
          padding: "3.5rem 1.5rem 2.5rem",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "3rem",
          background: "#ffffff",
          color: "#000",
        }}
      >
        {/* Brand info */}
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "1rem",
              background: "var(--brutal-yellow)",
              border: "3px solid #000",
              boxShadow: "4px 4px 0px #000",
              padding: "4px 12px",
            }}
          >
            <Zap size={18} color="#000" />
            <span style={{ fontWeight: 900, fontSize: "1.2rem", textTransform: "uppercase" }}>
              LS STORE
            </span>
          </div>
          <p style={{ fontSize: "0.88rem", color: "#262626", marginBottom: "1.25rem", lineHeight: 1.6, fontWeight: 600 }}>
            Curated flagship audio, carbon running shoes, and titanium smart wearables built for pure performance and bold aesthetics.
          </p>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
            <a
              href="https://instagram.com"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "0.4rem 0.85rem",
                background: "#ffffff",
                border: "2px solid #000",
                boxShadow: "3px 3px 0px #000",
                fontSize: "0.8rem",
                fontWeight: 900,
                color: "#000",
                textDecoration: "none",
                textTransform: "uppercase",
              }}
            >
              <InstagramIcon size={16} color="#000" /> INSTAGRAM
            </a>
            <a
              href="mailto:support@lsstore.in"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "0.4rem 0.85rem",
                background: "var(--brutal-yellow)",
                border: "2px solid #000",
                boxShadow: "3px 3px 0px #000",
                fontSize: "0.8rem",
                fontWeight: 900,
                color: "#000",
                textDecoration: "none",
                textTransform: "uppercase",
              }}
            >
              <Mail size={16} strokeWidth={2.5} color="#000" /> SUPPORT@LSSTORE.IN
            </a>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 style={{ color: "#000", fontSize: "1.05rem", fontWeight: 900, marginBottom: "1.2rem", textTransform: "uppercase" }}>
            Shop Categories
          </h4>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.88rem", fontWeight: 700 }}>
            <li><Link to="/shop?category=electric" style={{ color: "#000", textDecoration: "underline" }}>Flagship Audio &amp; Gadgets</Link></li>
            <li><Link to="/shop?category=shoes" style={{ color: "#000", textDecoration: "underline" }}>Carbon Propulsion Running Shoes</Link></li>
            <li><Link to="/shop?category=electric" style={{ color: "#000", textDecoration: "underline" }}>Smart Watches &amp; Wearables</Link></li>
            <li><Link to="/shop?category=fashion" style={{ color: "#000", textDecoration: "underline" }}>Full-Grain Italian Leather</Link></li>
            <li><Link to="/shop" style={{ color: "#000", textDecoration: "underline" }}>All New Arrivals 2026</Link></li>
          </ul>
        </div>

        {/* Customer Care */}
        <div>
          <h4 style={{ color: "#000", fontSize: "1.05rem", fontWeight: 900, marginBottom: "1.2rem", textTransform: "uppercase" }}>
            Customer Services
          </h4>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.6rem", fontSize: "0.88rem", fontWeight: 700 }}>
            <li><Link to="/orders" style={{ color: "#000", textDecoration: "underline" }}>Track My Order Status</Link></li>
            <li><Link to="/contact" style={{ color: "#000", textDecoration: "underline" }}>Help &amp; Support</Link></li>
            <li><Link to="/profile" style={{ color: "#000", textDecoration: "underline" }}>Manage Addresses &amp; Profile</Link></li>
            <li><Link to="/wishlist" style={{ color: "#000", textDecoration: "underline" }}>Saved Favorites Wishlist</Link></li>
            <li><a href="#returns" onClick={(e) => { e.preventDefault(); alert("Returns are free within 7 days of package delivery."); }} style={{ color: "#000", textDecoration: "underline" }}>Shipping &amp; Return Policy</a></li>
          </ul>
        </div>
      </div>

      {/* Bottom Legal / Copyright Bar */}
      <div
        style={{
          borderTop: "3px solid #000000",
          background: "var(--brutal-yellow)",
          padding: "1.25rem 1.5rem",
          fontSize: "0.85rem",
          fontWeight: 900,
          color: "#000000",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        <div
          style={{
            maxWidth: "1320px",
            margin: "0 auto",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            textAlign: "center",
          }}
        >
          <div>
            © 2026 LS STORE // ALL RIGHTS RESERVED.
          </div>
        </div>
      </div>
    </footer>
  );
}
