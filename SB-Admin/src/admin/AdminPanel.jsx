// src/admin/AdminPanel.jsx – Full-page admin panel matching reference design
import { useState, useRef, useEffect, useCallback, Component } from "react";
import { formatDateDDMMYYYY, formatDateTimeDDMMYYYY } from "../utils/dateFormat";
import ExportMenu from "./ExportMenu";

class RouteErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: "2rem", color: "#f87171", background: "#161922", borderRadius: "12px", margin: "1rem" }}>
          <h2 style={{ margin: "0 0 0.75rem", color: "#fff" }}>Page Render Error</h2>
          <pre style={{ whiteSpace: "pre-wrap", fontSize: "0.85rem", color: "#fca5a5" }}>
            {this.state.error?.message || String(this.state.error)}
          </pre>
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginTop: "1rem" }}
            onClick={() => this.setState({ error: null })}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import { createPortal } from "react-dom";
import { Routes, Route, Navigate, useNavigate, useParams, useLocation, NavLink } from "react-router-dom";
import { API_BASE, apiFetch } from "../api/client";
import { formatINR, formatCurrencyString, sanitizeDecimalInput, formatDecimalOnBlur } from "../utils/currency";
import "./admin.css";
import "./pages.css";
import CustomersPage, { INITIAL_CUSTOMERS } from "./CustomersPage";
import CustomerDetailsSubpage from "./CustomerDetailsSubpage";
import DeleteConfirmModal from "./DeleteConfirmModal";
import { EyeIcon, EditIcon, TrashIcon } from "./ActionIcons";
import { wrapTooltip } from "../utils/wrapTooltip";
import ContentCMSPage from "./ContentCMSPage";
import FinancesPage from "./FinancesPage";
import KhatabookSubpage from "./KhatabookSubpage";
import DiscountsPage, { INITIAL_DISCOUNTS } from "./DiscountsPage";
import CreateDiscountSubpage from "./CreateDiscountSubpage";
import CouponUsageSubpage from "./CouponUsageSubpage";

import NotificationsSendPage from "./NotificationsSendPage";
import PageSettingsPage from "./PageSettingsPage";
import HomePageDesignPage from "./HomePageDesignPage";
import Pagination, { usePagination } from "./Pagination";
import AdminQuickTools from "./AdminQuickTools";
import SendNotificationSubpage from "./SendNotificationSubpage";
import QueriesPage, { INITIAL_QUERIES } from "./QueriesPage";
import QueryReplySubpage from "./QueryReplySubpage";
import LoginPage from "./LoginPage";

function AttachmentGallery({ attachments }) {
  const [previewIdx, setPreviewIdx] = useState(null);
  if (!Array.isArray(attachments) || attachments.length === 0) return null;
  const active = previewIdx !== null ? attachments[previewIdx] : null;
  return (
    <>
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
        {attachments.map((att, aIdx) =>
          att.type === "video" ? (
            <button
              key={aIdx}
              type="button"
              onClick={() => setPreviewIdx(aIdx)}
              title="Click to preview video"
              style={{ position: "relative", padding: 0, border: "none", background: "transparent", cursor: "pointer", borderRadius: "8px", overflow: "hidden" }}
            >
              <video
                src={att.dataUrl}
                muted
                style={{ width: "120px", height: "78px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-color)", display: "block" }}
              />
              <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(0,0,0,0.35)", color: "#fff", fontSize: "1.1rem" }}>▶</span>
            </button>
          ) : (
            <button
              key={aIdx}
              type="button"
              onClick={() => setPreviewIdx(aIdx)}
              title="Click to preview image"
              style={{ padding: 0, border: "none", background: "transparent", cursor: "pointer", borderRadius: "8px", overflow: "hidden" }}
            >
              <img
                src={att.dataUrl}
                alt={att.name || "Attachment"}
                style={{ width: "68px", height: "68px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-color)", display: "block" }}
              />
            </button>
          )
        )}
      </div>
      {active && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setPreviewIdx(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(5, 8, 18, 0.88)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "1.5rem",
          }}
        >
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "88vh", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => setPreviewIdx(null)}
              style={{
                position: "absolute",
                top: "-14px",
                right: "-14px",
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "#ef4444",
                color: "#fff",
                border: "none",
                fontSize: "1rem",
                fontWeight: 700,
                cursor: "pointer",
                zIndex: 2,
              }}
            >
              ✕
            </button>
            {active.type === "video" ? (
              <video
                src={active.dataUrl}
                controls
                autoPlay
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", background: "#000" }}
              />
            ) : (
              <img
                src={active.dataUrl}
                alt={active.name || "Attachment"}
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", objectFit: "contain" }}
              />
            )}
            {attachments.length > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", color: "#fff", fontSize: "0.85rem" }}>
                <button
                  type="button"
                  onClick={() => setPreviewIdx((p) => (p - 1 + attachments.length) % attachments.length)}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  ← Prev
                </button>
                <span>{previewIdx + 1} / {attachments.length}</span>
                <button
                  type="button"
                  onClick={() => setPreviewIdx((p) => (p + 1) % attachments.length)}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

/* ═══ Sidebar menu config ═══ */
const MAIN_MENU = [
  { id: "dashboard", path: "/dashboard", label: "Dashboard", icon: "📊" },
  { id: "orders", path: "/orders", label: "Orders", icon: "📦", badge: 3 },
  { id: "products", path: "/products", label: "Products", icon: "🛍️" },
  { id: "categories", path: "/categories", label: "Categories", icon: "📑" },
  { id: "customers", path: "/customers", label: "Customers", icon: "👥" },
  { id: "finances", path: "/finances", label: "Finances", icon: "💰" },
  { id: "discounts", path: "/discounts", label: "Discounts", icon: "🏷️" },
  { id: "content", path: "/content", label: "CMS", icon: "📝" },
  { id: "notifications-send", path: "/notifications-send", label: "Send Notifications", icon: "📢" },
  { id: "queries", path: "/queries", label: "Queries", icon: "💬" },
  { id: "activity-log", path: "/activity-log", label: "Activity Log", icon: "📋" },
];

const CURRENT_YEAR = new Date().getFullYear();

/* ═══ Products mock data ═══ */
const PRODUCTS = [
  {
    "id": 1,
    "name": "Airpods Pro Max 2024",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662211",
    "date": "Jan 01, 2024",
    "price": "₹7,799.00",
    "sellPrice": "Sell Price ₹9,999.00",
    "stock": 28,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 142,
    "description": "Experience ultra-crisp spatial audio with active noise cancellation, adaptive transparency mode, and 30-hour battery life crafted with titanium accents.",
    "features": [
      "Industry-leading Active Noise Cancellation",
      "Dynamic Head-Tracking Spatial Audio",
      "MagSafe Fast Charging (5 mins = 2 hrs playback)",
      "Sweat and water resistance IPX4"
    ],
    "badge": "Trending",
    "reviews": [
      {
        "id": "rev-11",
        "customerName": "Vikram Rathore",
        "customerEmail": "vikram.rathore@example.com",
        "rating": 5,
        "date": "24 Oct 2026",
        "comment": "The soundstage is breathtaking! Beats any over-ear headphones I've tested."
      },
      {
        "id": "rev-12",
        "customerName": "Priya Sharma",
        "customerEmail": "priya.sharma@example.com",
        "rating": 5,
        "date": "20 Oct 2026",
        "comment": "Super comfy headband and the mic clarity on calls is unmatched."
      }
    ]
  },
  {
    "id": 2,
    "name": "Nike Cyber Carbon Runner",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662222",
    "date": "Jan 01, 2024",
    "price": "₹8,268.00",
    "sellPrice": "Sell Price ₹10,600.00",
    "stock": 18,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 96,
    "description": "High-performance carbon plate propulsion with breathable engineered mesh and dual-density ZoomX foam for marathon pace efficiency.",
    "features": [
      "Full-length carbon fiber propulsion plate",
      "Ultra-lightweight Flyknit upper",
      "High abrasion Continental rubber outsole",
      "Energy return efficiency up to 85%"
    ],
    "badge": "Best Seller",
    "reviews": [
      {
        "id": "rev-21",
        "customerName": "Rohan Khanna",
        "customerEmail": "rohan.khanna@example.com",
        "rating": 5,
        "date": "22 Oct 2026",
        "comment": "Shaved 2 minutes off my 10k! The snap from the carbon plate is real."
      },
      {
        "id": "rev-22",
        "customerName": "Ananya Roy",
        "customerEmail": "ananya.roy@example.com",
        "rating": 4,
        "date": "15 Oct 2026",
        "comment": "Great colorway and grip, looks stunning in person."
      }
    ]
  },
  {
    "id": 3,
    "name": "Apple Watch Ultra 2 Titanium",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662255",
    "date": "Jan 01, 2024",
    "price": "₹35,802.00",
    "sellPrice": "Sell Price ₹45,900.00",
    "stock": 12,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 228,
    "description": "Aerospace-grade titanium 49mm chassis, 3000-nit ultra-bright OLED display, precision dual-frequency GPS, and up to 72 hours of low-power mode.",
    "features": [
      "Rugged 49mm Titanium case with sapphire crystal",
      "Water resistant to 100 meters with depth gauge",
      "Customizable Action Button for instant workouts",
      "Emergency siren audible up to 180 meters"
    ],
    "badge": "Premium Flagship",
    "reviews": [
      {
        "id": "rev-31",
        "customerName": "Gaurav Sen",
        "customerEmail": "gaurav.sen@example.com",
        "rating": 5,
        "date": "23 Oct 2026",
        "comment": "Titanium case is bulletproof. Ultra-bright in direct sunlight."
      },
      {
        "id": "rev-32",
        "customerName": "Pooja Reddy",
        "customerEmail": "pooja.reddy@example.com",
        "rating": 5,
        "date": "16 Oct 2026",
        "comment": "Accurate GPS and multi-day battery life for trekking."
      }
    ]
  },
  {
    "id": 4,
    "name": "Adidas Ultraboost Light 24",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662277",
    "date": "Jan 01, 2024",
    "price": "₹9,749.00",
    "sellPrice": "Sell Price ₹12,499.00",
    "stock": 15,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=800&auto=format&fit=crop&q=80",
    "rating": 4.6,
    "reviewsCount": 76,
    "description": "30% lighter Boost capsule material engineered with Linear Energy Push system for boundless all-day energy and effortless stride transition.",
    "features": [
      "Light Boost midsole innovation",
      "Primeknit+ textile upper snug fit",
      "Continental™ Better Rubber traction",
      "Eco-conscious recycled yarn elements"
    ],
    "badge": "Popular",
    "reviews": [
      {
        "id": "rev-41",
        "customerName": "Sameer Khan",
        "customerEmail": "sameer.khan@example.com",
        "rating": 5,
        "date": "14 Oct 2026",
        "comment": "Foot fatigue is gone after 12,000 steps. Daily driver!"
      }
    ]
  },
  {
    "id": 5,
    "name": "Bose QuietComfort 45 Studio",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662288",
    "date": "Jan 01, 2024",
    "price": "₹15,592.00",
    "sellPrice": "Sell Price ₹19,990.00",
    "stock": 22,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800&auto=format&fit=crop&q=80",
    "rating": 4.7,
    "reviewsCount": 165,
    "description": "Iconic quiet comfort acoustic noise cancelling with plush synthetic leather cushions, TriPort acoustic headphone structure, and 24-hr wireless life.",
    "features": [
      "TriPort acoustic architecture with high fidelity EQ",
      "Quiet and Aware modes with quick toggle switch",
      "Up to 24 hours of listening per charge",
      "Impact-resistant glass-filled nylon headband"
    ],
    "badge": "Top Rated",
    "reviews": [
      {
        "id": "rev-51",
        "customerName": "Aditya Roy",
        "customerEmail": "aditya.roy@example.com",
        "rating": 5,
        "date": "21 Oct 2026",
        "comment": "Best ANC for long flights and cafe work. Weightless on ears."
      }
    ]
  },
  {
    "id": 6,
    "name": "Sony WH-1000XM5 Premium ANC",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662299",
    "date": "Jan 01, 2024",
    "price": "₹23,392.00",
    "sellPrice": "Sell Price ₹29,990.00",
    "stock": 14,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1583394838336-acd977736f90?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 310,
    "description": "Two processors controlling 8 microphones for unprecedented noise cancellation. Auto NC optimizer with specially designed 30mm carbon driver.",
    "features": [
      "Dual processors and 8 microphones for flawless silence",
      "Precise Voice Pickup technology with 4 beamforming mics",
      "Multipoint connection pairing 2 devices seamlessly",
      "Speak-to-Chat auto pause functionality"
    ],
    "badge": "Audiophile Pick",
    "reviews": [
      {
        "id": "rev-61",
        "customerName": "Karan Mehta",
        "customerEmail": "karan.mehta@example.com",
        "rating": 5,
        "date": "18 Oct 2026",
        "comment": "Absolute masterpiece. Calls in noisy streets sound crystal clear."
      }
    ]
  },
  {
    "id": 7,
    "name": "Puma Nitro Carbon Speed",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662244",
    "date": "Jan 01, 2024",
    "price": "₹6,629.00",
    "sellPrice": "Sell Price ₹8,499.00",
    "stock": 8,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=800&auto=format&fit=crop&q=80",
    "rating": 4.5,
    "reviewsCount": 54,
    "description": "Engineered with nitrogen-infused foam tech offering explosive responsiveness in a featherlight silhouette tailored for fast intervals.",
    "features": [
      "NITRO FOAM nitrogen-injected cushioning",
      "INNOPLATE carbon composite propulsion blade",
      "PUMAGRIP all-weather high traction compound",
      "Reflective accents for low-light night running"
    ],
    "badge": "Sale -23%",
    "reviews": [
      {
        "id": "rev-71",
        "customerName": "Harsh Vardhan",
        "customerEmail": "harsh.vardhan@example.com",
        "rating": 4,
        "date": "18 Oct 2026",
        "comment": "Carbon plate provides serious bounce during sprint workouts."
      }
    ]
  },
  {
    "id": 8,
    "name": "Minimalist Leather Cardholder Wallet",
    "category": "Fashion & Style",
    "categorySlug": "fashion",
    "sku": "#KMI662300",
    "date": "Jan 01, 2024",
    "price": "₹1,481.00",
    "sellPrice": "Sell Price ₹1,899.00",
    "stock": 35,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1627123424574-724758594e93?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 88,
    "description": "Full-grain vegetable tanned Italian leather featuring RFID blocking inner lining, quick-draw card access, and magnetic cash clip.",
    "features": [
      "100% Genuine Full-grain Italian Leather",
      "Certified RFID protection against digital skimming",
      "Holds up to 8 cards and 15 banknotes effortlessly",
      "Hand-stitched perimeter with burnished edges"
    ],
    "badge": "Crafted",
    "reviews": [
      {
        "id": "rev-81",
        "customerName": "Nitin Gadhavi",
        "customerEmail": "nitin.gadhavi@example.com",
        "rating": 5,
        "date": "11 Oct 2026",
        "comment": "Fits in the front pocket without any bulk. Leather smells amazing!"
      }
    ]
  },
  {
    "id": 9,
    "name": "JBL Flip 6 Waterproof Bluetooth Speaker",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662311",
    "date": "Jan 01, 2024",
    "price": "₹7,019.00",
    "sellPrice": "Sell Price ₹8,999.00",
    "stock": 45,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 194,
    "description": "Bold audio for every adventure. 2-way speaker system engineered for loud, crystal-clear, powerful bass with 12 hours of playtime and IP67 waterproof design.",
    "features": [
      "IP67 Waterproof & Dustproof",
      "12 Hours Battery Playtime",
      "PartyBoost multi-speaker pairing",
      "USB-C fast charging"
    ],
    "badge": "Hot Deal",
    "reviews": []
  },
  {
    "id": 10,
    "name": "Air Jordan 1 Retro High Cyber",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662322",
    "date": "Jan 01, 2024",
    "price": "₹13,259.00",
    "sellPrice": "Sell Price ₹16,999.00",
    "stock": 14,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 340,
    "description": "Timeless court silhouette upgraded with premium full-grain leather, encapsulated Air-Sole cushioning, and durable rubber cupsole with pivot circle.",
    "features": [
      "Genuine leather construction",
      "Encapsulated Air-Sole unit in heel",
      "High-top padded ankle support",
      "Solid rubber outsole for traction"
    ],
    "badge": "Iconic",
    "reviews": []
  },
  {
    "id": 11,
    "name": "Oversized Cyber Heavyweight Hoodie",
    "category": "Fashion & Style",
    "categorySlug": "fashion",
    "sku": "#KMI662333",
    "date": "Jan 01, 2024",
    "price": "₹2,729.00",
    "sellPrice": "Sell Price ₹3,499.00",
    "stock": 50,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&auto=format&fit=crop&q=80",
    "rating": 4.7,
    "reviewsCount": 112,
    "description": "450 GSM luxury brushed cotton fleece engineered with double-lined hood, dropped shoulders, and pre-shrunk anti-pilling fabric finish.",
    "features": [
      "450 GSM Heavyweight Terry Cotton",
      "Kangaroo front hand warmer pocket",
      "Seamless ribbed cuffs and hem",
      "Relaxed boxy silhouette fit"
    ],
    "badge": "Streetwear",
    "reviews": []
  },
  {
    "id": 12,
    "name": "Nomad Titanium MagSafe Wireless Charger",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662344",
    "date": "Jan 01, 2024",
    "price": "₹3,899.00",
    "sellPrice": "Sell Price ₹4,999.00",
    "stock": 30,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1622445262464-84b1456045b6?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 82,
    "description": "Precision CNC-machined matte aluminum base with premium glass charging surface. Fast 15W wireless charging compatible with MagSafe iPhones and Qi earbuds.",
    "features": [
      "15W Qi2/MagSafe Fast Charging",
      "Weighted solid zinc base (stays put)",
      "Braided 2m nylon USB-C power cord",
      "Smart thermal heat dissipation"
    ],
    "badge": "Fast Charge",
    "reviews": []
  },
  {
    "id": 13,
    "name": "Aer City Tech Pro Backpack 24L",
    "category": "Accessories",
    "categorySlug": "accessories",
    "sku": "#KMI662355",
    "date": "Jan 01, 2024",
    "price": "₹6,239.00",
    "sellPrice": "Sell Price ₹7,999.00",
    "stock": 20,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 140,
    "description": "Everyday carry backpack engineered with 1680D Cordura ballistic nylon, dedicated 16-inch padded laptop sleeve, waterproof YKK zippers, and luggage pass-through.",
    "features": [
      "1680D Cordura® Ballistic Nylon",
      "Suspended 16-inch laptop pocket",
      "Ergonomic breathable back panel",
      "Quick-access magnetic top pocket"
    ],
    "badge": "Tech Essential",
    "reviews": []
  },
  {
    "id": 14,
    "name": "Asics Gel-Kayano 30 Stability Runner",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662366",
    "date": "Jan 01, 2024",
    "price": "₹10,919.00",
    "sellPrice": "Sell Price ₹13,999.00",
    "stock": 16,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 124,
    "description": "Revolutionary 4D GUIDANCE SYSTEM provides adaptive stability for overpronation runners with ultra-plush PureGEL cushioning and FF BLAST PLUS ECO foam.",
    "features": [
      "4D Guidance Adaptive Stability System",
      "PureGEL rearfoot cushioning technology",
      "FF BLAST PLUS ECO lightweight bounce",
      "Engineered stretch knit upper"
    ],
    "badge": "Marathon Pro",
    "reviews": []
  },
  {
    "id": 15,
    "name": "Bose SoundLink Revolve+ II 360°",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662377",
    "date": "Jan 01, 2024",
    "price": "₹19,110.00",
    "sellPrice": "Sell Price ₹24,500.00",
    "stock": 15,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 215,
    "description": "Deep, jaw-dropping 360-degree acoustic performance in every direction with flexible fabric handle, built-in microphone for speakerphone calls, and 17 hours playtime.",
    "features": [
      "Seamless aluminum body IP55 water resistant",
      "17 hours rechargeable battery life",
      "Voice prompt Bluetooth pairing",
      "Bose SimpleSync speaker pairing"
    ],
    "badge": "360° Sound",
    "reviews": []
  },
  {
    "id": 16,
    "name": "Cyberpunk Tactical Cargo Trackpants",
    "category": "Fashion & Style",
    "categorySlug": "fashion",
    "sku": "#KMI662388",
    "date": "Jan 01, 2024",
    "price": "₹2,261.00",
    "sellPrice": "Sell Price ₹2,899.00",
    "stock": 40,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?w=800&auto=format&fit=crop&q=80",
    "rating": 4.6,
    "reviewsCount": 78,
    "description": "Water-resistant matte ripstop fabric with 6 tactical snap utility pockets, adjustable ankle bungee toggles, and reinforced mobility gusset.",
    "features": [
      "DWR coated ripstop fabric",
      "6 modular storage cargo pockets",
      "Elastic drawstring waist with quick-clip",
      "Tapered ankle bungee cuffs"
    ],
    "badge": "Trending",
    "reviews": []
  },
  {
    "id": 17,
    "name": "Spigen Ultra Hybrid Carbon Armor Case",
    "category": "Accessories",
    "categorySlug": "accessories",
    "sku": "#KMI662399",
    "date": "Jan 01, 2024",
    "price": "₹1,169.00",
    "sellPrice": "Sell Price ₹1,499.00",
    "stock": 80,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=800&auto=format&fit=crop&q=80",
    "rating": 4.7,
    "reviewsCount": 310,
    "description": "Mil-grade certified drop protection with Air Cushion Technology in all corners, crystal clear anti-yellowing resin back, and tactile metallic buttons.",
    "features": [
      "Military-grade Air Cushion drop defense",
      "Anti-yellowing UV resistant clear back",
      "Raised camera lens & screen bezels",
      "Full MagSafe magnetic alignment"
    ],
    "badge": "Best Seller",
    "reviews": []
  },
  {
    "id": 18,
    "name": "Garmin Fenix 7X Pro Solar Titanium",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662410",
    "date": "Jan 01, 2024",
    "price": "₹58,492.00",
    "sellPrice": "Sell Price ₹74,990.00",
    "stock": 8,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=800&auto=format&fit=crop&q=80",
    "rating": 5,
    "reviewsCount": 65,
    "description": "Solar charging Power Glass display offering up to 37 days of battery life in smartwatch mode. Built-in LED flashlight, multi-band GPS with SatIQ technology, and TopoActive maps.",
    "features": [
      "Power Sapphire Solar Charging Lens",
      "Built-in multi-mode LED flashlight",
      "Up to 37 days continuous battery life",
      "Comprehensive heart health & HRV status"
    ],
    "badge": "Ultra Flagship",
    "reviews": []
  },
  {
    "id": 19,
    "name": "New Balance 9060 Cyber Gray Sneaker",
    "category": "Shoes Product",
    "categorySlug": "shoes",
    "sku": "#KMI662421",
    "date": "Jan 01, 2024",
    "price": "₹11,309.00",
    "sellPrice": "Sell Price ₹14,499.00",
    "stock": 22,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1539185441755-769473a23570?w=800&auto=format&fit=crop&q=80",
    "rating": 4.8,
    "reviewsCount": 92,
    "description": "Futuristic sculpted silhouette fusing 99X heritage design with Y2K tech aesthetics. ABZORB and SBS cushioning provide cloud-like support.",
    "features": [
      "Dual-density ABZORB and SBS cushioning",
      "Sculpted exaggerated wavy midsole",
      "Breathable mesh upper with pigskin suede",
      "Diamond pattern traction outsole"
    ],
    "badge": "Editor's Pick",
    "reviews": []
  },
  {
    "id": 20,
    "name": "Anker Prime 240W 4-Port GaN Desktop Charger",
    "category": "Electric Product",
    "categorySlug": "electric",
    "sku": "#KMI662432",
    "date": "Jan 01, 2024",
    "price": "₹7,799.00",
    "sellPrice": "Sell Price ₹9,999.00",
    "stock": 25,
    "status": "active",
    "img": "https://images.unsplash.com/photo-1583863788434-e58a36330cf0?w=800&auto=format&fit=crop&q=80",
    "rating": 4.9,
    "reviewsCount": 156,
    "description": "Ultra-compact 240W GaN power station. Charge 2 laptops and 2 phones at max speed simultaneously with dynamic ActiveShield 2.0 temperature protection.",
    "features": [
      "Massive 240W total output (140W max single port)",
      "GaNPrime intelligent power allocation",
      "ActiveShield 2.0 3M temp checks/day",
      "Detachable power cord with desktop stand"
    ],
    "badge": "GaN Fast Power",
    "reviews": []
  }
];

const STATS = [
  { icon: "📦", label: "TOTAL PRODUCTS", value: "1,248", change: "+4.2%", up: true, period: "Last 7 days" },
  { icon: "₹", label: "TOTAL REVENUE", value: "₹84,320", change: "+12.5%", up: true, period: "Last 7 days" },
  { icon: "📋", label: "TOTAL ORDERS", value: "142", change: "-1.4%", up: false, period: "Last 7 days" },
  { icon: "👥", label: "CUSTOMERS", value: "3,240", change: "+2.1%", up: true, period: "Last 7 days" },
];

const CATEGORIES = [
  {
    id: 1,
    name: "Electric Product",
    slug: "electric-product",
    icon: "⚡",
    count: 420,
    description: "Headphones, smart devices and gadgets",
    status: "active",
    subCategories: ["Headphones & Earbuds", "Smartwatches & Wearables", "Wireless Chargers & Power", "Speakers & Soundbars"]
  },
  {
    id: 2,
    name: "Shoes Product",
    slug: "shoes-product",
    icon: "👟",
    count: 310,
    description: "Sneakers, athletic shoes, and casual footwear",
    status: "active",
    subCategories: ["Running & Athletic", "Lifestyle Sneakers", "Casual & Slip-ons"]
  },
  {
    id: 3,
    name: "Fashion & Style",
    slug: "fashion-product",
    icon: "👔",
    count: 285,
    description: "T-shirts, hoodies, jackets and sportswear",
    status: "active",
    subCategories: ["Hoodies & Jackets", "T-Shirts & Polos", "Trackpants & Joggers"]
  },
  {
    id: 4,
    name: "Accessories",
    slug: "accessories",
    icon: "🎧",
    count: 145,
    description: "Bags, wallets, watches, cases and fast charge cables",
    status: "active",
    subCategories: ["Cases & Protectors", "Backpacks & Pouches", "Fast Charge Cables", "Cardholders & Wallets"]
  },
  {
    id: 5,
    name: "Home & Living",
    slug: "home-living",
    icon: "🛋️",
    count: 88,
    description: "Modern furniture, smart decor and ambient lighting",
    status: "active",
    subCategories: ["Desk Lights", "Aroma Diffusers"]
  },
];

const CATEGORY_STATS = [
  { icon: "📑", label: "TOTAL CATEGORIES", value: "24", change: "+2 New", up: true, period: "This month" },
  { icon: "🛍️", label: "TOTAL ITEMS", value: "1,248", change: "+4.2%", up: true, period: "Across all categories" },
  { icon: "⚡", label: "TOP CATEGORY", value: "Electric", change: "420 items", up: true, period: "34% of inventory" },
  { icon: "🏷️", label: "ACTIVE TAGS", value: "56", change: "+5.0%", up: true, period: "Active filters" },
];

const TIME_FILTER_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "7days", label: "7 Days" },
  { id: "14days", label: "14 Days" },
  { id: "1month", label: "1 Month" },
  { id: "3months", label: "3 Months" },
  { id: "6months", label: "6 Months" },
  { id: "1year", label: "1 Year" },
  { id: "2years", label: "2 Years" },
  { id: "3years", label: "3 Years" },
  { id: "custom", label: "Custom Range" },
];

const formatDisplayDate = (isoStr) => {
  if (!isoStr) return "";
  const [yyyy, mm, dd] = isoStr.split("-");
  if (!yyyy || !mm || !dd) return "";
  return `${dd}-${mm}-${yyyy}`;
};

const DASHBOARD_DATA_BY_PERIOD = {
  today: {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹24,850", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "38", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "29", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "7", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "2", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "14", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "11", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "6", color: "#e879f9" },
    ]
  },
  "7days": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹1,84,320", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "284", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "238", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "34", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "12", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "196", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "162", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "8", color: "#e879f9" },
    ]
  },
  "14days": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹3,92,400", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "598", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "512", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "62", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "24", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "410", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "338", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "10", color: "#e879f9" },
    ]
  },
  "1month": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹8,45,600", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "1,248", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "1,092", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "114", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "42", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "920", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "784", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "12", color: "#e879f9" },
    ]
  },
  "3months": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹26,14,800", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "3,840", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "3,410", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "285", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "145", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "2,680", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "2,210", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "15", color: "#e879f9" },
    ]
  },
  "6months": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹54,80,000", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "7,920", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "7,180", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "450", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "290", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "5,420", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "4,510", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "18", color: "#e879f9" },
    ]
  },
  "1year": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹1,18,50,000", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "16,420", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "15,120", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "680", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "620", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "11,850", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "9,640", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "24", color: "#e879f9" },
    ]
  },
  "2years": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹2,45,20,000", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "34,800", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "32,150", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "1,120", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "1,530", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "24,600", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "19,840", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "36", color: "#e879f9" },
    ]
  },
  "3years": {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹4,12,80,000", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "58,900", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "54,620", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "1,640", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "2,640", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "42,300", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "33,950", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "48", color: "#e879f9" },
    ]
  },
  custom: {
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: "₹5,14,200", color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: "712", color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: "628", color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: "59", color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: "25", color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: "540", color: "#c084fc" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: "462", color: "#4ade80" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: "10", color: "#e879f9" },
    ]
  }
};

const ORDER_STATUS_CONFIG = {
  "new": { label: "New", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.16)" },
  "packed": { label: "Packed", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.12)" },
  "order placed": { label: "Order Placed", color: "#a78bfa", bg: "rgba(167, 139, 250, 0.12)" },
  "shipped": { label: "Shipped", color: "#818cf8", bg: "rgba(129, 140, 248, 0.12)" },
  "out of delivery": { label: "Out of Delivery", color: "#fbbf24", bg: "rgba(251, 191, 36, 0.12)" },
  "delivered": { label: "Delivered", color: "#34d399", bg: "rgba(52, 211, 153, 0.12)" },
  "cancel": { label: "Cancelled", color: "#f87171", bg: "rgba(248, 113, 113, 0.12)" },
  "replace": { label: "Replacement Requested", color: "#c084fc", bg: "rgba(192, 132, 252, 0.14)" },
  "replacement started": { label: "Replacement Started", color: "#a78bfa", bg: "rgba(167, 139, 250, 0.14)" },
  "replacement accepted": { label: "Replacement Accepted", color: "#34d399", bg: "rgba(52, 211, 153, 0.14)" },
  "replacement rejected": { label: "Replacement Rejected", color: "#f87171", bg: "rgba(248, 113, 113, 0.14)" },
  "replacement completed": { label: "Replacement Completed", color: "#38bdf8", bg: "rgba(56, 189, 248, 0.14)" },
  "return requested": { label: "Return Requested", color: "#fb923c", bg: "rgba(251, 146, 60, 0.14)" },
  "return": { label: "Return Started", color: "#fb923c", bg: "rgba(251, 146, 60, 0.12)" },
  "return accepted": { label: "Return Accepted", color: "#34d399", bg: "rgba(52, 211, 153, 0.14)" },
  "return rejected": { label: "Return Rejected", color: "#f87171", bg: "rgba(248, 113, 113, 0.14)" },
  "refund": { label: "Return Completed", color: "#e879f9", bg: "rgba(232, 121, 249, 0.12)" },
};

const ORDER_STATUS_LIST = [
  "order placed",
  "shipped",
  "out of delivery",
  "delivered",
  "cancel",
  "return requested",
  "return",
  "return accepted",
  "return rejected",
  "refund",
  "replace",
  "replacement started",
  "replacement accepted",
  "replacement rejected",
  "replacement completed",
];

const ALL_ORDERS = [
  { id: "#ORD-9821", customer: "Sahil Bhatia", phone: "+91 98765 43210", email: "sahil@example.com", items: "Airpods Pro Max 2024 (x1)", amount: "₹7,499", paymentType: "Paid", paymentMethod: "UPI (PhonePe)", status: "shipped", shippingMethod: "BlueDart Express", trackingNumber: "BD99281903IN", date: "2026-10-28", time: "Yesterday, 02:30 PM", rating: 5, ratingComment: "The soundstage is breathtaking! Super fast delivery." },
  { id: "#ORD-9740", customer: "Sahil Bhatia", phone: "+91 98765 43210", email: "sahil@example.com", items: "Nike Cyber Carbon Runner (x1)", amount: "₹9,010", paymentType: "Paid", paymentMethod: "Credit Card (Razorpay)", status: "delivered", shippingMethod: "Delhivery Surface", trackingNumber: "DLH88710283", date: "2026-10-14", time: "Oct 14, 2026, 11:20 AM", rating: 5, ratingComment: "Shaved 2 minutes off my 10k! The snap from the carbon plate is real." },
  { id: "#ORD-9924", customer: "Kabir Malhotra", phone: "+91 98711 55443", email: "kabir.m@example.com", items: "MacBook Air M3 (x1)", amount: "₹1,14,900", paymentType: "Paid", paymentMethod: "UPI (PhonePe)", status: "order placed", shippingMethod: "", trackingNumber: "", date: "2026-10-27", time: "Just now, 03:25 PM", rating: null, ratingComment: "" },
  { id: "#ORD-9923", customer: "Priyanka Roy", phone: "+91 98310 99887", email: "priyanka.roy@example.com", items: "Sony WH-1000XM5 (x1)", amount: "₹29,990", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "order placed", shippingMethod: "Pending Courier Assignment", trackingNumber: "TRK-PENDING", date: "2026-10-27", time: "Just now, 03:15 PM", rating: null, ratingComment: "" },
  { id: "#ORD-9922", customer: "Rohan Kapoor", phone: "+91 98101 22334", email: "rohan.k@example.com", items: "Apple iPad Air M2 (x1)", amount: "₹59,900", paymentType: "Paid", paymentMethod: "Credit Card (HDFC)", status: "order placed", shippingMethod: "Pending Courier Assignment", trackingNumber: "TRK-PENDING", date: "2026-10-27", time: "Just now, 02:40 PM", rating: null, ratingComment: "" },
  { id: "#ORD-9921", customer: "Sophia Taylor", phone: "+91 98765 43210", email: "sophia@example.com", items: "Airpods Pro Max (x1)", amount: "₹45,540", paymentType: "Paid", paymentMethod: "UPI (Google Pay)", status: "delivered", shippingMethod: "Express Delivery (BlueDart)", trackingNumber: "BD-98214-IN", date: "2026-10-27", time: "Today, 11:20 AM", rating: 5, ratingComment: "Exceptional audio clarity and lightning fast delivery!" },
  { id: "#ORD-9920", customer: "Marcus Vance", phone: "+91 98234 56789", email: "marcus@example.com", items: "Nike Air Zoom (x2)", amount: "₹26,800", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "out of delivery", shippingMethod: "Delhivery Surface", trackingNumber: "DL-44821-X", date: "2026-10-27", time: "Today, 09:45 AM", rating: null, ratingComment: "" },
  { id: "#ORD-9919", customer: "Elena Rostova", phone: "+91 97112 34567", email: "elena@example.com", items: "Leather Backpack (x1)", amount: "₹15,400", paymentType: "Paid", paymentMethod: "Debit Card (ICICI)", status: "order placed", shippingMethod: "", trackingNumber: "", date: "2026-10-26", time: "Yesterday, 04:15 PM", rating: null, ratingComment: "" },
  { id: "#ORD-9918", customer: "David Kim", phone: "+91 96554 12345", email: "david@example.com", items: "Smart Watch Ultra", amount: "₹67,900", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "cancel", shippingMethod: "Standard Air", trackingNumber: "SA-88310-C", date: "2026-10-25", time: "Oct 25, 2026", rating: null, ratingComment: "" },
  { id: "#ORD-9917", customer: "Ananya Sharma", phone: "+91 98450 98765", email: "ananya@example.com", items: "Running Shoes (x1)", amount: "₹12,490", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "delivered", shippingMethod: "BlueDart Express", trackingNumber: "BD-55923-IN", date: "2026-10-24", time: "Oct 24, 2026", rating: 5, ratingComment: "Perfect fit and very comfortable during long runs." },
  { id: "#ORD-9916", customer: "Liam Johnson", phone: "+91 99887 65432", email: "liam@example.com", items: "Wireless Charger (x2)", amount: "₹8,900", paymentType: "Paid", paymentMethod: "UPI (Paytm)", status: "shipped", shippingMethod: "FedEx Standard", trackingNumber: "FX-30219-B", date: "2026-10-20", time: "Oct 20, 2026", rating: null, ratingComment: "" },
  { id: "#ORD-9915", customer: "Pooja Patel", phone: "+91 98199 88776", email: "pooja@example.com", items: "Noise-Cancel Earbuds", amount: "₹14,200", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "delivered", shippingMethod: "Delhivery Air", trackingNumber: "DL-66120-A", date: "2026-10-15", time: "Oct 15, 2026", rating: 5, ratingComment: "Active noise cancellation works brilliantly!" },
  { id: "#ORD-9914", customer: "Carlos Mendez", phone: "+91 97654 32109", email: "carlos@example.com", items: "Classic Denim Jacket", amount: "₹9,500", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "order placed", shippingMethod: "Ecom Express", trackingNumber: "EC-22910-K", date: "2026-10-02", time: "Oct 02, 2026", rating: null, ratingComment: "" },
  { id: "#ORD-9913", customer: "Zoe Chen", phone: "+91 98333 44556", email: "zoe@example.com", items: "Leather Wallet (x2)", amount: "₹6,400", paymentType: "Paid", paymentMethod: "Net Banking (SBI)", status: "return", shippingMethod: "Reverse Pickup (BlueDart)", trackingNumber: "RP-10029-R", date: "2026-09-18", time: "Sep 18, 2026", rating: 3, ratingComment: "Slight shade variance from website image." },
  { id: "#ORD-9912", customer: "Aarav Mehta", phone: "+91 98200 11223", email: "aarav@example.com", items: "Electric Kettle Pro", amount: "₹7,800", paymentType: "COD", paymentMethod: "Cash on Delivery", status: "delivered", shippingMethod: "DTDC Standard", trackingNumber: "DT-77401-M", date: "2026-08-11", time: "Aug 11, 2026", rating: 5, ratingComment: "Heats water in under 60 seconds, great build." },
  { id: "#ORD-9911", customer: "Emma Wilson", phone: "+91 99400 55667", email: "emma@example.com", items: "Running Sneakers Pro", amount: "₹18,900", paymentType: "Paid", paymentMethod: "Credit Card (Axis)", status: "refund", shippingMethod: "Refund Processed via Bank", trackingNumber: "RF-99412-Z", date: "2026-05-19", time: "May 19, 2026", rating: 2, ratingComment: "Size was smaller than expected, refunded quickly." },
  { id: "#ORD-9910", customer: "Rahul Verma", phone: "+91 98111 22334", email: "rahul@example.com", items: "4K Home Projector", amount: "₹89,000", paymentType: "Paid", paymentMethod: "UPI (BHIM)", status: "delivered", shippingMethod: "Express Delivery (BlueDart)", trackingNumber: "BD-11029-IN", date: "2025-11-04", time: "Nov 04, 2025", rating: 5, ratingComment: "Cinema grade visuals in my living room. Worth every rupee!" },
];

const ORDERS_STATS_BY_PERIOD = {
  today: [
    { icon: "📦", label: "TOTAL ORDERS", value: "38", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "28", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "10", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "29", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "7", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "2", color: "#f87171" }
  ],
  "7days": [
    { icon: "📦", label: "TOTAL ORDERS", value: "284", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "216", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "68", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "238", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "34", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "12", color: "#f87171" }
  ],
  "14days": [
    { icon: "📦", label: "TOTAL ORDERS", value: "598", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "462", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "136", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "512", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "62", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "24", color: "#f87171" }
  ],
  "1month": [
    { icon: "📦", label: "TOTAL ORDERS", value: "1,248", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "964", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "284", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "1,092", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "114", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "42", color: "#f87171" }
  ],
  "3months": [
    { icon: "📦", label: "TOTAL ORDERS", value: "3,840", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "2,980", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "860", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "3,410", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "285", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "145", color: "#f87171" }
  ],
  "6months": [
    { icon: "📦", label: "TOTAL ORDERS", value: "7,920", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "6,180", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "1,740", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "7,180", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "450", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "290", color: "#f87171" }
  ],
  "1year": [
    { icon: "📦", label: "TOTAL ORDERS", value: "16,420", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "12,940", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "3,480", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "15,120", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "680", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "620", color: "#f87171" }
  ],
  "2years": [
    { icon: "📦", label: "TOTAL ORDERS", value: "34,800", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "27,500", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "7,300", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "32,150", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "1,120", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "1,530", color: "#f87171" }
  ],
  "3years": [
    { icon: "📦", label: "TOTAL ORDERS", value: "58,900", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "46,800", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "12,100", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "54,620", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "1,640", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "2,640", color: "#f87171" }
  ],
  custom: [
    { icon: "📦", label: "TOTAL ORDERS", value: "712", color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: "548", color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: "164", color: "#f59e0b" },
    { icon: "✅", label: "DELIVERED", value: "628", color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: "59", color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: "25", color: "#f87171" }
  ],
};

/* ═══════════════════ Order Details Subpage Component ═══════════════════ */
function OrderDetailsSubpage({ ordersList, updateOrderField, isLoading = false }) {
  const { orderId } = useParams();
  const navigate = useNavigate();

  // Find order by matching raw ID or decoded ID (with or without #)
  const decodedId = decodeURIComponent(orderId || "");
  const order = ordersList.find(
    o => o.id === decodedId || o.id === `#${decodedId}` || o.id.replace("#", "") === decodedId.replace("#", "")
  );

  // Local draft state for fulfillment fields so changes are only applied upon clicking Submit
  const getTodayIsoDate = () => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const toIsoDateInput = (val) => {
    if (!val) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
    const ddmmyyyy = String(val).match(/^(\d{2})-(\d{2})-(\d{4})$/);
    if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
    const parsed = new Date(val);
    if (Number.isNaN(parsed.getTime())) return "";
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const dd = String(parsed.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const formatEstimatedDateLabel = (isoStr) => {
    if (!isoStr) return "";
    const [yyyy, mm, dd] = isoStr.split("-");
    if (!yyyy || !mm || !dd) return isoStr;
    return `${dd}-${mm}-${yyyy}`;
  };

  const [statusVal, setStatusVal] = useState(order ? order.status : "order placed");
  const [shippingVal, setShippingVal] = useState(order ? (order.shippingMethod || "") : "");
  const [trackingVal, setTrackingVal] = useState(order ? (order.trackingNumber || "") : "");
  const [trackingUrlVal, setTrackingUrlVal] = useState(order ? (order.trackingUrl || "") : "");
  const [showShippingToCustomerVal, setShowShippingToCustomerVal] = useState(
    order ? (order.showShippingToCustomer !== false) : true
  );
  const [showTrackingToCustomerVal, setShowTrackingToCustomerVal] = useState(
    order ? (order.showTrackingToCustomer !== false) : true
  );
  const [estimatedDeliveryVal, setEstimatedDeliveryVal] = useState(
    order ? toIsoDateInput(order.estimatedDelivery) : ""
  );
  const [statusNoteVal, setStatusNoteVal] = useState("");
  const [statusAttachments, setStatusAttachments] = useState([]);
  const [formError, setFormError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Sync state if order or its live status changes
  useEffect(() => {
    if (order) {
      setStatusVal(order.status);
      setShippingVal(order.shippingMethod || "");
      setTrackingVal(order.trackingNumber || "");
      setTrackingUrlVal(order.trackingUrl || "");
      setShowShippingToCustomerVal(order.showShippingToCustomer !== false);
      setShowTrackingToCustomerVal(order.showTrackingToCustomer !== false);
      setEstimatedDeliveryVal(toIsoDateInput(order.estimatedDelivery));
      setFormError("");
      setSaveSuccess(false);
    }
  }, [order?.id, order?.status]);

  if (isLoading && !order) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📦</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Order Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested order ID <code>{decodedId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/orders")}>
          ← Back to Orders
        </button>
      </div>
    );
  }

  const currentStatusConf = ORDER_STATUS_CONFIG[order.status] || {
    label: order.status,
    color: "#a78bfa",
    bg: "rgba(167, 139, 250, 0.12)",
  };

  const isExempt = statusVal === "new" || statusVal === "packed" || statusVal === "order placed" || statusVal === "cancel";

  const handleStatusChange = (newStatus) => {
    setStatusVal(newStatus);
    setFormError("");
    setSaveSuccess(false);
    if (newStatus === "new" || newStatus === "packed" || newStatus === "order placed" || newStatus === "cancel") {
      setShippingVal("");
      setTrackingVal("");
      setTrackingUrlVal("");
    }
  };

  const normalizeTrackingUrl = (val) => {
    const trimmed = String(val || "").trim();
    if (!trimmed) return "";
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return trimmed;
    return `https://${trimmed}`;
  };

  const isValidTrackingUrl = (val) => {
    const trimmed = String(val || "").trim();
    if (!trimmed) return true;
    if (/\s/.test(trimmed)) return false;
    try {
      const parsed = new URL(normalizeTrackingUrl(trimmed));
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
      const host = parsed.hostname || "";
      if (host === "localhost") return true;
      const parts = host.split(".");
      return parts.length >= 2 && parts.every(Boolean) && parts[parts.length - 1].length >= 2;
    } catch {
      return false;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    setSaveSuccess(false);

    // Except for 'new' and 'packed', all three fields are compulsory
    if (!isExempt) {
      if (!shippingVal.trim()) {
        const statusLabel = ORDER_STATUS_CONFIG[statusVal]?.label || statusVal;
        setFormError(`Shipping Method is compulsory for status "${statusLabel}". Please enter the shipping method to update status.`);
        return;
      }
      if (trackingUrlVal.trim() && !isValidTrackingUrl(trackingUrlVal)) {
        setFormError("Please enter a valid Tracking Order Link (e.g. www.bluedart.com or https://track.bluedart.com/...).");
        return;
      }
    }

    if (estimatedDeliveryVal && estimatedDeliveryVal < getTodayIsoDate()) {
      setFormError("Estimated delivery date cannot be before today. Please select today or a future date.");
      return;
    }

    const isRejectedStatus = statusVal === "return rejected" || statusVal === "replacement rejected";
    if (isRejectedStatus) {
      if (!statusNoteVal.trim()) {
        setFormError("Reason / note is required when rejecting a return or replacement.");
        return;
      }
      if (statusAttachments.length < 1 || statusAttachments.length > 5) {
        setFormError("Please attach at least 1 photo or video (max 5) when rejecting a return or replacement.");
        return;
      }
    }

    // Apply all updates atomically in a single request
    updateOrderField(order.id, {
      status: statusVal,
      shippingMethod: isExempt ? "" : shippingVal.trim(),
      trackingNumber: isExempt ? "" : trackingVal.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""),
      trackingUrl: isExempt ? "" : normalizeTrackingUrl(trackingUrlVal),
      showShippingToCustomer: showShippingToCustomerVal,
      showTrackingToCustomer: showTrackingToCustomerVal,
      estimatedDelivery: estimatedDeliveryVal ? formatEstimatedDateLabel(estimatedDeliveryVal) : "",
      ...(statusNoteVal.trim() ? { note: statusNoteVal.trim() } : {}),
      ...(statusAttachments.length > 0 ? { attachments: statusAttachments } : {}),
      ...(isRejectedStatus ? { requireAttachments: true } : {}),
    });
    setStatusNoteVal("");
    setStatusAttachments([]);

    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
    }, 4000);
  };

  return (
    <div className="order-details-subpage" style={{ paddingBottom: "3rem" }}>
      {/* Subpage Header with Back Navigation */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => navigate("/orders")}
          >
            ← Back to Orders
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <h1 className="page-title" style={{ margin: 0 }}>Order Details</h1>
              <span
                style={{
                  fontSize: "1.1rem",
                  fontWeight: 700,
                  color: "var(--purple-light)",
                  background: "var(--purple-bg)",
                  padding: "2px 10px",
                  borderRadius: "6px",
                  border: "1px solid rgba(167, 139, 250, 0.3)",
                }}
              >
                {order.id}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              Placed on {order.time || order.date} • Reference ID: {order.id}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "20px",
              fontSize: "0.82rem",
              fontWeight: 700,
              color: currentStatusConf.color,
              background: currentStatusConf.bg,
              border: `1px solid ${currentStatusConf.color}40`,
            }}
          >
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: currentStatusConf.color }} />
            {currentStatusConf.label.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Main Grid: Info Cards + Action / Edit Panels */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "1.25rem",
          marginBottom: "1.5rem",
        }}
      >
        {/* Customer & Contact Card */}
        <div className="stat-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.6rem" }}>
            <span style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.88rem" }}>👤 Customer Information</span>
            <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
              {order.customerId ? "Verified Account" : "Guest Checkout"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "#fff" }}>
              {order.customer || order.shippingAddress?.recipientName || order.shippingAddress?.name || "Customer"}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.9rem", color: "var(--purple-light)", fontWeight: 600 }}>
              <span>📞 Phone:</span>
              <span style={{ userSelect: "all" }}>{order.phone || order.shippingAddress?.phone || "—"}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "var(--text-muted)" }}>
              <span>✉️ Email:</span>
              <span style={{ userSelect: "all" }}>{order.email || "—"}</span>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "0.25rem", lineHeight: 1.5 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap", marginBottom: "2px" }}>
                <span>📍 <strong>Delivery Address:</strong></span>
                {(order.shippingAddress?.title || order.shippingAddress?.label || order.shippingAddress?.addressType) && (
                  <span
                    style={{
                      fontSize: "0.7rem",
                      fontWeight: 700,
                      color: "#c084fc",
                      background: "rgba(139, 92, 246, 0.16)",
                      border: "1px solid rgba(139, 92, 246, 0.35)",
                      padding: "1px 6px",
                      borderRadius: "6px",
                    }}
                  >
                    {order.shippingAddress.title || order.shippingAddress.label || order.shippingAddress.addressType}
                  </span>
                )}
              </div>
              {(() => {
                const addr = order.shippingAddress;
                if (!addr) return "No delivery address provided";
                if (typeof addr === "string") return addr;
                const formatted = [addr.address, addr.city, addr.state, addr.pincode]
                  .filter(Boolean)
                  .join(", ");
                return formatted || "No delivery address provided";
              })()}
            </div>
          </div>
        </div>

        {/* Order Summary Card */}
        <div className="stat-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.6rem" }}>
            <span style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.88rem" }}>💳 Payment &amp; Items</span>
            <span style={{
              fontSize: "0.75rem",
              color: order.paymentType === "COD" ? "#f59e0b" : "#34d399",
              background: order.paymentType === "COD" ? "rgba(245, 158, 11, 0.12)" : "rgba(52, 211, 153, 0.12)",
              padding: "2px 8px",
              borderRadius: "6px",
              fontWeight: 600,
            }}>
              {order.paymentType === "COD" ? "Cash on Delivery (COD)" : "Prepaid (Online)"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Payment Mode:</span>
              <span style={{ color: "#38bdf8", fontWeight: 700, fontSize: "0.88rem" }}>
                {order.paymentMethod || (order.paymentType === "COD" ? "Cash on Delivery" : "Online Prepaid")}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", flexShrink: 0 }}>Ordered Items:</span>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-end", minWidth: 0, flex: 1 }}>
                {String(order.items || "")
                  .split(/(?<=\(x\d+\)),\s*/)
                  .filter(Boolean)
                  .map((entry, idx) => {
                    const match = entry.match(/^(.*?)\s*(?:\[([^\]]+)\])?\s*\(x(\d+)\)\s*$/);
                    const itemName = match ? match[1].trim() : entry.trim();
                    const itemColor = match && match[2] ? match[2].trim() : null;
                    const itemQty = match ? match[3] : null;
                    return (
                      <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", maxWidth: "100%", padding: "4px 0" }}>
                        <span
                          title={wrapTooltip(itemName) + (itemColor ? `\nColor: ${itemColor}` : "") + (itemQty ? `\nQty: ${itemQty}` : "")}
                          style={{
                            color: "#f5f5f7",
                            fontWeight: 500,
                            fontSize: "0.86rem",
                            maxWidth: "300px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            lineHeight: 1.3,
                          }}
                        >
                          {itemName}
                        </span>
                        {(itemColor || itemQty) && (
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            {itemColor && (
                              <span
                                style={{
                                  fontSize: "0.7rem",
                                  fontWeight: 600,
                                  color: "#64d2ff",
                                  background: "rgba(10, 132, 255, 0.14)",
                                  padding: "2px 8px",
                                  borderRadius: "9999px",
                                  lineHeight: 1.2,
                                }}
                              >
                                {itemColor}
                              </span>
                            )}
                            {itemQty && (
                              <span
                                style={{
                                  fontSize: "0.7rem",
                                  fontWeight: 600,
                                  color: "#f5f5f7",
                                  background: "rgba(255, 255, 255, 0.1)",
                                  padding: "2px 8px",
                                  borderRadius: "9999px",
                                  lineHeight: 1.2,
                                }}
                              >
                                Qty: {itemQty}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Subtotal:</span>
              <span style={{ color: "#fff" }}>{formatCurrencyString(order.subtotal ?? order.amount)}</span>
            </div>
            {(order.couponCode || Number(order.discount || 0) > 0) && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <span>Coupon Applied:</span>
                  {order.couponCode && (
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
                      {order.couponCode}
                    </span>
                  )}
                </span>
                <span style={{ color: "#34d399", fontWeight: 700 }}>
                  -{formatCurrencyString(order.discount || 0)}
                </span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Shipping Fee:</span>
              <span style={{ color: Number(order.shipping || 0) > 0 ? "#fff" : "#34d399", fontWeight: 600 }}>
                {Number(order.shipping || 0) > 0 ? formatCurrencyString(order.shipping) : "FREE"}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px dashed var(--border-color)", paddingTop: "0.5rem", marginTop: "0.25rem" }}>
              <span style={{ color: "var(--text-primary)", fontWeight: 700, fontSize: "1rem" }}>
                {order.paymentType === "COD" ? "Payable on Delivery:" : "Total Paid:"}
              </span>
              <span style={{ color: "var(--purple-light)", fontWeight: 800, fontSize: "1.2rem" }}>
                {formatCurrencyString(order.amount)} <span style={{ fontSize: "0.85rem", fontWeight: 600, color: order.paymentType === "COD" ? "#f59e0b" : "#34d399" }}>({order.paymentType || "Paid"})</span>
              </span>
            </div>
          </div>
        </div>

        {/* Customer Rating & Review Card */}
        {(() => {
          const isDeliveryOrReturn = order.status === "delivered" || order.status === "return" || order.status === "refund";
          return (
            <div className="stat-card" style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.6rem" }}>
                <span style={{ fontWeight: 600, color: "var(--text-secondary)", fontSize: "0.88rem" }}>⭐ Order &amp; Delivery Rating</span>
                <span style={{
                  fontSize: "0.75rem",
                  color: isDeliveryOrReturn && order.rating ? "#fbbf24" : "var(--text-muted)",
                  background: isDeliveryOrReturn && order.rating ? "rgba(245, 158, 11, 0.12)" : "rgba(255, 255, 255, 0.05)",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontWeight: 600,
                }}>
                  {!isDeliveryOrReturn ? "Pending Delivery" : order.rating ? `${order.rating} / 5 Stars` : "Not Rated Yet"}
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                {isDeliveryOrReturn ? (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ display: "flex", gap: "3px", fontSize: "1.3rem" }}>
                        {[1, 2, 3, 4, 5].map(star => (
                          <span
                            key={star}
                            style={{
                              color: star <= (order.rating || 0) ? "#fbbf24" : "#4b5563",
                            }}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <span style={{ fontSize: "1.1rem", fontWeight: 800, color: order.rating ? "#fff" : "var(--text-muted)" }}>
                        {order.rating ? `${order.rating}.0` : "Not Rated"}
                      </span>
                    </div>
                    <div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "4px" }}>Customer Feedback:</div>
                      <div style={{
                        fontSize: "0.88rem",
                        color: order.ratingComment ? "var(--text-primary)" : "var(--text-muted)",
                        fontStyle: order.ratingComment ? "normal" : "italic",
                        background: "rgba(255, 255, 255, 0.02)",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid var(--border-color)",
                      }}>
                        {order.ratingComment || "No written review submitted yet by the customer."}
                      </div>
                    </div>
                  </>
                ) : (
                  <div style={{ padding: "0.75rem 0", color: "var(--text-muted)", fontSize: "0.84rem" }}>
                    <span>🚚 Ratings &amp; customer reviews are unlocked once the order reaches <strong>Delivered</strong> or <strong>Return</strong> status.</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Manual Editable Fields Section with Form Validation & Submit Button */}
      <form
        onSubmit={handleSubmit}
        className="dashboard-filter-card"
        style={{
          padding: "1.5rem",
          borderRadius: "12px",
          marginBottom: "1.5rem",
        }}
      >
        <div style={{ marginBottom: "1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
          <div>
            <h3 style={{ margin: "0 0 0.25rem", color: "#fff", fontSize: "1.05rem", display: "flex", alignItems: "center", gap: "8px" }}>
              <span>✏️ Manage Order Status &amp; Fulfillment</span>
            </h3>
            <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.82rem" }}>
              Update order status, shipping method, and tracking number. Click Submit to save changes.
            </p>
          </div>
        </div>

        {/* Validation Error Banner */}
        {formError && (
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              borderRadius: "8px",
              color: "#fca5a5",
              fontSize: "0.88rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>⚠️</span>
            <span>{formError}</span>
          </div>
        )}

        {/* Success Confirmation Banner */}
        {saveSuccess && (
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "rgba(52, 211, 153, 0.15)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#34d399",
              fontSize: "0.88rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>✅</span>
            <span>Order status and fulfillment details updated successfully!</span>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1.25rem",
            alignItems: "start",
          }}
        >
          {/* Order Status Select */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Order Status: <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              value={statusVal}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={{
                background: "var(--bg-input, #1e2230)",
                color: "#fff",
                border: "1px solid var(--border-color, #2d3348)",
                borderRadius: "8px",
                padding: "0.6rem 0.8rem",
                fontSize: "0.88rem",
                cursor: "pointer",
              }}
            >
              {ORDER_STATUS_LIST.map((st) => (
                <option key={st} value={st} style={{ background: "#161922", color: "#fff" }}>
                  {ORDER_STATUS_CONFIG[st]?.label || st}
                </option>
              ))}
            </select>
          </div>

          {/* Shipping Method Input */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Shipping Method: {!isExempt && <span style={{ color: "#ef4444" }}>*</span>}
              </label>
              {isExempt && (
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  🔒 Locked in {ORDER_STATUS_CONFIG[statusVal]?.label || statusVal}
                </span>
              )}
            </div>
            <input
              type="text"
              value={shippingVal}
              placeholder={isExempt ? "Available once shipped" : "e.g. Express Delivery (BlueDart)"}
              disabled={isExempt}
              onChange={(e) => {
                setShippingVal(e.target.value);
                setFormError("");
              }}
              style={{
                background: isExempt ? "rgba(255, 255, 255, 0.03)" : "var(--bg-input, #1e2230)",
                color: isExempt ? "var(--text-muted)" : "#fff",
                border: formError && !isExempt && !shippingVal.trim() ? "1px solid #ef4444" : "1px solid var(--border-color, #2d3348)",
                borderRadius: "8px",
                padding: "0.6rem 0.8rem",
                fontSize: "0.88rem",
                cursor: isExempt ? "not-allowed" : "text",
                opacity: isExempt ? 0.6 : 1,
              }}
            />
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.76rem",
                color: isExempt ? "var(--text-muted)" : "var(--text-secondary)",
                cursor: isExempt ? "not-allowed" : "pointer",
                opacity: isExempt ? 0.6 : 1,
                marginTop: "2px",
              }}
            >
              <input
                type="checkbox"
                checked={showShippingToCustomerVal}
                disabled={isExempt}
                onChange={(e) => setShowShippingToCustomerVal(e.target.checked)}
                style={{ accentColor: "#8b5cf6", cursor: isExempt ? "not-allowed" : "pointer" }}
              />
              <span>Display to customer</span>
            </label>
          </div>

          {/* Tracking Number Input */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Tracking Number: <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
              </label>
              {isExempt && (
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  🔒 Locked in {ORDER_STATUS_CONFIG[statusVal]?.label || statusVal}
                </span>
              )}
            </div>
            <input
              type="text"
              value={trackingVal}
              placeholder={isExempt ? "Available once shipped" : "e.g. BD98214IN"}
              disabled={isExempt}
              onChange={(e) => {
                setTrackingVal(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
                setFormError("");
              }}
              style={{
                background: isExempt ? "rgba(255, 255, 255, 0.03)" : "var(--bg-input, #1e2230)",
                color: isExempt ? "var(--text-muted)" : "#fff",
                border: "1px solid var(--border-color, #2d3348)",
                borderRadius: "8px",
                padding: "0.6rem 0.8rem",
                fontSize: "0.88rem",
                fontFamily: "monospace",
                cursor: isExempt ? "not-allowed" : "text",
                opacity: isExempt ? 0.6 : 1,
              }}
            />
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "0.76rem",
                color: isExempt ? "var(--text-muted)" : "var(--text-secondary)",
                cursor: isExempt ? "not-allowed" : "pointer",
                opacity: isExempt ? 0.6 : 1,
                marginTop: "2px",
              }}
            >
              <input
                type="checkbox"
                checked={showTrackingToCustomerVal}
                disabled={isExempt}
                onChange={(e) => setShowTrackingToCustomerVal(e.target.checked)}
                style={{ accentColor: "#8b5cf6", cursor: isExempt ? "not-allowed" : "pointer" }}
              />
              <span>Display to customer</span>
            </label>
          </div>

          {/* Tracking Order Link Input (Editable after shipped, same as Shipping & Tracking) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Tracking Order Link: <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
              </label>
              {isExempt && (
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                  🔒 Locked in {ORDER_STATUS_CONFIG[statusVal]?.label || statusVal}
                </span>
              )}
            </div>
            <input
              type="text"
              value={trackingUrlVal}
              placeholder={isExempt ? "Available once shipped" : "e.g. https://track.carrier.com/..."}
              disabled={isExempt}
              onChange={(e) => {
                setTrackingUrlVal(e.target.value);
                setFormError("");
              }}
              style={{
                background: isExempt ? "rgba(255, 255, 255, 0.03)" : "var(--bg-input, #1e2230)",
                color: isExempt ? "var(--text-muted)" : "#fff",
                border:
                  !isExempt && trackingUrlVal.trim() && !isValidTrackingUrl(trackingUrlVal)
                    ? "1px solid #ef4444"
                    : "1px solid var(--border-color, #2d3348)",
                borderRadius: "8px",
                padding: "0.6rem 0.8rem",
                fontSize: "0.88rem",
                cursor: isExempt ? "not-allowed" : "text",
                opacity: isExempt ? 0.6 : 1,
              }}
            />
          </div>

          {/* Estimated Delivery Date Input (Optional, Today/Future Only) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Estimated Delivery Date: <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
              </label>
              {estimatedDeliveryVal && (
                <button
                  type="button"
                  onClick={() => {
                    setEstimatedDeliveryVal("");
                    setFormError("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    fontSize: "0.72rem",
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            <div className="custom-form-date-field">
              <span className={`date-field-display-text ${!estimatedDeliveryVal ? "placeholder" : ""}`}>
                {estimatedDeliveryVal ? formatEstimatedDateLabel(estimatedDeliveryVal) : "dd-mm-yyyy"}
              </span>
              <input
                type="date"
                value={estimatedDeliveryVal}
                min={getTodayIsoDate()}
                className={formError && estimatedDeliveryVal && estimatedDeliveryVal < getTodayIsoDate() ? "input-error" : ""}
                onClick={(e) => {
                  if (typeof e.target.showPicker === "function") {
                    try { e.target.showPicker(); } catch { }
                  }
                }}
                onChange={(e) => {
                  setEstimatedDeliveryVal(e.target.value);
                  setFormError("");
                }}
              />
            </div>
          </div>
        </div>

        {/* Note & Attachments for Return / Replacement Status */}
        {(statusVal.includes("return") || statusVal.includes("replace") || statusVal === "refund") && (() => {
          const isRejectedStatus = statusVal === "return rejected" || statusVal === "replacement rejected";
          return (
            <div style={{ marginTop: "1rem", display: "flex", flexDirection: "column", gap: "0.75rem" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                  Return / Replacement Note {isRejectedStatus && <span style={{ color: "#ef4444" }}>*</span>}:{" "}
                  <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 400 }}>
                    ({isRejectedStatus ? "Required" : "Optional"} — visible in Tracking History)
                  </span>
                </label>
                <textarea
                  rows={2}
                  value={statusNoteVal}
                  onChange={(e) => {
                    setStatusNoteVal(e.target.value);
                    if (formError) setFormError("");
                  }}
                  placeholder="e.g., Pickup scheduled, replacement approved, rejection reason..."
                  style={{
                    background: "var(--bg-input, #1e2230)",
                    color: "#fff",
                    border: formError && isRejectedStatus && !statusNoteVal.trim() ? "1px solid #ef4444" : "1px solid var(--border-color, #2d3348)",
                    borderRadius: "8px",
                    padding: "0.6rem 0.8rem",
                    fontSize: "0.86rem",
                    resize: "vertical",
                  }}
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                    Photo / Video Attachments {isRejectedStatus && <span style={{ color: "#ef4444" }}>*</span>}
                  </label>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                    {statusAttachments.length}/5 ({isRejectedStatus ? "Min 1, Max 5" : "Optional, Max 5"})
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*,video/*"
                  multiple
                  disabled={statusAttachments.length >= 5}
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    e.target.value = "";
                    if (files.length === 0) return;
                    const invalid = files.find(
                      (f) => !String(f.type || "").startsWith("image/") && !String(f.type || "").startsWith("video/")
                    );
                    if (invalid) {
                      setFormError("Only photo and video files are allowed.");
                      return;
                    }
                    if (statusAttachments.length + files.length > 5) {
                      setFormError("Maximum 5 attachments allowed.");
                      return;
                    }
                    setFormError("");
                    files.forEach((file) => {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const dataUrl = ev.target?.result;
                        if (!dataUrl) return;
                        setStatusAttachments((prev) => {
                          if (prev.length >= 5) return prev;
                          return [
                            ...prev,
                            {
                              name: file.name,
                              type: String(file.type || "").startsWith("video/") ? "video" : "image",
                              dataUrl,
                            },
                          ];
                        });
                      };
                      reader.readAsDataURL(file);
                    });
                  }}
                  style={{
                    width: "100%",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.04)",
                    border: formError && isRejectedStatus && statusAttachments.length === 0 ? "1px solid #ef4444" : "1px dashed rgba(139, 92, 246, 0.45)",
                    color: "#cbd5e1",
                    fontSize: "0.8rem",
                    boxSizing: "border-box",
                  }}
                />
                {statusAttachments.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "4px" }}>
                    {statusAttachments.map((att, idx) => (
                      <div key={idx} style={{ position: "relative", width: "72px", height: "72px" }}>
                        {att.type === "video" ? (
                          <video
                            src={att.dataUrl}
                            style={{ width: "72px", height: "72px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-color, #2d3348)" }}
                          />
                        ) : (
                          <img
                            src={att.dataUrl}
                            alt={att.name}
                            style={{ width: "72px", height: "72px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border-color, #2d3348)" }}
                          />
                        )}
                        <button
                          type="button"
                          onClick={() => setStatusAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          title="Remove attachment"
                          style={{
                            position: "absolute",
                            top: "-6px",
                            right: "-6px",
                            width: "20px",
                            height: "20px",
                            borderRadius: "50%",
                            background: "#ef4444",
                            color: "#fff",
                            border: "none",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Submit Button Section */}
        <div
          style={{
            marginTop: "1.5rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border-color, #2d3348)",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <button
            type="submit"
            className="btn btn-primary"
            style={{
              padding: "0.6rem 1.6rem",
              fontWeight: 600,
              fontSize: "0.9rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <span>💾</span> Submit Changes
          </button>
        </div>
      </form>
    </div>
  );
}

/* ═══════════════════ Product Details Subpage Component ═══════════════════ */
function ProductDetailsSubpage({ productsList, isLoading = false }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [previewIdx, setPreviewIdx] = useState(null);

  const product = productsList.find(p => String(p.id) === String(productId));

  if (isLoading && !product) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading product details...
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🛍️</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Product Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested product ID <code>{productId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/products")}>
          ← Back to Products
        </button>
      </div>
    );
  }

  const mediaList = product.mediaFiles && product.mediaFiles.length > 0
    ? product.mediaFiles
    : product.img && (product.img.startsWith("http") || product.img.startsWith("data:"))
      ? [{ type: "image", url: product.img, name: product.name }]
      : [];

  return (
    <div className="product-details-subpage" style={{ paddingBottom: "3rem", maxWidth: "1100px", margin: "0 auto" }}>
      {/* Header with Back button & Edit / Archive Product actions */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => navigate("/products")}
          >
            ← Back to Products
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <h1 className="page-title" style={{ margin: 0 }}>Product Details</h1>
              <span
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "var(--purple-light)",
                  background: "var(--purple-bg)",
                  padding: "3px 10px",
                  borderRadius: "6px",
                  border: "1px solid rgba(167, 139, 250, 0.3)",
                  fontFamily: "monospace",
                }}
              >
                {product.sku}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              Added on {product.date} • Catalog ID: #{product.id}
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => navigate(`/products/${product.id}/edit`)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "0.55rem 1.25rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <span>✏️</span>
            <span>Edit Product</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Info Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
          gap: "1.25rem",
          marginBottom: "1.5rem",
        }}
      >
        {/* Basic Information Card */}
        <div className="stat-card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "14px",
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--border-color)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2rem",
                overflow: "hidden",
                flexShrink: 0,
              }}
            >
              {product.img && (product.img.startsWith("http") || product.img.startsWith("data:")) ? (
                <img src={product.img} alt={product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              ) : (
                product.img || "🛍️"
              )}
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <h2 style={{ margin: "0 0 0.3rem", fontSize: "1.2rem", color: "#fff", fontWeight: 700, wordBreak: "break-word" }}>
                {product.name}
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "0.82rem", color: "var(--text-muted)", background: "rgba(255, 255, 255, 0.04)", padding: "2px 8px", borderRadius: "6px" }}>
                  📂 {product.category || "Uncategorized"}{product.subCategory ? ` › ${product.subCategory}` : ""}
                </span>
                <span className={`status-badge status-${product.status}`}>
                  <span className="status-dot" />
                  {product.status ? product.status.toUpperCase() : "ACTIVE"}
                </span>
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--border-color)", paddingTop: "0.85rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", fontWeight: 600 }}>Description:</div>
            <div
              style={{
                fontSize: "0.88rem",
                color: product.description ? "var(--text-primary)" : "var(--text-muted)",
                fontStyle: product.description ? "normal" : "italic",
                lineHeight: 1.5,
                background: "rgba(255, 255, 255, 0.02)",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-color)",
                whiteSpace: "pre-line",
              }}
            >
              {product.description || "No detailed description provided for this product yet."}
            </div>
          </div>
        </div>

        {/* Pricing, Inventory & Ratings Card */}
        <div className="stat-card" style={{ padding: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ fontWeight: 700, color: "var(--text-secondary)", fontSize: "0.92rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.6rem" }}>
            💰 Pricing, Stock &amp; Ratings
          </div>

          <div className="responsive-pair-grid">
            <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "12px", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "4px" }}>ACTUAL PRICE</div>
              <div style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--purple-light)" }}>
                {formatCurrencyString(product.price || "₹0")}
              </div>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "12px", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "4px" }}>SELL / CUT PRICE</div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)" }}>
                {product.sellPrice ? formatCurrencyString(product.sellPrice) : "—"}
              </div>
            </div>

            <div style={{ background: "rgba(255, 255, 255, 0.02)", padding: "12px", borderRadius: "10px", border: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "4px" }}>CURRENT STOCK</div>
              <div
                style={{
                  fontSize: "1.25rem",
                  fontWeight: 800,
                  color: Number(product.stock) === 0 ? "#f87171" : Number(product.stock) < 10 ? "#fbbf24" : "#34d399",
                }}
              >
                {product.stock} <span style={{ fontSize: "0.8rem", fontWeight: 500, color: "var(--text-muted)" }}>units</span>
              </div>
            </div>

            <div
              onClick={() => navigate(`/products/${product.id}/reviews`)}
              title="Click to view all customer reviews and ratings"
              style={{
                background: "rgba(245, 158, 11, 0.05)",
                padding: "12px",
                borderRadius: "10px",
                border: "1px solid rgba(245, 158, 11, 0.25)",
                cursor: "pointer",
                transition: "all 0.2s ease",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
              onMouseEnter={e => {
                e.currentTarget.style.background = "rgba(245, 158, 11, 0.12)";
                e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.45)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={e => {
                e.currentTarget.style.background = "rgba(245, 158, 11, 0.05)";
                e.currentTarget.style.borderColor = "rgba(245, 158, 11, 0.25)";
                e.currentTarget.style.transform = "none";
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <span style={{ fontSize: "0.76rem", color: "#fbbf24", fontWeight: 700 }}>CUSTOMER RATING</span>
                {(product.reviewsCount || 0) > 0 && (
                  <span style={{ fontSize: "0.74rem", color: "var(--purple-light)", fontWeight: 600 }}>View All →</span>
                )}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ color: "#fbbf24", fontSize: "1.1rem" }}>★</span>
                <span style={{ fontSize: "1.2rem", fontWeight: 800, color: "#fff" }}>
                  {Number(product.rating || 0).toFixed(1)}
                </span>
                <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                  ({product.reviewsCount || 0} reviews)
                </span>
              </div>
            </div>
          </div>

          {Array.isArray(product.features) && product.features.length > 0 && (
            <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "0.6rem", fontWeight: 700 }}>
                KEY HIGHLIGHTS ({product.features.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {product.features.map((f, idx) => (
                  <span
                    key={`${f}-${idx}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "0.35rem 0.75rem",
                      borderRadius: "8px",
                      background: "rgba(56, 189, 248, 0.1)",
                      border: "1px solid rgba(56, 189, 248, 0.3)",
                      fontSize: "0.82rem",
                      color: "#7dd3fc",
                      fontWeight: 600,
                    }}
                  >
                    • {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(product.highlights) && product.highlights.length > 0 && (
            <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "0.6rem", fontWeight: 700 }}>
                DELIVERY & ASSURANCE HIGHLIGHTS ({product.highlights.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {product.highlights.map((h, idx) => (
                  <span
                    key={`${h}-${idx}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "0.35rem 0.75rem",
                      borderRadius: "8px",
                      background: "rgba(52, 211, 153, 0.1)",
                      border: "1px solid rgba(52, 211, 153, 0.3)",
                      fontSize: "0.82rem",
                      color: "#34d399",
                      fontWeight: 600,
                    }}
                  >
                    ✓ {h}
                  </span>
                ))}
              </div>
            </div>
          )}

          {Array.isArray(product.colorVariants) && product.colorVariants.length > 0 && (
            <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--border-color)" }}>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginBottom: "0.6rem", fontWeight: 700 }}>
                COLOR VARIANTS ({product.colorVariants.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                {product.colorVariants.map((v, idx) => (
                  <span
                    key={`${v.color}-${idx}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "0.35rem 0.75rem",
                      borderRadius: "8px",
                      background: "rgba(139, 92, 246, 0.12)",
                      border: "1px solid rgba(139, 92, 246, 0.3)",
                      fontSize: "0.82rem",
                      color: "#fff",
                      fontWeight: 600,
                    }}
                  >
                    <span>{v.color}</span>
                    {Number(v.price) > 0 && (
                      <>
                        <span style={{ color: "var(--text-muted)" }}>•</span>
                        <span style={{ color: "#c4b5fd" }}>{formatINR(v.price)}</span>
                      </>
                    )}
                    <span style={{ color: "var(--text-muted)" }}>•</span>
                    <span style={{ color: Number(v.stock) === 0 ? "#f87171" : "#34d399" }}>
                      {v.stock} units
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Media Gallery / Uploaded Assets Section */}
      <div className="stat-card" style={{ padding: "1.5rem" }}>
        <div style={{ marginBottom: "1rem" }}>
          <h3 style={{ margin: "0 0 0.25rem", fontSize: "1rem", color: "#fff" }}>📸 Media &amp; Product Gallery</h3>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.8rem" }}>
            Uploaded images and showcase assets for this catalog product
          </p>
        </div>

        {mediaList.length > 0 ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "1rem" }}>
            {mediaList.map((media, idx) => (
              <div
                key={idx}
                onClick={() => setPreviewIdx(idx)}
                title="Click to preview"
                style={{
                  borderRadius: "10px",
                  overflow: "hidden",
                  border: "1px solid var(--border-color)",
                  background: "rgba(255, 255, 255, 0.03)",
                  position: "relative",
                  aspectRatio: "1",
                  cursor: "pointer",
                }}
              >
                {media.type === "video" ? (
                  <video
                    src={media.url}
                    controls
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                ) : (
                  <img
                    src={media.url}
                    alt={media.name || `Product media ${idx + 1}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  />
                )}
                {idx === 0 && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: "6px",
                      left: "6px",
                      background: "rgba(167, 139, 250, 0.9)",
                      color: "#fff",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "4px",
                    }}
                  >
                    Primary
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)", background: "rgba(255, 255, 255, 0.01)", borderRadius: "8px", border: "1px dashed var(--border-color)" }}>
            <span style={{ fontSize: "2rem", display: "block", marginBottom: "0.5rem" }}>🖼️</span>
            <span>No extra images or videos uploaded yet. Default icon: {product.img || "🛍️"}</span>
          </div>
        )}
      </div>

      {previewIdx !== null && mediaList[previewIdx] && (
        <div
          onClick={() => setPreviewIdx(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(6px)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
          }}
        >
          {mediaList.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewIdx((prev) => (prev - 1 + mediaList.length) % mediaList.length);
              }}
              style={{
                position: "absolute",
                left: "20px",
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(0, 0, 0, 0.65)",
                color: "#fff",
                fontSize: "1.5rem",
                cursor: "pointer",
                zIndex: 3,
                display: "grid",
                placeItems: "center",
              }}
              title="Previous"
            >
              ‹
            </button>
          )}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: "relative",
              maxWidth: "85vw",
              maxHeight: "88vh",
              borderRadius: "12px",
              overflow: "hidden",
              background: "#0d0f17",
              border: "1px solid var(--border)",
            }}
          >
            <button
              type="button"
              onClick={() => setPreviewIdx(null)}
              style={{
                position: "absolute",
                top: "10px",
                right: "10px",
                width: "32px",
                height: "32px",
                borderRadius: "50%",
                border: "none",
                background: "rgba(0, 0, 0, 0.75)",
                color: "#fff",
                fontSize: "1.1rem",
                cursor: "pointer",
                zIndex: 2,
              }}
            >
              ×
            </button>
            {mediaList[previewIdx].type === "video" ? (
              <video
                src={mediaList[previewIdx].url}
                controls
                autoPlay
                style={{ maxWidth: "85vw", maxHeight: "85vh", display: "block" }}
              />
            ) : (
              <img
                src={mediaList[previewIdx].url}
                alt={mediaList[previewIdx].name || "Preview"}
                style={{ maxWidth: "85vw", maxHeight: "85vh", objectFit: "contain", display: "block" }}
              />
            )}
          </div>
          {mediaList.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewIdx((prev) => (prev + 1) % mediaList.length);
              }}
              style={{
                position: "absolute",
                right: "20px",
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                border: "1px solid rgba(255,255,255,0.2)",
                background: "rgba(0, 0, 0, 0.65)",
                color: "#fff",
                fontSize: "1.5rem",
                cursor: "pointer",
                zIndex: 3,
                display: "grid",
                placeItems: "center",
              }}
              title="Next"
            >
              ›
            </button>
          )}
        </div>
      )}


      {/* Permanent floating Notes & Calculator quick tools */}
      <AdminQuickTools />
    </div>
  );
}

/* ═══════════════════ Product Customer Reviews Subpage Component ═══════════════════ */
function ProductReviewsSubpage({ productsList, onDeleteReview, onAddReviews, isLoading = false }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [filterStar, setFilterStar] = useState("all");
  const [searchReview, setSearchReview] = useState("");
  const [reviewToDelete, setReviewToDelete] = useState(null);
  const [reviewMediaPreview, setReviewMediaPreview] = useState(null);
  const [showCustomReviewToggle, setShowCustomReviewToggle] = useState(false);
  const [newReviews, setNewReviews] = useState([
    { customerName: "", rating: "5", comment: "", attachments: [] },
  ]);
  const [customReviewError, setCustomReviewError] = useState("");
  const [customReviewSaved, setCustomReviewSaved] = useState(false);

  const product = productsList.find(p => String(p.id) === String(productId));

  if (isLoading && !product) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading product reviews...
      </div>
    );
  }

  if (!product) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🛍️</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Product Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested product ID <code>{productId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/products")}>
          ← Back to Products
        </button>
      </div>
    );
  }

  const reviewsList = product.reviews || [];

  const filteredReviews = reviewsList.filter(rev => {
    if (filterStar !== "all" && String(rev.rating) !== filterStar) return false;
    if (searchReview.trim()) {
      const q = searchReview.toLowerCase();
      const matchName = (rev.customerName || "").toLowerCase().includes(q);
      const matchEmail = (rev.customerEmail || "").toLowerCase().includes(q);
      const matchComment = (rev.comment || "").toLowerCase().includes(q);
      if (!matchName && !matchEmail && !matchComment) return false;
    }
    return true;
  });

  const handleDeleteConfirm = () => {
    if (!reviewToDelete) return;
    onDeleteReview(product.id, reviewToDelete.id);
    setReviewToDelete(null);
  };

  return (
    <div className="product-reviews-subpage" style={{ paddingBottom: "3rem", maxWidth: "1100px", margin: "0 auto" }}>
      {/* Header with Navigation */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => navigate(`/products/${product.id}`)}
          >
            ← Back to Product Details
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <h1 className="page-title" style={{ margin: 0 }}>Customer Reviews &amp; Ratings</h1>
              <span
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "var(--purple-light)",
                  background: "var(--purple-bg)",
                  padding: "3px 10px",
                  borderRadius: "6px",
                  border: "1px solid rgba(167, 139, 250, 0.3)",
                  fontFamily: "monospace",
                }}
              >
                {product.sku}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              Verified customer feedback and ratings for <strong>{product.name}</strong>
            </p>
          </div>
        </div>
      </div>

      {/* Top Summary Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.25rem",
          marginBottom: "1.5rem",
        }}
      >
        <div className="stat-card" style={{ padding: "1.25rem", display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "rgba(245, 158, 11, 0.12)",
              border: "1px solid rgba(245, 158, 11, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.8rem",
              color: "#fbbf24",
            }}
          >
            ★
          </div>
          <div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>OVERALL RATING</div>
            <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#fff", display: "flex", alignItems: "baseline", gap: "6px" }}>
              <span>{product.rating || "5.0"}</span>
              <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 500 }}>/ 5.0</span>
            </div>
          </div>
        </div>

        <div className="stat-card" style={{ padding: "1.25rem", display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "rgba(56, 189, 248, 0.12)",
              border: "1px solid rgba(56, 189, 248, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.6rem",
            }}
          >
            💬
          </div>
          <div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>TOTAL REVIEWS</div>
            <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#fff" }}>
              {reviewsList.length} <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", fontWeight: 500 }}>submitted</span>
            </div>
          </div>
        </div>

        <div className="stat-card" style={{ padding: "1.25rem", display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "14px",
              background: "rgba(52, 211, 153, 0.12)",
              border: "1px solid rgba(52, 211, 153, 0.3)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.6rem",
            }}
          >
            🛍️
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>PRODUCT</div>
            <div style={{ fontSize: "1rem", fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {product.name}
            </div>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="stat-card" style={{ padding: "1rem 1.25rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap", flex: 1 }}>
            <div style={{ position: "relative", minWidth: "220px", flex: 1, display: "flex", alignItems: "center" }}>
              <input
                type="text"
                placeholder="Search reviews by customer name or keyword..."
                value={searchReview}
                onChange={e => setSearchReview(e.target.value)}
                style={{
                  width: "100%",
                  background: "var(--bg-input, #1e2230)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  padding: "0.55rem 2.2rem 0.55rem 0.9rem",
                  color: "#fff",
                  fontSize: "0.86rem",
                }}
              />
              {searchReview && (
                <button
                  type="button"
                  onClick={() => setSearchReview("")}
                  title="Clear search"
                  style={{
                    position: "absolute",
                    right: "10px",
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "none",
                    color: "var(--text-muted)",
                    borderRadius: "50%",
                    width: "20px",
                    height: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    fontSize: "0.75rem",
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.color = "#fff";
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.18)";
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.color = "var(--text-muted)";
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.08)";
                  }}
                >
                  ✕
                </button>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>Filter:</span>
              <select
                value={filterStar}
                onChange={e => setFilterStar(e.target.value)}
                style={{
                  background: "var(--bg-input, #1e2230)",
                  color: "#fff",
                  border: "1px solid var(--border-color)",
                  borderRadius: "8px",
                  padding: "0.5rem 0.75rem",
                  fontSize: "0.84rem",
                  cursor: "pointer",
                }}
              >
                <option value="all">All Star Ratings</option>
                <option value="5">5 Stars only</option>
                <option value="4">4 Stars only</option>
                <option value="3">3 Stars only</option>
                <option value="2">2 Stars only</option>
                <option value="1">1 Star only</option>
              </select>
            </div>
          </div>

          <div style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
            Showing <strong>{filteredReviews.length}</strong> of <strong>{reviewsList.length}</strong> reviews
          </div>
        </div>
      </div>

      {/* Custom Rating & Reviews Toggle Card */}
      <div
        className="stat-card"
        style={{
          padding: "1.1rem 1.35rem",
          marginBottom: "1.25rem",
          border: "1px solid var(--border-color)",
          display: "flex",
          flexDirection: "column",
          gap: "0.85rem",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff" }}>
              Add Custom Rating & Reviews <span style={{ fontSize: "0.76rem", fontWeight: 500, color: "var(--text-muted)" }}>(Optional)</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
              Toggle on to add custom customer ratings, optional comments, and image/video attachments.
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={showCustomReviewToggle}
            onClick={() => {
              const next = !showCustomReviewToggle;
              setShowCustomReviewToggle(next);
              if (!next) {
                setCustomReviewError("");
                setCustomReviewSaved(false);
              }
            }}
            style={{
              width: "48px",
              height: "26px",
              borderRadius: "999px",
              border: "1px solid rgba(255,255,255,0.15)",
              background: showCustomReviewToggle ? "var(--purple, #8b5cf6)" : "rgba(255, 255, 255, 0.12)",
              position: "relative",
              cursor: "pointer",
              transition: "background 0.2s ease",
              flexShrink: 0,
            }}
          >
            <span
              style={{
                position: "absolute",
                top: "2px",
                left: showCustomReviewToggle ? "23px" : "3px",
                width: "20px",
                height: "20px",
                borderRadius: "50%",
                background: "#fff",
                transition: "left 0.2s ease",
              }}
            />
          </button>
        </div>

        {showCustomReviewToggle && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.9rem", paddingTop: "0.6rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
            {newReviews.map((rev, idx) => (
              <div
                key={idx}
                style={{
                  background: "rgba(255, 255, 255, 0.025)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "10px",
                  padding: "0.9rem",
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.75rem",
                }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "1fr 120px auto", gap: "0.75rem", alignItems: "center" }}>
                  <input
                    type="text"
                    placeholder="Reviewer Name (e.g. Rahul Verma)"
                    value={rev.customerName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNewReviews((prev) => prev.map((r, i) => (i === idx ? { ...r, customerName: val } : r)));
                      if (customReviewError) setCustomReviewError("");
                    }}
                    style={{
                      background: "var(--bg-input, #1e2230)",
                      color: "#fff",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "0.65rem 0.9rem",
                      fontSize: "0.9rem",
                    }}
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="Rating (1-5)"
                    value={rev.rating}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/[^1-5]/g, "").slice(0, 1);
                      setNewReviews((prev) => prev.map((r, i) => (i === idx ? { ...r, rating: cleaned } : r)));
                      if (customReviewError) setCustomReviewError("");
                    }}
                    style={{
                      background: "var(--bg-input, #1e2230)",
                      color: "#fff",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "0.65rem 0.9rem",
                      fontSize: "0.9rem",
                      textAlign: "center",
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    {idx === newReviews.length - 1 && (
                      <button
                        type="button"
                        title="Add another review"
                        onClick={() =>
                          setNewReviews((prev) => [...prev, { customerName: "", rating: "5", comment: "", attachments: [] }])
                        }
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "rgba(139, 92, 246, 0.2)",
                          border: "1px solid rgba(139, 92, 246, 0.45)",
                          color: "#c4b5fd",
                          fontSize: "1.2rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-grid",
                          placeItems: "center",
                        }}
                      >
                        +
                      </button>
                    )}
                    {newReviews.length > 1 && (
                      <button
                        type="button"
                        title="Remove review"
                        onClick={() => setNewReviews((prev) => prev.filter((_, i) => i !== idx))}
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "rgba(239, 68, 68, 0.14)",
                          border: "1px solid rgba(239, 68, 68, 0.35)",
                          color: "#f87171",
                          fontSize: "0.95rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-grid",
                          placeItems: "center",
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>

                <input
                  type="text"
                  placeholder="Review comment (Optional)"
                  value={rev.comment}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewReviews((prev) => prev.map((r, i) => (i === idx ? { ...r, comment: val } : r)));
                  }}
                  style={{
                    width: "100%",
                    background: "var(--bg-input, #1e2230)",
                    color: "#fff",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    padding: "0.65rem 0.9rem",
                    fontSize: "0.9rem",
                  }}
                />

                <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                  <label
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "0.45rem 0.85rem",
                      borderRadius: "8px",
                      background: "rgba(56, 189, 248, 0.12)",
                      border: "1px solid rgba(56, 189, 248, 0.35)",
                      color: "#7dd3fc",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <span>📎 Attach Image / Video (Optional)</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      style={{ display: "none" }}
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        files.forEach((file) => {
                          const isVideo =
                            file.type.startsWith("video/") || /\.(mp4|webm|ogg|mov|avi|mkv)$/i.test(file.name);
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === "string") {
                              setNewReviews((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                      ...r,
                                      attachments: [
                                        ...(r.attachments || []),
                                        { type: isVideo ? "video" : "image", url: reader.result, name: file.name },
                                      ],
                                    }
                                    : r
                                )
                              );
                            }
                          };
                          reader.readAsDataURL(file);
                        });
                        e.target.value = "";
                      }}
                    />
                  </label>

                  {Array.isArray(rev.attachments) && rev.attachments.length > 0 && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      {rev.attachments.map((att, aIdx) => (
                        <div
                          key={aIdx}
                          style={{
                            position: "relative",
                            width: "48px",
                            height: "48px",
                            borderRadius: "8px",
                            overflow: "hidden",
                            border: "1px solid var(--border)",
                            background: "#0f172a",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          {att.type === "video" ? (
                            <video src={att.url} style={{ width: "100%", height: "100%", objectFit: "cover" }} muted />
                          ) : (
                            <img src={att.url} alt={att.name || "attachment"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          )}
                          <button
                            type="button"
                            title="Remove attachment"
                            onClick={() =>
                              setNewReviews((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? { ...r, attachments: (r.attachments || []).filter((_, j) => j !== aIdx) }
                                    : r
                                )
                              )
                            }
                            style={{
                              position: "absolute",
                              top: "2px",
                              right: "2px",
                              width: "16px",
                              height: "16px",
                              borderRadius: "50%",
                              border: "none",
                              background: "rgba(239, 68, 68, 0.9)",
                              color: "#fff",
                              fontSize: "0.65rem",
                              lineHeight: 1,
                              cursor: "pointer",
                              display: "grid",
                              placeItems: "center",
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {customReviewError && (
              <div style={{ color: "#f87171", fontSize: "0.84rem", fontWeight: 600 }}>
                ⚠️ {customReviewError}
              </div>
            )}
            {customReviewSaved && (
              <div style={{ color: "#34d399", fontSize: "0.84rem", fontWeight: 600 }}>
                ✓ Reviews added successfully!
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.65rem" }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const hasInvalid = newReviews.some(
                    (r) =>
                      !r.customerName.trim() ||
                      isNaN(parseInt(r.rating, 10)) ||
                      parseInt(r.rating, 10) < 1 ||
                      parseInt(r.rating, 10) > 5
                  );
                  if (newReviews.length === 0 || hasInvalid) {
                    setCustomReviewError("Each review must have a reviewer name and rating (1–5).");
                    return;
                  }
                  const todayLabel = formatDateDDMMYYYY();
                  const prepared = newReviews.map((r, i) => ({
                    id: `REV-${product.id}-${Date.now()}-${i}`,
                    customerName: r.customerName.trim(),
                    user: r.customerName.trim(),
                    rating: Math.min(5, Math.max(1, parseInt(r.rating, 10) || 5)),
                    date: todayLabel,
                    comment: r.comment.trim(),
                    attachments: Array.isArray(r.attachments) ? r.attachments : [],
                  }));
                  if (onAddReviews) onAddReviews(product.id, prepared);
                  setNewReviews([{ customerName: "", rating: "5", comment: "", attachments: [] }]);
                  setCustomReviewError("");
                  setCustomReviewSaved(true);
                  setTimeout(() => setCustomReviewSaved(false), 3000);
                }}
              >
                Save Reviews
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Customer Reviews Feed */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filteredReviews.length === 0 ? (
          <div className="stat-card" style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
            <span style={{ fontSize: "2.5rem", display: "block", marginBottom: "0.75rem" }}>💬</span>
            <div style={{ color: "#fff", fontWeight: 700, fontSize: "1rem", marginBottom: "0.25rem" }}>
              No Customer Reviews Found
            </div>
            <p style={{ margin: 0, fontSize: "0.85rem" }}>
              {searchReview || filterStar !== "all"
                ? "Try adjusting your search query or star rating filter."
                : "No customer reviews have been submitted for this product yet."}
            </p>
          </div>
        ) : (
          filteredReviews.map((rev) => (
            <div
              key={rev.id}
              className="stat-card"
              style={{
                padding: "1.25rem 1.5rem",
                display: "flex",
                flexDirection: "column",
                gap: "0.85rem",
                border: "1px solid var(--border-color)",
                transition: "all 0.2s ease",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "#fff",
                      fontWeight: 700,
                      fontSize: "0.95rem",
                    }}
                  >
                    {rev.customerName ? rev.customerName.charAt(0).toUpperCase() : "U"}
                  </div>
                  <div>
                    <div style={{ color: "#fff", fontWeight: 700, fontSize: "0.95rem" }}>
                      {rev.customerName || "Verified Customer"}
                    </div>
                    <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                      {rev.customerEmail ? `${rev.customerEmail} • ` : ""}{rev.date || "Recent"}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  {/* Star Rating Badge */}
                  <div
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "4px 10px",
                      borderRadius: "12px",
                      background: "rgba(245, 158, 11, 0.12)",
                      border: "1px solid rgba(245, 158, 11, 0.3)",
                      color: "#fbbf24",
                      fontWeight: 700,
                      fontSize: "0.84rem",
                    }}
                  >
                    <span>★</span>
                    <span>{rev.rating}.0 / 5.0</span>
                  </div>

                  {/* Delete Option Button */}
                  <button
                    type="button"
                    onClick={() => setReviewToDelete(rev)}
                    style={{
                      background: "rgba(239, 68, 68, 0.1)",
                      border: "1px solid rgba(239, 68, 68, 0.3)",
                      color: "#f87171",
                      borderRadius: "8px",
                      padding: "5px 12px",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.2)";
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = "rgba(239, 68, 68, 0.1)";
                    }}
                    title="Delete this customer review"
                  >
                    <span>🗑️</span>
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Review Text / Feedback */}
              <div
                style={{
                  fontSize: "0.9rem",
                  color: rev.comment ? "var(--text-primary)" : "var(--text-muted)",
                  lineHeight: 1.55,
                  background: "rgba(255, 255, 255, 0.02)",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255, 255, 255, 0.04)",
                  fontStyle: rev.comment ? "normal" : "italic",
                }}
              >
                {rev.comment ? `“${rev.comment}”` : "No written comment provided with this rating."}
              </div>

              {Array.isArray(rev.attachments) && rev.attachments.length > 0 && (
                <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
                  {rev.attachments.map((att, aIdx) =>
                    att.type === "video" ? (
                      <button
                        key={aIdx}
                        type="button"
                        onClick={() => setReviewMediaPreview({ list: rev.attachments, idx: aIdx })}
                        title="Click to play video"
                        style={{
                          position: "relative",
                          width: "110px",
                          height: "76px",
                          borderRadius: "8px",
                          overflow: "hidden",
                          border: "1px solid var(--border-color)",
                          padding: 0,
                          cursor: "pointer",
                          background: "#0f172a",
                        }}
                      >
                        <video
                          src={att.url}
                          muted
                          preload="metadata"
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            inset: 0,
                            display: "grid",
                            placeItems: "center",
                            background: "rgba(0,0,0,0.35)",
                            color: "#fff",
                            fontSize: "1.2rem",
                          }}
                        >
                          ▶
                        </span>
                      </button>
                    ) : (
                      <button
                        key={aIdx}
                        type="button"
                        onClick={() => setReviewMediaPreview({ list: rev.attachments, idx: aIdx })}
                        title="Click to view image"
                        style={{
                          width: "76px",
                          height: "76px",
                          borderRadius: "8px",
                          overflow: "hidden",
                          border: "1px solid var(--border-color)",
                          padding: 0,
                          cursor: "pointer",
                          background: "#0f172a",
                        }}
                      >
                        <img
                          src={att.url}
                          alt={att.name || "review-attachment"}
                          style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                        />
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {reviewMediaPreview && reviewMediaPreview.list?.[reviewMediaPreview.idx] && (() => {
        const current = reviewMediaPreview.list[reviewMediaPreview.idx];
        const total = reviewMediaPreview.list.length;
        return (
          <div
            onClick={() => setReviewMediaPreview(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.8)",
              backdropFilter: "blur(6px)",
              zIndex: 10000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "1.5rem",
            }}
          >
            {total > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReviewMediaPreview((prev) => ({
                    ...prev,
                    idx: (prev.idx - 1 + total) % total,
                  }));
                }}
                title="Previous"
                style={{
                  position: "absolute",
                  left: "20px",
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "rgba(0, 0, 0, 0.65)",
                  color: "#fff",
                  fontSize: "1.5rem",
                  cursor: "pointer",
                  zIndex: 3,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                ‹
              </button>
            )}
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "relative",
                maxWidth: "90vw",
                maxHeight: "90vh",
                borderRadius: "14px",
                overflow: "hidden",
                background: "#0f172a",
                border: "1px solid rgba(255,255,255,0.15)",
              }}
            >
              <button
                type="button"
                onClick={() => setReviewMediaPreview(null)}
                title="Close"
                style={{
                  position: "absolute",
                  top: "10px",
                  right: "10px",
                  width: "36px",
                  height: "36px",
                  borderRadius: "50%",
                  border: "1px solid rgba(255,255,255,0.25)",
                  background: "rgba(0,0,0,0.65)",
                  color: "#fff",
                  fontSize: "1rem",
                  cursor: "pointer",
                  zIndex: 5,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                ✕
              </button>
              {current.type === "video" ? (
                <video
                  key={current.url}
                  src={current.url}
                  controls
                  autoPlay
                  style={{ maxWidth: "85vw", maxHeight: "85vh", display: "block" }}
                />
              ) : (
                <img
                  src={current.url}
                  alt={current.name || "review-media"}
                  style={{ maxWidth: "85vw", maxHeight: "85vh", objectFit: "contain", display: "block" }}
                />
              )}
            </div>
            {total > 1 && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReviewMediaPreview((prev) => ({
                    ...prev,
                    idx: (prev.idx + 1) % total,
                  }));
                }}
                title="Next"
                style={{
                  position: "absolute",
                  right: "20px",
                  width: "44px",
                  height: "44px",
                  borderRadius: "50%",
                  border: "1px solid rgba(255,255,255,0.2)",
                  background: "rgba(0, 0, 0, 0.65)",
                  color: "#fff",
                  fontSize: "1.5rem",
                  cursor: "pointer",
                  zIndex: 3,
                  display: "grid",
                  placeItems: "center",
                }}
              >
                ›
              </button>
            )}
          </div>
        );
      })()}

      {/* ════════ DELETE CONFIRMATION MODAL ════════ */}
      {reviewToDelete && (
        <div
          className="order-modal-overlay"
          onClick={() => setReviewToDelete(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.65)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
            animation: "fadeIn 0.15s ease-out",
          }}
        >
          <div
            className="archive-modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "430px",
              background: "#161b2e",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              borderRadius: "18px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7), 0 0 25px rgba(239, 68, 68, 0.15)",
              overflow: "hidden",
              animation: "scaleUp 0.2s ease-out",
            }}
          >
            <div style={{ padding: "1.75rem 1.75rem 1.25rem", textAlign: "center" }}>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.35)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.8rem",
                  margin: "0 auto 1.2rem",
                }}
              >
                🗑️
              </div>
              <h3 style={{ color: "#fff", fontSize: "1.25rem", margin: "0 0 0.5rem", fontWeight: 700 }}>
                Delete Customer Review?
              </h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5, margin: 0 }}>
                Are you sure you want to remove the review by <strong>{reviewToDelete.customerName}</strong>? This action cannot be undone.
              </p>
              <div
                style={{
                  margin: "1rem 0 0",
                  padding: "0.75rem 1rem",
                  background: "rgba(255, 255, 255, 0.03)",
                  borderRadius: "8px",
                  border: "1px solid rgba(255, 255, 255, 0.05)",
                  fontSize: "0.82rem",
                  color: "var(--text-secondary)",
                  textAlign: "left",
                  fontStyle: "italic",
                }}
              >
                ★ {reviewToDelete.rating}.0 — “{reviewToDelete.comment}”
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: "0.75rem",
                padding: "1rem 1.75rem 1.5rem",
                borderTop: "1px solid rgba(255, 255, 255, 0.06)",
                background: "rgba(0, 0, 0, 0.2)",
              }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setReviewToDelete(null)}
                style={{ flex: 1, padding: "0.65rem", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleDeleteConfirm}
                style={{
                  flex: 1,
                  padding: "0.65rem",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  background: "#ef4444",
                  borderColor: "#ef4444",
                  boxShadow: "0 4px 14px rgba(239, 68, 68, 0.4)",
                }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Permanent floating Notes & Calculator quick tools */}
      <AdminQuickTools />
    </div>
  );
}

const PRODUCT_HIGHLIGHT_OPTIONS = [
  "Express Delivery",
  "Free Delivery",
  "1 Year Warranty",
  "7 Days Replacement",
  "10 Days Replacement",
  "7 Days Return",
  "10 Days Return",
  "Pay on Delivery",
  "Secure Transaction",
];

/* ═══════════════════ Product Form Subpage Component (Add / Edit) ═══════════════════ */
function ProductFormSubpage({ productsList, categoriesList = [], onSaveProduct, isLoading = false }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(productId);

  // If editing, find existing product
  const existingProduct = isEditing
    ? productsList.find(p => String(p.id) === String(productId))
    : null;

  const [name, setName] = useState(existingProduct ? existingProduct.name : "");
  const [category, setCategory] = useState(existingProduct ? existingProduct.category : "");
  const [subCategory, setSubCategory] = useState(existingProduct?.subCategory || "");
  const [description, setDescription] = useState(existingProduct ? (existingProduct.description || "") : "");
  const [actualPrice, setActualPrice] = useState(existingProduct ? formatDecimalOnBlur(String(existingProduct.price || "").replace(/[^0-9.]/g, "")) : "");
  const [cutPrice, setCutPrice] = useState(existingProduct ? formatDecimalOnBlur(String(existingProduct.sellPrice || "").replace(/[^0-9.]/g, "")) : "");
  const [stock, setStock] = useState(existingProduct ? String(existingProduct.stock) : "");
  const [hasColorVariants, setHasColorVariants] = useState(
    Boolean(existingProduct?.colorVariants && existingProduct.colorVariants.length > 0)
  );
  const [colorVariants, setColorVariants] = useState(
    existingProduct?.colorVariants && existingProduct.colorVariants.length > 0
      ? existingProduct.colorVariants.map((v) => ({
        color: v.color || "",
        price: v.price !== undefined && v.price !== "" ? formatDecimalOnBlur(String(v.price)) : "",
        stock: String(v.stock ?? ""),
      }))
      : [{ color: "", price: "", stock: "" }]
  );
  const [status, setStatus] = useState(existingProduct ? existingProduct.status : "");
  const [highlights, setHighlights] = useState(
    Array.isArray(existingProduct?.highlights) ? existingProduct.highlights : []
  );
  const [keyHighlights, setKeyHighlights] = useState(
    Array.isArray(existingProduct?.features) && existingProduct.features.length > 0
      ? existingProduct.features
      : [""]
  );
  const [mediaFiles, setMediaFiles] = useState(
    existingProduct?.mediaFiles
      ? existingProduct.mediaFiles
      : existingProduct?.img && (existingProduct.img.startsWith("http") || existingProduct.img.startsWith("data:"))
        ? [{ type: "image", url: existingProduct.img, name: "Product Image" }]
        : []
  );
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [draggedMediaIdx, setDraggedMediaIdx] = useState(null);

  // Sync if editing and product changes
  useEffect(() => {
    if (isEditing && existingProduct) {
      setName(existingProduct.name);
      setCategory(existingProduct.category);
      setSubCategory(existingProduct.subCategory || "");
      setDescription(existingProduct.description || "");
      setActualPrice(formatDecimalOnBlur(String(existingProduct.price || "").replace(/[^0-9.]/g, "")));
      setCutPrice(formatDecimalOnBlur(String(existingProduct.sellPrice || "").replace(/[^0-9.]/g, "")));
      setStock(String(existingProduct.stock));
      const existingVars = existingProduct.colorVariants || [];
      setHasColorVariants(existingVars.length > 0);
      setColorVariants(
        existingVars.length > 0
          ? existingVars.map((v) => ({
            color: v.color || "",
            price: v.price !== undefined && v.price !== "" ? formatDecimalOnBlur(String(v.price)) : "",
            stock: String(v.stock ?? ""),
          }))
          : [{ color: "", price: "", stock: "" }]
      );
      setStatus(existingProduct.status);
      setHighlights(Array.isArray(existingProduct.highlights) ? existingProduct.highlights : []);
      setKeyHighlights(
        Array.isArray(existingProduct.features) && existingProduct.features.length > 0
          ? existingProduct.features
          : [""]
      );
      setMediaFiles(
        existingProduct.mediaFiles
          ? existingProduct.mediaFiles
          : existingProduct.img && (existingProduct.img.startsWith("http") || existingProduct.img.startsWith("data:"))
            ? [{ type: "image", url: existingProduct.img, name: "Product Image" }]
            : []
      );
      setFormError("");
      setErrors({});
    }
  }, [productId, existingProduct]);

  if (isEditing && isLoading && !existingProduct) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading product details...
      </div>
    );
  }

  if (isEditing && !existingProduct) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🛍️</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Product Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested product ID <code>{productId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/products")}>
          ← Back to Products
        </button>
      </div>
    );
  }

  const handleMediaUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (mediaFiles.length + files.length > 15) {
      setErrors(prev => ({ ...prev, media: `Maximum 15 images or videos allowed. You already have ${mediaFiles.length}.` }));
      return;
    }

    setErrors(prev => ({ ...prev, media: "" }));
    files.forEach(file => {
      const isVideo = file.type.startsWith("video/");
      const isImage = file.type.startsWith("image/");
      if (!isImage && !isVideo) {
        setErrors(prev => ({ ...prev, media: "Only image and video files are supported." }));
        return;
      }
      const reader = new FileReader();
      reader.onload = (uploadEvent) => {
        setMediaFiles(prev => {
          if (prev.length >= 10) return prev;
          return [
            ...prev,
            {
              id: Date.now() + Math.random().toString(36).substring(2, 7),
              type: isVideo ? "video" : "image",
              url: uploadEvent.target.result,
              name: file.name,
              size: (file.size / 1024).toFixed(1) + " KB",
            }
          ];
        });
      };
      reader.readAsDataURL(file);
    });
    // reset input value so user can re-select same file if desired
    e.target.value = "";
  };

  const removeMediaItem = (indexToRemove) => {
    setMediaFiles(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    setErrors({});
    setSaveSuccess(false);

    const newErrors = {};

    // Every field is compulsory EXCEPT Cut Price
    if (!name.trim()) {
      newErrors.name = "Product Name is required";
    }
    if (!category.trim()) {
      newErrors.category = "Category is required";
    }
    if (mediaFiles.length === 0) {
      newErrors.media = "Product Image or Video is required (at least 1 image or video, max 15)";
    } else if (mediaFiles.length > 15) {
      newErrors.media = "Maximum 15 images or videos allowed";
    }
    if (!description.trim()) {
      newErrors.description = "Product Description is required";
    }
    const computeVariantTotal = (list) =>
      list.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
    const computeVariantMinPrice = (list) => {
      const prices = list
        .map((v) => Number(v.price))
        .filter((pr) => vIsValidPrice(pr));
      return prices.length > 0 ? Math.min(...prices) : 0;
    };
    function vIsValidPrice(pr) {
      return Number.isFinite(pr) && pr > 0;
    }

    if (!hasColorVariants && !actualPrice.trim()) {
      newErrors.actualPrice = "Actual Price is required";
    }
    if (cutPrice.trim() && actualPrice.trim()) {
      const numActual = Number(actualPrice);
      const numCut = Number(cutPrice);
      if (!isNaN(numActual) && !isNaN(numCut) && numActual > numCut) {
        newErrors.actualPrice = "Actual Price cannot be greater than Cut Price";
      }
    }

    if (hasColorVariants) {
      const hasInvalidRow = colorVariants.some(
        (v) =>
          !v.color.trim() ||
          v.price === "" ||
          isNaN(Number(v.price)) ||
          Number(v.price) <= 0 ||
          v.stock === "" ||
          isNaN(parseInt(v.stock, 10)) ||
          parseInt(v.stock, 10) < 0
      );
      if (colorVariants.length === 0 || hasInvalidRow) {
        newErrors.colorVariants = "Each color variant must have a color name, valid price (> 0), and stock (0 or more)";
      }
    } else if (!stock.trim()) {
      newErrors.stock = "Stock Quantity is required";
    } else {
      const numericStock = parseInt(stock, 10);
      if (isNaN(numericStock) || numericStock < 0) {
        newErrors.stock = "Please enter a valid stock quantity (0 or more)";
      }
    }
    if (!status.trim()) {
      newErrors.status = "Product Status is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const cleanedVariants = hasColorVariants
      ? colorVariants.map((v) => ({
        color: v.color.trim(),
        price: Math.max(0, Number(v.price) || 0),
        stock: Math.max(0, parseInt(v.stock, 10) || 0),
      }))
      : [];
    const numericStock = hasColorVariants
      ? computeVariantTotal(cleanedVariants)
      : parseInt(stock, 10);
    const effectiveActualPrice = hasColorVariants
      ? computeVariantMinPrice(cleanedVariants)
      : actualPrice;
    const computedStatus = numericStock === 0 && status === "active" ? "outstock" : status;

    const formattedActualPrice = formatINR(effectiveActualPrice);

    const formattedCutPrice = cutPrice.trim()
      ? `Sell Price ${formatINR(cutPrice)}`
      : `Sell Price ${formattedActualPrice}`;

    // Compute thumbnail / primary image for listing
    const primaryMedia = mediaFiles[0];
    const computedImg = primaryMedia
      ? primaryMedia.type === "video"
        ? "🎬"
        : primaryMedia.url
      : (existingProduct?.img || "🛍️");

    const productPayload = {
      id: isEditing ? existingProduct.id : Date.now(),
      name: name.trim(),
      category,
      subCategory,
      description: description.trim(),
      sku: isEditing ? existingProduct.sku : `#KMI${Math.floor(100000 + Math.random() * 900000)}`,
      date: isEditing ? existingProduct.date : formatDateDDMMYYYY(),
      price: formattedActualPrice,
      sellPrice: formattedCutPrice,
      stock: numericStock,
      colorVariants: cleanedVariants,
      highlights,
      features: keyHighlights.map((s) => s.trim()).filter(Boolean),
      status: computedStatus,
      rating: isEditing ? (existingProduct?.rating ?? 0) : 0,
      reviewsCount: isEditing ? (existingProduct?.reviewsCount ?? 0) : 0,
      img: computedImg,
      mediaFiles: mediaFiles,
    };

    onSaveProduct(productPayload, isEditing);
    setSaveSuccess(true);
    setTimeout(() => {
      if (isEditing) {
        navigate(`/products/${existingProduct.id}`);
      } else {
        navigate("/products");
      }
    }, 1200);
  };

  return (
    <div className="product-form-subpage" style={{ paddingBottom: "3rem", maxWidth: "860px", margin: "0 auto" }}>
      {/* Subpage Header with Back Navigation */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => isEditing ? navigate(`/products/${existingProduct?.id || productId}`) : navigate("/products")}
          >
            ← {isEditing ? "Back to Product Details" : "Back to Products"}
          </button>
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>
              {isEditing ? "Edit Product" : "Add New Product"}
            </h1>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              {isEditing
                ? `Editing catalog details for ${existingProduct.sku}`
                : "Fill in the details below to add a new product to your inventory"}
            </p>
          </div>
        </div>

        {isEditing && (
          <span
            className={`status-badge status-${existingProduct.status}`}
            style={{ padding: "0.4rem 0.9rem", fontSize: "0.85rem" }}
          >
            <span className="status-dot" />
            {existingProduct.status.toUpperCase()}
          </span>
        )}
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="dashboard-filter-card"
        style={{
          padding: "2rem",
          borderRadius: "16px",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
        }}
      >
        {/* Success notification banner */}
        {saveSuccess && (
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "rgba(52, 211, 153, 0.15)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#34d399",
              fontSize: "0.88rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>✅</span>
            <span>
              {isEditing
                ? "Product updated successfully! Redirecting to products..."
                : "Product created successfully! Redirecting to products..."}
            </span>
          </div>
        )}

        {/* Product Name (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Product Name <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <input
            type="text"
            className={errors.name ? "input-error" : ""}
            placeholder="e.g. Wireless Noise-Cancelling Headphones"
            value={name}
            onChange={e => {
              setName(e.target.value);
              if (errors.name) setErrors(prev => ({ ...prev, name: "" }));
            }}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: "#fff",
              border: errors.name ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
            }}
          />
          <div className="field-error-slot">
            {errors.name && <span className="field-error-text">⚠️ {errors.name}</span>}
          </div>
        </div>

        {/* Category (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Category <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <select
            value={category}
            className={errors.category ? "input-error" : ""}
            onChange={e => {
              setCategory(e.target.value);
              setSubCategory("");
              if (errors.category) setErrors(prev => ({ ...prev, category: "" }));
            }}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: category ? "#fff" : "var(--text-muted)",
              border: errors.category ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
              cursor: "pointer",
            }}
          >
            <option value="" style={{ background: "#161922", color: "var(--text-muted)" }}>
              -- Select Category --
            </option>
            {categoriesList
              .filter(c => c.status === "active" || c.name === category)
              .map(c => (
                <option key={c.id} value={c.name} style={{ background: "#161922", color: "#fff" }}>
                  {c.name}
                </option>
              ))}
          </select>
          <div className="field-error-slot">
            {errors.category && <span className="field-error-text">⚠️ {errors.category}</span>}
          </div>
        </div>

        {/* Sub-Category (Optional, shown if selected category has sub-categories) */}
        {(() => {
          const selectedCatObj = categoriesList.find(c => c.name === category);
          const subCats = selectedCatObj?.subCategories || [];
          if (subCats.length === 0 && !subCategory) return null;
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
              <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Sub-Category <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>(Optional)</span>
              </label>
              <select
                value={subCategory}
                onChange={e => setSubCategory(e.target.value)}
                style={{
                  background: "var(--bg-input, #1e2230)",
                  color: subCategory ? "#fff" : "var(--text-muted)",
                  border: "1px solid var(--border)",
                  borderRadius: "8px",
                  padding: "0.75rem 1rem",
                  fontSize: "0.92rem",
                  cursor: "pointer",
                }}
              >
                <option value="" style={{ background: "#161922", color: "var(--text-muted)" }}>
                  -- Select Sub-Category (Optional) --
                </option>
                {subCats.map((sc, idx) => (
                  <option key={idx} value={sc} style={{ background: "#161922", color: "#fff" }}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>
          );
        })()}

        {/* Product Media (Images / Videos - Compulsory, Max 15) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Product Images / Videos <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <span style={{ fontSize: "0.78rem", color: mediaFiles.length >= 10 ? "#fbbf24" : "var(--text-muted)", fontWeight: 500 }}>
              {mediaFiles.length} / 10 media items uploaded
            </span>
          </div>

          {/* Upload Dropzone / Button */}
          {mediaFiles.length < 10 && (
            <label
              className={errors.media ? "input-error" : ""}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.5rem",
                padding: "1.5rem 1rem",
                background: "rgba(255, 255, 255, 0.02)",
                border: errors.media ? "2px dashed #ef4444" : "2px dashed var(--border)",
                borderRadius: "10px",
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
              onDragOver={e => e.preventDefault()}
              onDrop={e => {
                e.preventDefault();
                if (e.dataTransfer.files) {
                  handleMediaUpload({ target: { files: e.dataTransfer.files } });
                  if (errors.media) setErrors(prev => ({ ...prev, media: "" }));
                }
              }}
            >
              <input
                type="file"
                multiple
                accept="image/*,video/*"
                onChange={e => {
                  handleMediaUpload(e);
                  if (errors.media) setErrors(prev => ({ ...prev, media: "" }));
                }}
                style={{ display: "none" }}
              />
              <div style={{ fontSize: "1.8rem" }}>📸 🎥</div>
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#fff" }}>
                Click to browse or drag &amp; drop images / videos
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                Supports PNG, JPG, WEBP, MP4, MOV, WEBM (Max 15 files)
              </div>
            </label>
          )}

          {/* Media Previews Grid */}
          {mediaFiles.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))",
                gap: "0.75rem",
                marginTop: "0.5rem",
              }}
            >
              {mediaFiles.map((m, idx) => (
                <div
                  key={m.id || idx}
                  draggable
                  onDragStart={() => setDraggedMediaIdx(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (draggedMediaIdx === null || draggedMediaIdx === idx) return;
                    setMediaFiles((prev) => {
                      const next = [...prev];
                      const [moved] = next.splice(draggedMediaIdx, 1);
                      next.splice(idx, 0, moved);
                      return next;
                    });
                    setDraggedMediaIdx(null);
                  }}
                  onDragEnd={() => setDraggedMediaIdx(null)}
                  title="Drag to reorder (first item is Cover)"
                  style={{
                    position: "relative",
                    borderRadius: "8px",
                    overflow: "hidden",
                    border: idx === 0 ? "2px solid #8b5cf6" : "1px solid var(--border)",
                    background: "#0d0f17",
                    height: "110px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "grab",
                    opacity: draggedMediaIdx === idx ? 0.5 : 1,
                    transition: "opacity 0.15s ease",
                  }}
                >
                  {/* Primary Cover Badge on 1st item */}
                  {idx === 0 && (
                    <span
                      style={{
                        position: "absolute",
                        top: "4px",
                        left: "4px",
                        background: "#8b5cf6",
                        color: "#fff",
                        fontSize: "0.62rem",
                        fontWeight: 700,
                        padding: "2px 6px",
                        borderRadius: "4px",
                        zIndex: 2,
                        textTransform: "uppercase",
                        letterSpacing: "0.5px",
                      }}
                    >
                      Cover
                    </span>
                  )}

                  {/* Media Preview (Image or Video) */}
                  {m.type === "video" ? (
                    <div style={{ width: "100%", height: "100%", position: "relative" }}>
                      <video
                        src={m.url}
                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        muted
                      />
                      <span
                        style={{
                          position: "absolute",
                          bottom: "4px",
                          left: "4px",
                          background: "rgba(0,0,0,0.75)",
                          color: "#fff",
                          fontSize: "0.65rem",
                          padding: "2px 5px",
                          borderRadius: "4px",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "3px",
                        }}
                      >
                        🎥 Video
                      </span>
                    </div>
                  ) : (
                    <img
                      src={m.url}
                      alt={m.name || `media-${idx}`}
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  )}

                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() => removeMediaItem(idx)}
                    title="Remove item"
                    style={{
                      position: "absolute",
                      top: "4px",
                      right: "4px",
                      background: "rgba(239, 68, 68, 0.88)",
                      color: "#fff",
                      border: "none",
                      borderRadius: "50%",
                      width: "22px",
                      height: "22px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      fontSize: "0.75rem",
                      zIndex: 3,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="field-error-slot">
            {errors.media && <span className="field-error-text">⚠️ {errors.media}</span>}
          </div>
        </div>

        {/* Product Description (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Product Description <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <textarea
            rows={4}
            className={errors.description ? "input-error" : ""}
            placeholder="Enter detailed product description, specifications, and key features..."
            value={description}
            onChange={e => {
              setDescription(e.target.value);
              if (errors.description) setErrors(prev => ({ ...prev, description: "" }));
            }}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: "#fff",
              border: errors.description ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
              lineHeight: 1.5,
              fontFamily: "inherit",
              resize: "vertical",
            }}
          />
          <div className="field-error-slot">
            {errors.description && <span className="field-error-text">⚠️ {errors.description}</span>}
          </div>
        </div>

        {/* Two Separate Fields: Actual Price (Compulsory) & Cut Price (Optional) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1.25rem" }}>
          {/* Actual Price */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Actual Price (₹) <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <span style={{ fontSize: "0.72rem", color: hasColorVariants ? "#a78bfa" : "var(--text-muted)", fontWeight: hasColorVariants ? 600 : 400 }}>
                {hasColorVariants ? "Auto-set from variants" : "Current selling price"}
              </span>
            </div>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <span style={{ position: "absolute", left: "1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.95rem" }}>
                ₹
              </span>
              <input
                type="text"
                inputMode="decimal"
                disabled={hasColorVariants}
                className={errors.actualPrice ? "input-error" : ""}
                placeholder="e.g. 10120"
                value={actualPrice}
                onChange={e => {
                  setActualPrice(sanitizeDecimalInput(e.target.value));
                  if (errors.actualPrice) setErrors(prev => ({ ...prev, actualPrice: "" }));
                }}
                onBlur={() => {
                  if (actualPrice) setActualPrice(formatDecimalOnBlur(actualPrice));
                }}
                style={{
                  width: "100%",
                  background: hasColorVariants ? "rgba(255, 255, 255, 0.03)" : "var(--bg-input, #1e2230)",
                  color: hasColorVariants ? "var(--text-muted)" : "#fff",
                  border: errors.actualPrice ? "1px solid #ef4444" : "1px solid var(--border)",
                  borderRadius: "8px",
                  padding: "0.75rem 1rem 0.75rem 2.2rem",
                  fontSize: "0.92rem",
                  cursor: hasColorVariants ? "not-allowed" : "text",
                  opacity: hasColorVariants ? 0.75 : 1,
                }}
              />
            </div>
            <div className="field-error-slot">
              {errors.actualPrice && <span className="field-error-text">⚠️ {errors.actualPrice}</span>}
            </div>
          </div>

          {/* Cut Price (Optional) */}
          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Cut Price (₹)
              </label>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Optional MRP / Original Price</span>
            </div>
            <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
              <span style={{ position: "absolute", left: "1rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.95rem" }}>
                ₹
              </span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="e.g. 10600.00 (Optional)"
                value={cutPrice}
                className={errors.cutPrice ? "input-error" : ""}
                onChange={e => {
                  setCutPrice(sanitizeDecimalInput(e.target.value));
                  if (errors.cutPrice) setErrors(prev => ({ ...prev, cutPrice: "" }));
                }}
                onBlur={() => {
                  if (cutPrice) setCutPrice(formatDecimalOnBlur(cutPrice));
                }}
                style={{
                  width: "100%",
                  background: "var(--bg-input, #1e2230)",
                  color: "#fff",
                  border: errors.cutPrice ? "1px solid #ef4444" : "1px solid var(--border)",
                  borderRadius: "8px",
                  padding: "0.75rem 1rem 0.75rem 2.2rem",
                  fontSize: "0.92rem",
                }}
              />
            </div>
            <div className="field-error-slot">
              {errors.cutPrice && <span className="field-error-text">⚠️ {errors.cutPrice}</span>}
            </div>
          </div>
        </div>

        {/* Stock Quantity (Compulsory) & Status (Compulsory) */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
                Stock Quantity <span style={{ color: "#ef4444" }}>*</span>
              </label>
              {hasColorVariants && (
                <span style={{ fontSize: "0.72rem", color: "#a78bfa", fontWeight: 600 }}>
                  Auto-calculated from variants
                </span>
              )}
            </div>
            <input
              type="number"
              min="0"
              disabled={hasColorVariants}
              className={errors.stock ? "input-error" : ""}
              placeholder="e.g. 50"
              value={stock}
              onChange={e => {
                setStock(e.target.value);
                if (errors.stock) setErrors(prev => ({ ...prev, stock: "" }));
              }}
              style={{
                background: hasColorVariants ? "rgba(255, 255, 255, 0.03)" : "var(--bg-input, #1e2230)",
                color: hasColorVariants ? "var(--text-muted)" : "#fff",
                border: errors.stock ? "1px solid #ef4444" : "1px solid var(--border)",
                borderRadius: "8px",
                padding: "0.75rem 1rem",
                fontSize: "0.92rem",
                cursor: hasColorVariants ? "not-allowed" : "text",
                opacity: hasColorVariants ? 0.75 : 1,
              }}
            />
            <div className="field-error-slot">
              {errors.stock && <span className="field-error-text">⚠️ {errors.stock}</span>}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Product Status <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <select
              value={status}
              className={errors.status ? "input-error" : ""}
              onChange={e => {
                setStatus(e.target.value);
                if (errors.status) setErrors(prev => ({ ...prev, status: "" }));
              }}
              style={{
                background: "var(--bg-input, #1e2230)",
                color: status ? "#fff" : "var(--text-muted)",
                border: errors.status ? "1px solid #ef4444" : "1px solid var(--border)",
                borderRadius: "8px",
                padding: "0.75rem 1rem",
                fontSize: "0.92rem",
                cursor: "pointer",
              }}
            >
              <option value="" style={{ background: "#161922", color: "var(--text-muted)" }}>
                -- Select Status --
              </option>
              <option value="active" style={{ background: "#161922", color: "#34d399" }}>● Active (Publish)</option>
              <option value="inactive" style={{ background: "#161922", color: "#fbbf24" }}>● Inactive</option>
              <option value="outstock" style={{ background: "#161922", color: "#f87171" }}>● Out of Stock</option>
            </select>
            <div className="field-error-slot">
              {errors.status && <span className="field-error-text">⚠️ {errors.status}</span>}
            </div>
          </div>
        </div>

        {/* Optional Color Variants Toggle + Dynamic Rows */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.02)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "1rem 1.15rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff" }}>
                Color Variants <span style={{ fontSize: "0.76rem", fontWeight: 500, color: "var(--text-muted)" }}>(Optional)</span>
              </div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
                Enable to manage price & stock per color. Main price & stock will be auto-calculated.
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hasColorVariants}
              onClick={() => {
                const next = !hasColorVariants;
                setHasColorVariants(next);
                if (next) {
                  const list = colorVariants.length > 0 ? colorVariants : [{ color: "", price: "", stock: "" }];
                  setColorVariants(list);
                  const total = list.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
                  setStock(String(total));
                  const prices = list.map((v) => Number(v.price)).filter((pr) => Number.isFinite(pr) && pr > 0);
                  setActualPrice(prices.length > 0 ? formatDecimalOnBlur(String(Math.min(...prices))) : "");
                  if (errors.stock) setErrors(prev => ({ ...prev, stock: "" }));
                  if (errors.actualPrice) setErrors(prev => ({ ...prev, actualPrice: "" }));
                } else {
                  setStock("");
                  setActualPrice("");
                  if (errors.colorVariants) setErrors(prev => ({ ...prev, colorVariants: "" }));
                }
              }}
              style={{
                width: "48px",
                height: "26px",
                borderRadius: "999px",
                border: "1px solid rgba(255,255,255,0.15)",
                background: hasColorVariants ? "var(--purple, #8b5cf6)" : "rgba(255, 255, 255, 0.12)",
                position: "relative",
                cursor: "pointer",
                transition: "background 0.2s ease",
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  top: "2px",
                  left: hasColorVariants ? "23px" : "3px",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  background: "#fff",
                  transition: "left 0.2s ease",
                }}
              />
            </button>
          </div>

          {hasColorVariants && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", paddingTop: "0.35rem", borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              {colorVariants.map((variant, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 140px 120px auto",
                    gap: "0.75rem",
                    alignItems: "center",
                  }}
                >
                  <input
                    type="text"
                    placeholder="Color name (e.g. Midnight Black)"
                    value={variant.color}
                    onChange={(e) => {
                      const next = colorVariants.map((v, i) => (i === idx ? { ...v, color: e.target.value } : v));
                      setColorVariants(next);
                      if (errors.colorVariants) setErrors(prev => ({ ...prev, colorVariants: "" }));
                    }}
                    style={{
                      background: "var(--bg-input, #1e2230)",
                      color: "#fff",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "0.65rem 0.9rem",
                      fontSize: "0.9rem",
                    }}
                  />
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <span style={{ position: "absolute", left: "0.75rem", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.88rem" }}>
                      ₹
                    </span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Price"
                      value={variant.price}
                      onChange={(e) => {
                        const val = sanitizeDecimalInput(e.target.value);
                        const next = colorVariants.map((v, i) => (i === idx ? { ...v, price: val } : v));
                        setColorVariants(next);
                        const prices = next.map((v) => Number(v.price)).filter((pr) => Number.isFinite(pr) && pr > 0);
                        setActualPrice(prices.length > 0 ? formatDecimalOnBlur(String(Math.min(...prices))) : "");
                        if (errors.colorVariants) setErrors(prev => ({ ...prev, colorVariants: "" }));
                      }}
                      onBlur={() => {
                        if (variant.price) {
                          const formatted = formatDecimalOnBlur(variant.price);
                          const next = colorVariants.map((v, i) => (i === idx ? { ...v, price: formatted } : v));
                          setColorVariants(next);
                        }
                      }}
                      style={{
                        width: "100%",
                        background: "var(--bg-input, #1e2230)",
                        color: "#fff",
                        border: "1px solid var(--border)",
                        borderRadius: "8px",
                        padding: "0.65rem 0.75rem 0.65rem 1.85rem",
                        fontSize: "0.9rem",
                      }}
                    />
                  </div>
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={variant.stock}
                    onChange={(e) => {
                      const val = e.target.value;
                      const next = colorVariants.map((v, i) => (i === idx ? { ...v, stock: val } : v));
                      setColorVariants(next);
                      const total = next.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
                      setStock(String(total));
                      if (errors.colorVariants) setErrors(prev => ({ ...prev, colorVariants: "" }));
                    }}
                    style={{
                      background: "var(--bg-input, #1e2230)",
                      color: "#fff",
                      border: "1px solid var(--border)",
                      borderRadius: "8px",
                      padding: "0.65rem 0.9rem",
                      fontSize: "0.9rem",
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    {idx === colorVariants.length - 1 && (
                      <button
                        type="button"
                        title="Add another color variant"
                        onClick={() => setColorVariants(prev => [...prev, { color: "", price: "", stock: "" }])}
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "rgba(139, 92, 246, 0.2)",
                          border: "1px solid rgba(139, 92, 246, 0.45)",
                          color: "#c4b5fd",
                          fontSize: "1.2rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-grid",
                          placeItems: "center",
                        }}
                      >
                        +
                      </button>
                    )}
                    {colorVariants.length > 1 && (
                      <button
                        type="button"
                        title="Remove color variant"
                        onClick={() => {
                          const next = colorVariants.filter((_, i) => i !== idx);
                          setColorVariants(next);
                          const total = next.reduce((sum, v) => sum + (parseInt(v.stock, 10) || 0), 0);
                          setStock(String(total));
                          const prices = next.map((v) => Number(v.price)).filter((pr) => Number.isFinite(pr) && pr > 0);
                          setActualPrice(prices.length > 0 ? formatDecimalOnBlur(String(Math.min(...prices))) : "");
                        }}
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: "8px",
                          background: "rgba(239, 68, 68, 0.14)",
                          border: "1px solid rgba(239, 68, 68, 0.35)",
                          color: "#f87171",
                          fontSize: "0.95rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          display: "inline-grid",
                          placeItems: "center",
                        }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {errors.colorVariants && (
                <div className="field-error-slot">
                  <span className="field-error-text">⚠️ {errors.colorVariants}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Optional Product Highlights & Policies Toggles */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.02)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "1rem 1.15rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.85rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff" }}>
              Delivery & Assurance Options <span style={{ fontSize: "0.76rem", fontWeight: 500, color: "var(--text-muted)" }}>(Optional)</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
              Only enabled options will be displayed on the website product page.
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.75rem" }}>
            {PRODUCT_HIGHLIGHT_OPTIONS.map((opt) => {
              const isOn = highlights.includes(opt);
              return (
                <div
                  key={opt}
                  onClick={() =>
                    setHighlights((prev) =>
                      prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
                    )
                  }
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.65rem 0.9rem",
                    borderRadius: "8px",
                    background: isOn ? "rgba(139, 92, 246, 0.12)" : "rgba(255, 255, 255, 0.03)",
                    border: isOn ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid var(--border)",
                    cursor: "pointer",
                    transition: "all 0.18s ease",
                  }}
                >
                  <span style={{ fontSize: "0.86rem", fontWeight: 600, color: isOn ? "#fff" : "var(--text-secondary)" }}>
                    {opt}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isOn}
                    onClick={(e) => {
                      e.stopPropagation();
                      setHighlights((prev) =>
                        prev.includes(opt) ? prev.filter((item) => item !== opt) : [...prev, opt]
                      );
                    }}
                    style={{
                      width: "42px",
                      height: "24px",
                      borderRadius: "999px",
                      border: "1px solid rgba(255,255,255,0.15)",
                      background: isOn ? "var(--purple, #8b5cf6)" : "rgba(255, 255, 255, 0.12)",
                      position: "relative",
                      cursor: "pointer",
                      transition: "background 0.2s ease",
                      flexShrink: 0,
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        top: "2px",
                        left: isOn ? "20px" : "2px",
                        width: "18px",
                        height: "18px",
                        borderRadius: "50%",
                        background: "#fff",
                        transition: "left 0.2s ease",
                      }}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Optional Key Highlights (Specifications / Bullet Points) */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.02)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "1rem 1.15rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.75rem",
          }}
        >
          <div>
            <div style={{ fontSize: "0.9rem", fontWeight: 700, color: "#fff" }}>
              Key Highlights <span style={{ fontSize: "0.76rem", fontWeight: 500, color: "var(--text-muted)" }}>(Optional)</span>
            </div>
            <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
              Add key specifications or highlights displayed in the Key Highlights tab on the website.
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
            {keyHighlights.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr auto",
                  gap: "0.65rem",
                  alignItems: "center",
                }}
              >
                <input
                  type="text"
                  placeholder={`e.g. ${idx === 0 ? "30W Fast Charging Dual Port Output" : "BIS Certified Surge Protection"}`}
                  value={item}
                  onChange={(e) => {
                    const val = e.target.value;
                    setKeyHighlights((prev) => prev.map((h, i) => (i === idx ? val : h)));
                  }}
                  style={{
                    background: "var(--bg-input, #1e2230)",
                    color: "#fff",
                    border: "1px solid var(--border)",
                    borderRadius: "8px",
                    padding: "0.65rem 0.9rem",
                    fontSize: "0.9rem",
                  }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
                  {idx === keyHighlights.length - 1 && (
                    <button
                      type="button"
                      title="Add another key highlight"
                      onClick={() => setKeyHighlights((prev) => [...prev, ""])}
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
                        background: "rgba(139, 92, 246, 0.2)",
                        border: "1px solid rgba(139, 92, 246, 0.45)",
                        color: "#c4b5fd",
                        fontSize: "1.2rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-grid",
                        placeItems: "center",
                      }}
                    >
                      +
                    </button>
                  )}
                  {keyHighlights.length > 1 && (
                    <button
                      type="button"
                      title="Remove key highlight"
                      onClick={() => setKeyHighlights((prev) => prev.filter((_, i) => i !== idx))}
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "8px",
                        background: "rgba(239, 68, 68, 0.14)",
                        border: "1px solid rgba(239, 68, 68, 0.35)",
                        color: "#f87171",
                        fontSize: "0.95rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "inline-grid",
                        placeItems: "center",
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Form Actions */}
        <div
          style={{
            marginTop: "1rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => isEditing ? navigate(`/products/${existingProduct?.id || productId}`) : navigate("/products")}
            style={{ padding: "0.6rem 1.4rem" }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            style={{
              padding: "0.6rem 1.75rem",
              fontWeight: 600,
              fontSize: "0.92rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <span>💾</span> {isEditing ? "Update Product" : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ═══════════════════ Category Form Subpage Component (Add / Edit) ═══════════════════ */
function CategoryFormSubpage({ categoriesList, onSaveCategory, isLoading = false }) {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const isEditing = Boolean(categoryId);

  const existingCategory = isEditing
    ? categoriesList.find(c => String(c.id) === String(categoryId))
    : null;

  const [name, setName] = useState(existingCategory ? existingCategory.name : "");
  const [slug, setSlug] = useState(existingCategory ? existingCategory.slug : "");
  const [description, setDescription] = useState(existingCategory ? (existingCategory.description || "") : "");
  const [status, setStatus] = useState(existingCategory ? existingCategory.status : "");
  const [subCategories, setSubCategories] = useState(existingCategory?.subCategories ? [...existingCategory.subCategories] : []);
  const [dragSubIdx, setDragSubIdx] = useState(null);
  const [newSubCategoryInput, setNewSubCategoryInput] = useState("");
  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState({});
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [draggedMediaIdx, setDraggedMediaIdx] = useState(null);

  useEffect(() => {
    if (isEditing && existingCategory) {
      setName(existingCategory.name);
      setSlug(existingCategory.slug || "");
      setDescription(existingCategory.description || "");
      setStatus(existingCategory.status);
      setSubCategories(existingCategory.subCategories ? [...existingCategory.subCategories] : []);
      setFormError("");
      setErrors({});
    }
  }, [categoryId, existingCategory]);

  const handleAddSubCategory = (e) => {
    e.preventDefault();
    if (!newSubCategoryInput.trim()) return;
    const trimmed = newSubCategoryInput.trim();
    if (subCategories.includes(trimmed)) return;
    setSubCategories([...subCategories, trimmed]);
    setNewSubCategoryInput("");
  };

  const handleRemoveSubCategory = (subCat) => {
    setSubCategories(subCategories.filter(s => s !== subCat));
  };

  const handleNameChange = (val) => {
    setName(val);
    setFormError("");
    if (errors.name) setErrors(prev => ({ ...prev, name: "" }));
    if (!isEditing || !slug) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setSlug(generatedSlug);
      if (errors.slug) setErrors(prev => ({ ...prev, slug: "" }));
    }
  };

  if (isEditing && isLoading && !existingCategory) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading category details...
      </div>
    );
  }

  if (isEditing && !existingCategory) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📑</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Category Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested category ID <code>{categoryId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/categories")}>
          ← Back to Categories
        </button>
      </div>
    );
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    setErrors({});
    setSaveSuccess(false);

    const newErrors = {};

    if (!name.trim()) {
      newErrors.name = "Category Name is required";
    }
    if (!slug.trim()) {
      newErrors.slug = "Slug is required";
    }
    if (!description.trim()) {
      newErrors.description = "Category Description is required";
    }
    if (!status.trim()) {
      newErrors.status = "Category Status is required";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const cleanSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const categoryPayload = {
      id: isEditing ? existingCategory.id : Date.now(),
      name: name.trim(),
      slug: cleanSlug,
      description: description.trim(),
      status: status,
      subCategories: subCategories,
      count: existingCategory ? existingCategory.count : 0,
    };

    onSaveCategory(categoryPayload, isEditing);
    setSaveSuccess(true);
    setTimeout(() => {
      navigate("/categories");
    }, 1200);
  };

  return (
    <div className="category-form-subpage" style={{ paddingBottom: "3rem", maxWidth: "860px", margin: "0 auto" }}>
      {/* Subpage Header with Back Navigation */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => navigate("/categories")}
          >
            ← Back to Categories
          </button>
          <div>
            <h1 className="page-title" style={{ margin: 0 }}>
              {isEditing ? "Edit Category" : "Add New Category"}
            </h1>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              {isEditing
                ? `Updating department details for ${existingCategory.name}`
                : "Fill in the details below to add a new category to your store"}
            </p>
          </div>
        </div>

        {isEditing && (
          <span
            className={`status-badge status-${existingCategory.status}`}
            style={{ padding: "0.4rem 0.9rem", fontSize: "0.85rem" }}
          >
            <span className="status-dot" />
            {existingCategory.status.toUpperCase()}
          </span>
        )}
      </div>

      {/* Form Card */}
      <form
        onSubmit={handleSubmit}
        className="dashboard-filter-card"
        style={{
          padding: "2rem",
          borderRadius: "16px",
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
          boxShadow: "var(--shadow-lg)",
          display: "flex",
          flexDirection: "column",
          gap: "1.5rem",
        }}
      >
        {/* Success notification banner */}
        {saveSuccess && (
          <div
            style={{
              padding: "0.75rem 1rem",
              background: "rgba(52, 211, 153, 0.15)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#34d399",
              fontSize: "0.88rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>✅</span>
            <span>
              {isEditing
                ? "Category updated successfully! Redirecting to categories..."
                : "Category created successfully! Redirecting to categories..."}
            </span>
          </div>
        )}

        {/* Category Name (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Category Name <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <input
            type="text"
            className={errors.name ? "input-error" : ""}
            placeholder="e.g. Smart Electronics"
            value={name}
            onChange={e => handleNameChange(e.target.value)}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: "#fff",
              border: errors.name ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
            }}
          />
          <div className="field-error-slot">
            {errors.name && <span className="field-error-text">⚠️ {errors.name}</span>}
          </div>
        </div>

        {/* Slug (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Slug <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>URL identifier</span>
          </div>
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <span style={{ position: "absolute", left: "1rem", color: "var(--text-muted)", fontSize: "0.9rem", fontFamily: "monospace" }}>
              /
            </span>
            <input
              type="text"
              className={errors.slug ? "input-error" : ""}
              placeholder="e.g. smart-electronics"
              value={slug}
              onChange={e => {
                setSlug(e.target.value);
                if (errors.slug) setErrors(prev => ({ ...prev, slug: "" }));
              }}
              style={{
                width: "100%",
                background: "var(--bg-input, #1e2230)",
                color: "#fff",
                border: errors.slug ? "1px solid #ef4444" : "1px solid var(--border)",
                borderRadius: "8px",
                padding: "0.75rem 1rem 0.75rem 1.8rem",
                fontSize: "0.92rem",
                fontFamily: "monospace",
              }}
            />
          </div>
          <div className="field-error-slot">
            {errors.slug && <span className="field-error-text">⚠️ {errors.slug}</span>}
          </div>
        </div>

        {/* Category Description (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Description <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <textarea
            rows={4}
            className={errors.description ? "input-error" : ""}
            placeholder="Enter category description, overview, and types of products included..."
            value={description}
            onChange={e => {
              setDescription(e.target.value);
              if (errors.description) setErrors(prev => ({ ...prev, description: "" }));
            }}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: "#fff",
              border: errors.description ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
              lineHeight: 1.5,
              fontFamily: "inherit",
              resize: "vertical",
            }}
          />
          <div className="field-error-slot">
            {errors.description && <span className="field-error-text">⚠️ {errors.description}</span>}
          </div>
        </div>

        {/* Status (Compulsory) */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
            Category Status <span style={{ color: "#ef4444" }}>*</span>
          </label>
          <select
            value={status}
            className={errors.status ? "input-error" : ""}
            onChange={e => {
              setStatus(e.target.value);
              if (errors.status) setErrors(prev => ({ ...prev, status: "" }));
            }}
            style={{
              background: "var(--bg-input, #1e2230)",
              color: status ? "#fff" : "var(--text-muted)",
              border: errors.status ? "1px solid #ef4444" : "1px solid var(--border)",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              fontSize: "0.92rem",
              cursor: "pointer",
            }}
          >
            <option value="" style={{ background: "#161922", color: "var(--text-muted)" }}>
              -- Select Status --
            </option>
            <option value="active" style={{ background: "#161922", color: "#34d399" }}>● Active</option>
            <option value="inactive" style={{ background: "#161922", color: "#fbbf24" }}>● Inactive</option>
          </select>
          <div className="field-error-slot">
            {errors.status && <span className="field-error-text">⚠️ {errors.status}</span>}
          </div>
        </div>

        {/* Sub-Categories Manager */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "4px" }}>
            <label style={{ fontSize: "0.86rem", fontWeight: 600, color: "var(--text-secondary)" }}>
              Sub-Categories ({subCategories.length})
            </label>
            <span style={{ fontSize: "0.76rem", color: "var(--purple-light)" }}>Manage department sub-types</span>
          </div>

          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <input
              type="text"
              placeholder="e.g. Wireless Chargers, Lifestyle Sneakers, Hoodies..."
              value={newSubCategoryInput}
              onChange={e => setNewSubCategoryInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSubCategory(e);
                }
              }}
              style={{
                flex: "1 1 200px",
                minWidth: "0",
                background: "var(--bg-input, #1e2230)",
                color: "#fff",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                padding: "0.65rem 0.9rem",
                fontSize: "0.88rem",
              }}
            />
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAddSubCategory}
              style={{
                padding: "0.65rem 1.1rem",
                fontSize: "0.86rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "5px",
                whiteSpace: "nowrap",
                flexShrink: 0
              }}
            >
              <span>+</span> Add Sub-Category
            </button>
          </div>

          {/* Subcategories tags list */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "6px" }}>
            {subCategories.length === 0 ? (
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontStyle: "italic" }}>
                No sub-categories added yet. Type a name and click "Add Sub-Category" or press Enter.
              </span>
            ) : (
              subCategories.map((sc, idx) => (
                <div
                  key={`${sc}-${idx}`}
                  draggable
                  onDragStart={(e) => {
                    setDragSubIdx(idx);
                    e.dataTransfer.effectAllowed = "move";
                    e.dataTransfer.setData("text/plain", String(idx));
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const fromIdx = dragSubIdx !== null ? dragSubIdx : Number(e.dataTransfer.getData("text/plain"));
                    setDragSubIdx(null);
                    if (isNaN(fromIdx) || fromIdx === idx) return;
                    const next = [...subCategories];
                    const [moved] = next.splice(fromIdx, 1);
                    next.splice(idx, 0, moved);
                    setSubCategories(next);
                  }}
                  onDragEnd={() => setDragSubIdx(null)}
                  title="Drag to reorder"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    background: dragSubIdx === idx ? "rgba(139, 92, 246, 0.35)" : "rgba(139, 92, 246, 0.15)",
                    border: "1px solid rgba(139, 92, 246, 0.35)",
                    color: "var(--purple-light)",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    padding: "4px 10px",
                    borderRadius: "20px",
                    cursor: "grab",
                    userSelect: "none",
                  }}
                >
                  <span style={{ opacity: 0.85, fontSize: "0.95rem", color: "#c4b5fd", letterSpacing: "0px" }}>⋮⋮</span>
                  <span>{sc}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSubCategory(sc)}
                    title="Remove sub-category"
                    style={{
                      background: "none",
                      border: "none",
                      color: "#f87171",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      lineHeight: 1,
                      padding: 0,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Form Actions */}
        <div
          style={{
            marginTop: "1rem",
            paddingTop: "1.25rem",
            borderTop: "1px solid var(--border)",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => navigate("/categories")}
            style={{ padding: "0.6rem 1.4rem" }}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            style={{
              padding: "0.6rem 1.75rem",
              fontWeight: 600,
              fontSize: "0.92rem",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              cursor: "pointer",
            }}
          >
            <span>💾</span> {isEditing ? "Update Category" : "Save Category"}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ═══════════════════ Notifications Data ═══════════════════ */
const NOTIFICATIONS_DATA = [
  {
    id: "notif-1",
    type: "new_order",
    title: "New Order Received",
    description: "Kabir Malhotra placed order #ORD-9924 for ₹1,14,900 (Paid)",
    orderId: "ORD-9924",
    time: "Just now",
    timestamp: "2026-10-27T16:38:00",
    read: false,
    icon: "🛍️",
    badgeColor: "#10b981",
    badgeBg: "rgba(16, 185, 129, 0.15)",
  },
  {
    id: "notif-2",
    type: "cancel",
    title: "Order Cancelled",
    description: "Order #ORD-9918 was cancelled by David Kim (₹67,900)",
    orderId: "ORD-9918",
    time: "15 min ago",
    timestamp: "2026-10-27T16:25:00",
    read: false,
    icon: "❌",
    badgeColor: "#ef4444",
    badgeBg: "rgba(239, 68, 68, 0.15)",
  },
  {
    id: "notif-3",
    type: "return",
    title: "Return Request Initiated",
    description: "Zoe Chen requested a return for order #ORD-9913 (₹6,400)",
    orderId: "ORD-9913",
    time: "1 hour ago",
    timestamp: "2026-10-27T15:40:00",
    read: false,
    icon: "↩️",
    badgeColor: "#f59e0b",
    badgeBg: "rgba(245, 158, 11, 0.15)",
  },
  {
    id: "notif-4",
    type: "contact",
    title: "Contact Us Query",
    description: "Sneha Patel: 'Need bulk quotation for 25 units of MacBook Pro M3'",
    email: "sneha.patel@acme.org",
    time: "2 hours ago",
    timestamp: "2026-10-27T14:30:00",
    read: false,
    icon: "💬",
    badgeColor: "#06b6d4",
    badgeBg: "rgba(6, 182, 212, 0.15)",
  },
  {
    id: "notif-6",
    type: "stock",
    title: "Low Inventory Warning",
    description: "Dell XPS 15 is down to only 3 units in stock",
    time: "Yesterday",
    timestamp: "2026-10-26T18:00:00",
    read: true,
    icon: "⚠️",
    badgeColor: "#eab308",
    badgeBg: "rgba(234, 179, 8, 0.15)",
  },
];

/* ═══════════════════ Component ═══════════════════ */
export default function AdminPanel() {
  const navigate = useNavigate();
  const location = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("sb_admin_auth") === "true";
  });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile sidebar drawer automatically and scroll to top on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setDeleteToast(null);
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);

  const [productsList, setProductsList] = useState([]);
  const [productToDelete, setProductToDelete] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [isDeletingRow, setIsDeletingRow] = useState(false);
  const [deleteToast, setDeleteToast] = useState(null);
  const deleteToastTimerRef = useRef(null);

  const showDeleteToast = (msg) => {
    setDeleteToast(msg);
    if (deleteToastTimerRef.current) clearTimeout(deleteToastTimerRef.current);
    deleteToastTimerRef.current = setTimeout(() => {
      setDeleteToast(null);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (deleteToastTimerRef.current) clearTimeout(deleteToastTimerRef.current);
    };
  }, []);

  const handleDeleteOrderById = async (orderId) => {
    await apiFetch(`/orders/${encodeURIComponent(orderId)}`, { method: "DELETE" });
    setOrdersList((prev) => prev.filter((o) => o.id !== orderId));
    logAdminAction("Order Deleted", "Orders", `Deleted order ${orderId}`, "🗑️", "#f87171");
    showDeleteToast("Order deleted successfully");
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    setIsDeletingRow(true);
    try {
      await handleDeleteOrderById(orderToDelete.id);
      setOrderToDelete(null);
    } catch (err) {
      alert(err.message || "Failed to delete order");
    } finally {
      setIsDeletingRow(false);
    }
  };

  const handleConfirmDeleteProduct = async () => {
    if (!productToDelete) return;
    setIsDeletingRow(true);
    try {
      await apiFetch(`/products/${encodeURIComponent(productToDelete.id)}`, { method: "DELETE" });
      setProductsList((prev) => prev.filter((p) => p.id !== productToDelete.id));
      logAdminAction("Product Deleted", "Products", `Deleted product '${productToDelete.name}'`, "🗑️", "#f87171");
      setProductToDelete(null);
    } catch (err) {
      alert(err.message || "Failed to delete product");
    } finally {
      setIsDeletingRow(false);
    }
  };

  const handleConfirmDeleteCategory = async () => {
    if (!categoryToDelete) return;
    setIsDeletingRow(true);
    try {
      await apiFetch(`/categories/${encodeURIComponent(categoryToDelete.id)}`, { method: "DELETE" });
      setCategoriesList((prev) => prev.filter((c) => c.id !== categoryToDelete.id));
      logAdminAction("Category Deleted", "Categories", `Deleted category '${categoryToDelete.name}'`, "🗑️", "#f87171");
      setCategoryToDelete(null);
    } catch (err) {
      alert(err.message || "Failed to delete category");
    } finally {
      setIsDeletingRow(false);
    }
  };
  const [productStatusFilter, setProductStatusFilter] = useState("all"); // 'all' | 'active' | 'draft' | 'archived'
  const [productStockFilter, setProductStockFilter] = useState(""); // "" (None) | "10" | "30" | "50" | "100"
  const [productSearch, setProductSearch] = useState("");

  // Categories State
  const [categoriesList, setCategoriesList] = useState([]);
  const [catStatusFilter, setCatStatusFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [catSearch, setCatSearch] = useState("");

  // Customers State
  const [customersList, setCustomersList] = useState([]);
  const [selected, setSelected] = useState(new Set([3, 4]));
  const [timeFilter, setTimeFilter] = useState("1month");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");

  // Notifications State
  const [notifications, setNotifications] = useState([]);
  const [queriesList, setQueriesList] = useState([]);
  const [isHydrating, setIsHydrating] = useState(true);

  // Hydrate core Admin datasets from live MySQL backend
  useEffect(() => {
    Promise.allSettled([
      apiFetch("/products").then((d) => Array.isArray(d) && setProductsList(d)).catch(() => { }),
      apiFetch("/categories").then((d) => Array.isArray(d) && setCategoriesList(d)).catch(() => { }),
      apiFetch("/customers").then((d) => Array.isArray(d) && setCustomersList(d)).catch(() => { }),
      apiFetch("/orders").then((d) => Array.isArray(d) && setOrdersList(d)).catch(() => { }),
      apiFetch("/queries").then((d) => Array.isArray(d) && setQueriesList(d)).catch(() => { }),
      apiFetch("/activity-logs").then((d) => {
        if (Array.isArray(d) && d.length > 0) {
          setActivityLogs(d.map((l) => ({
            id: `ACT-${l.id}`,
            action: l.action,
            category: l.category || "System",
            details: l.details || "",
            admin: l.actor || "Admin",
            time: l.timestamp ? formatDateTimeDDMMYYYY(l.timestamp) : "Just now",
            timestamp: l.timestamp,
            icon: "📋",
            color: "#a78bfa",
          })));
        }
      }).catch(() => { }),
    ]).finally(() => setIsHydrating(false));

    const refreshLiveOrders = () => {
      apiFetch("/orders").then((d) => Array.isArray(d) && setOrdersList(d)).catch(() => { });
    };
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshLiveOrders();
    };
    window.addEventListener("focus", refreshLiveOrders);
    document.addEventListener("visibilitychange", handleVisibility);
    const ordersPoll = setInterval(refreshLiveOrders, 5000);

    return () => {
      window.removeEventListener("focus", refreshLiveOrders);
      document.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(ordersPoll);
    };
  }, []);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [confirmClearNotifs, setConfirmClearNotifs] = useState(false);
  const [notifTab, setNotifTab] = useState("all"); // 'all' | 'unread'
  const [collapsedNotifGroups, setCollapsedNotifGroups] = useState({});
  const toggleNotifGroup = (groupKey) => {
    setCollapsedNotifGroups((prev) => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };
  const notifDropdownRef = useRef(null);

  // Admin Activity Log State
  const [activityLogs, setActivityLogs] = useState(() => {
    const saved = localStorage.getItem("sb_admin_activity_logs");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (err) {
        console.error(err);
      }
    }
    return [
      {
        id: "ACT-108",
        action: "Category Updated",
        category: "Categories",
        details: "Added 4 sub-categories to 'Electric Product'",
        admin: "John Doe (Super Admin)",
        time: "Just now",
        timestamp: new Date().toISOString(),
        icon: "📑",
        color: "#a78bfa"
      },
      {
        id: "ACT-107",
        action: "Order Status Changed",
        category: "Orders",
        details: "Updated order #ORD-9924 status to 'Packed'",
        admin: "John Doe (Super Admin)",
        time: "12 mins ago",
        timestamp: new Date(Date.now() - 12 * 60000).toISOString(),
        icon: "📦",
        color: "#38bdf8"
      },
      {
        id: "ACT-106",
        action: "Sub-Categories Configured",
        category: "Categories",
        details: "Synchronized Shoes & Apparel sub-categories with online store",
        admin: "John Doe (Super Admin)",
        time: "25 mins ago",
        timestamp: new Date(Date.now() - 25 * 60000).toISOString(),
        icon: "🗂️",
        color: "#34d399"
      },
      {
        id: "ACT-105",
        action: "Admin Logged In",
        category: "Authentication",
        details: "Successful dashboard login from IP 192.168.1.104",
        admin: "John Doe (Super Admin)",
        time: "1 hour ago",
        timestamp: new Date(Date.now() - 60 * 60000).toISOString(),
        icon: "🔐",
        color: "#fbbf24"
      },
      {
        id: "ACT-104",
        action: "Product Stock Modified",
        category: "Products",
        details: "Increased stock of 'Airpods Pro Max 2024' from 80 to 120 units",
        admin: "John Doe (Super Admin)",
        time: "2 hours ago",
        timestamp: new Date(Date.now() - 120 * 60000).toISOString(),
        icon: "🛍️",
        color: "#f43f5e"
      },
      {
        id: "ACT-103",
        action: "Broadcast Notification Sent",
        category: "Notifications",
        details: "Dispatched promotional alert 'Cyber Weekend 25% Off' to all customers",
        admin: "John Doe (Super Admin)",
        time: "Yesterday, 04:30 PM",
        timestamp: new Date(Date.now() - 24 * 3600000).toISOString(),
        icon: "📢",
        color: "#e879f9"
      }
    ];
  });

  const [activitySearch, setActivitySearch] = useState("");
  const [activityCategoryFilter, setActivityCategoryFilter] = useState("all");

  const logAdminAction = (action, category, details, icon = "⚡", color = "#a78bfa") => {
    const newEntry = {
      id: `ACT-${Date.now().toString().slice(-4)}`,
      action,
      category,
      details,
      admin: profileUser.name + " (" + profileUser.role + ")",
      time: "Just now",
      timestamp: new Date().toISOString(),
      icon,
      color
    };
    setActivityLogs(prev => {
      const updated = [newEntry, ...prev];
      try {
        localStorage.setItem("sb_admin_activity_logs", JSON.stringify(updated.slice(0, 100)));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  // Profile State (Dynamic: loaded from localStorage / login API, persists across refreshes)
  const DEFAULT_PROFILE_USER = {
    name: "John Doe",
    email: "john.doe@company.com",
    role: "Super Admin",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80",
  };
  const [profileUser, setProfileUser] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("sb_admin_profile") || "null");
      if (saved && typeof saved === "object") {
        return {
          ...DEFAULT_PROFILE_USER,
          ...saved,
          name: saved.name || DEFAULT_PROFILE_USER.name,
          email: saved.email || DEFAULT_PROFILE_USER.email,
          role: saved.role || DEFAULT_PROFILE_USER.role,
          avatar: saved.avatar || DEFAULT_PROFILE_USER.avatar,
        };
      }
    } catch { }
    return DEFAULT_PROFILE_USER;
  });
  const [activeProfileTab, setActiveProfileTab] = useState("profile"); // 'profile' | 'password'
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileEditName, setProfileEditName] = useState(profileUser.name);
  const [profileEditAvatar, setProfileEditAvatar] = useState(profileUser.avatar);
  const [profileSaveSuccess, setProfileSaveSuccess] = useState(false);
  const profileFileInputRef = useRef(null);

  // Change Password State & Validation
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Logout Confirmation Modal State
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);


  // Profile Dropdown State
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileDropdownRef = useRef(null);

  // Auto-close notification and profile dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifDropdownRef.current && !notifDropdownRef.current.contains(event.target)) {
        setIsNotifOpen(false);
      }
      if (profileDropdownRef.current && !profileDropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    }
    if (isNotifOpen || isProfileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isNotifOpen, isProfileOpen]);

  const unreadNotifCount = notifications.filter(n => !n.read).length;

  const markAllNotifsAsRead = () => {
    setNotifications(prev => {
      try {
        const stored = JSON.parse(localStorage.getItem("sb_admin_read_alerts") || "[]");
        const nextSet = new Set(Array.isArray(stored) ? stored : []);
        prev.forEach(n => nextSet.add(n.id));
        localStorage.setItem("sb_admin_read_alerts", JSON.stringify([...nextSet]));
      } catch { }
      return prev.map(n => ({ ...n, read: true }));
    });
  };

  const markNotifAsRead = (id) => {
    try {
      const stored = JSON.parse(localStorage.getItem("sb_admin_read_alerts") || "[]");
      const nextSet = new Set(Array.isArray(stored) ? stored : []);
      nextSet.add(id);
      localStorage.setItem("sb_admin_read_alerts", JSON.stringify([...nextSet]));
    } catch { }
    setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
  };

  const clearAllNotifs = () => {
    setNotifications((prev) => {
      try {
        const stored = JSON.parse(localStorage.getItem("sb_admin_cleared_alerts") || "[]");
        const nextSet = new Set(Array.isArray(stored) ? stored : []);
        prev.forEach((n) => nextSet.add(n.id));
        localStorage.setItem("sb_admin_cleared_alerts", JSON.stringify([...nextSet]));
      } catch { }
      return [];
    });
    setConfirmClearNotifs(false);
  };

  // Custom date range validation for Dashboard
  const getTodayDateStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const todayStr = getTodayDateStr();

  const [dateRangeError, setDateRangeError] = useState("");

  const handleCustomStartDateChange = (val) => {
    if (customEndDate && val && val > customEndDate) {
      setDateRangeError("Start Date cannot be selected after End Date");
      setCustomStartDate(val);
      return;
    }
    if (val && val > todayStr) {
      setDateRangeError("Dates cannot be in the future");
      setCustomStartDate(val);
      return;
    }
    setDateRangeError("");
    setCustomStartDate(val);
  };

  const handleCustomEndDateChange = (val) => {
    if (customStartDate && val && val < customStartDate) {
      setDateRangeError("End Date cannot be selected before Start Date");
      setCustomEndDate(val);
      return;
    }
    if (val && val > todayStr) {
      setDateRangeError("Dates cannot be in the future");
      setCustomEndDate(val);
      return;
    }
    setDateRangeError("");
    setCustomEndDate(val);
  };

  const isCustomRangeValid = !dateRangeError && Boolean(customStartDate && customEndDate);

  // Orders Filter & Search state
  const [orderTimeFilter, setOrderTimeFilter] = useState("1month");
  const [trackingPageEnabled, setTrackingPageEnabled] = useState(true);
  const [trackingStats, setTrackingStats] = useState({ visits: 0, signups: 0, logins: 0 });
  const [trackingLoading, setTrackingLoading] = useState(false);

  const loadTrackingStats = useCallback(
    async (showLoader = false) => {
      if (!trackingPageEnabled) return;
      if (timeFilter === "custom" && !isCustomRangeValid) return;
      if (showLoader) setTrackingLoading(true);
      try {
        const params = new URLSearchParams({ range: timeFilter });
        if (timeFilter === "custom" && customStartDate && customEndDate) {
          params.set("startDate", customStartDate);
          params.set("endDate", customEndDate);
        }
        const res = await apiFetch(`/analytics/summary?${params.toString()}`);
        if (res && res.filtered) {
          setTrackingStats({
            visits: Number(res.filtered.visits || 0),
            signups: Number(res.filtered.signups || 0),
            logins: Number(res.filtered.logins || 0),
          });
        }
      } catch {
        // ignore transient tracking fetch errors on dashboard
      } finally {
        if (showLoader) setTrackingLoading(false);
      }
    },
    [trackingPageEnabled, timeFilter, customStartDate, customEndDate, isCustomRangeValid]
  );

  useEffect(() => {
    if (!trackingPageEnabled) return;
    loadTrackingStats(true);
    const interval = setInterval(() => loadTrackingStats(false), 15000);
    return () => clearInterval(interval);
  }, [trackingPageEnabled, loadTrackingStats]);

  useEffect(() => {
    if (!trackingPageEnabled) return;
    const token = typeof localStorage !== "undefined" ? localStorage.getItem("sb_admin_token") : null;
    if (!token || typeof EventSource === "undefined") return;
    const es = new EventSource(`${API_BASE}/analytics/stream?token=${encodeURIComponent(token)}`);
    es.addEventListener("update", (evt) => {
      try {
        const payload = JSON.parse(evt.data || "{}");
        if (payload.type === "trackingStatus") {
          setTrackingPageEnabled(Boolean(payload.trackingEnabled));
          return;
        }
      } catch {
        // ignore parse error
      }
      loadTrackingStats(false);
    });
    return () => es.close();
  }, [trackingPageEnabled, loadTrackingStats]);
  const [lowStockAlerts, setLowStockAlerts] = useState({
    enabled: true,
    warningThreshold: 10,
    criticalThreshold: 5,
  });

  useEffect(() => {
    apiFetch("/settings")
      .then((s) => {
        if (s && s.trackingPageEnabled !== undefined) {
          setTrackingPageEnabled(Boolean(s.trackingPageEnabled));
        }
        if (s && s.lowStockAlerts) {
          setLowStockAlerts({
            enabled: s.lowStockAlerts.enabled !== false,
            warningThreshold: Number(s.lowStockAlerts.warningThreshold) || 10,
            criticalThreshold: Number(s.lowStockAlerts.criticalThreshold) || 5,
          });
        }
      })
      .catch(() => { });
  }, []);
  const [orderCustomStartDate, setOrderCustomStartDate] = useState("");
  const [orderCustomEndDate, setOrderCustomEndDate] = useState("");
  const [orderDateRangeError, setOrderDateRangeError] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  // Orders state (editable for manual shippingMethod, status, trackingNumber)
  const [ordersList, setOrdersList] = useState([]);

  // Build actionable Admin bell alerts (orders, cancellations, refunds, out-of-stock, queries)
  // Does NOT include customer-facing promo/offer broadcasts
  useEffect(() => {
    const alerts = [];

    (ordersList || []).forEach((o) => {
      const st = String(o.status || "").toLowerCase();
      const history = Array.isArray(o.statusHistory) ? o.statusHistory : [];
      const historyStatuses = history.map((h) => String(h.status || h.label || "").toLowerCase());

      // Keep Cancel / Return / Refund / Replace alerts ABOVE Order Placed (newest first)
      const isCancelled =
        st === "cancel" ||
        st === "cancelled" ||
        historyStatuses.some((hs) => hs.includes("cancel"));
      const isRefundOrReturn =
        st.includes("refund") ||
        st.includes("return") ||
        historyStatuses.some((hs) => hs.includes("refund") || hs.includes("return"));
      const isReplaced =
        st.includes("replace") ||
        historyStatuses.some((hs) => hs.includes("replace"));

      if (isCancelled) {
        const cancelEntry = history.find((h) => String(h.status || h.label || "").toLowerCase().includes("cancel"));
        alerts.push({
          id: `order-cancel-${o.id}`,
          type: "alert",
          icon: "❌",
          title: `Order Cancelled #${o.id}`,
          description: `${o.customer || "Customer"}'s order was cancelled`,
          time: cancelEntry?.dateTime || cancelEntry?.time || o.orderDateTime || o.displayDate || o.date || "Recent",
          timestamp: cancelEntry?.timestamp || cancelEntry?.dateTime || o.createdAt || o.orderDateTime || o.displayDate || o.date || null,
          orderId: o.id,
          route: `/orders/${encodeURIComponent(o.id)}`,
          read: false,
        });
      }
      if (isRefundOrReturn) {
        const retEntry = history.find((h) => {
          const hs = String(h.status || h.label || "").toLowerCase();
          return hs.includes("refund") || hs.includes("return");
        });
        alerts.push({
          id: `order-refund-${o.id}`,
          type: "alert",
          icon: "↩️",
          title: `Return / Refund #${o.id}`,
          description: `${o.customer || "Customer"} requested a return/refund`,
          time: retEntry?.dateTime || retEntry?.time || o.orderDateTime || o.displayDate || o.date || "Recent",
          timestamp: retEntry?.timestamp || retEntry?.dateTime || o.createdAt || o.orderDateTime || o.displayDate || o.date || null,
          orderId: o.id,
          route: `/orders/${encodeURIComponent(o.id)}`,
          read: false,
        });
      }
      if (isReplaced) {
        const repEntry = history.find((h) => String(h.status || h.label || "").toLowerCase().includes("replace"));
        alerts.push({
          id: `order-replace-${o.id}`,
          type: "alert",
          icon: "🔄",
          title: `Replacement #${o.id}`,
          description: `${o.customer || "Customer"} requested a replacement`,
          time: repEntry?.dateTime || repEntry?.time || o.orderDateTime || o.displayDate || o.date || "Recent",
          timestamp: repEntry?.timestamp || repEntry?.dateTime || o.createdAt || o.orderDateTime || o.displayDate || o.date || null,
          orderId: o.id,
          route: `/orders/${encodeURIComponent(o.id)}`,
          read: false,
        });
      }

      // Always keep the original "New Order Placed" alert in history too!
      const placedEntry = history.find((h) => {
        const hs = String(h.status || h.label || "").toLowerCase();
        return hs.includes("order placed") || hs === "new";
      });
      alerts.push({
        id: `order-new-${o.id}`,
        type: "order",
        icon: "🛒",
        title: `New Order #${o.id}`,
        description: `${o.customer || "Customer"} placed an order (${o.amount || ""})`,
        time: placedEntry?.dateTime || placedEntry?.time || o.orderDateTime || o.displayDate || o.date || "Recent",
        timestamp: placedEntry?.timestamp || placedEntry?.dateTime || o.createdAt || o.orderDateTime || o.displayDate || o.date || null,
        orderId: o.id,
        route: `/orders/${encodeURIComponent(o.id)}`,
        read: false,
      });
    });

    const shortName = (name, max = 28) => {
      const s = String(name || "").trim();
      return s.length > max ? `${s.slice(0, max)}…` : s;
    };

    (productsList || []).forEach((p) => {
      const hasStockNum = p.stock !== undefined && p.stock !== null && p.stock !== "";
      const stockNum = hasStockNum ? Number(p.stock) : null;
      const out = p.status === "outstock" || (stockNum !== null && stockNum <= 0);
      const displayName = shortName(p.name, 26);
      const stockTs = p.updatedAt || p.createdAt || p.date || null;
      const stockTimeLabel = stockTs ? formatDateTimeDDMMYYYY(stockTs) : "";
      if (out) {
        alerts.push({
          id: `prod-oos-${p.id}`,
          type: "stock",
          icon: "🚨",
          title: `Out of Stock: ${displayName}`,
          description: "No units left — restock needed",
          time: stockTimeLabel || p.date || "Recent",
          timestamp: stockTs,
          route: `/products/${encodeURIComponent(p.id)}`,
          read: false,
        });
      } else if (lowStockAlerts.enabled && stockNum !== null) {
        const crit = Number(lowStockAlerts.criticalThreshold) || 5;
        const warn = Number(lowStockAlerts.warningThreshold) || 10;
        if (stockNum <= crit) {
          alerts.push({
            id: `prod-crit-${p.id}-${crit}`,
            type: "stock",
            icon: "🔴",
            title: `Urgent: ${displayName}`,
            description: `Only ${stockNum} ${stockNum === 1 ? "unit" : "units"} left — restock soon`,
            time: stockTimeLabel || p.date || "Recent",
            timestamp: stockTs,
            route: `/products/${encodeURIComponent(p.id)}`,
            read: false,
          });
        } else if (stockNum <= warn) {
          alerts.push({
            id: `prod-warn-${p.id}-${warn}`,
            type: "stock",
            icon: "⚠️",
            title: `Low Stock: ${displayName}`,
            description: `Only ${stockNum} ${stockNum === 1 ? "unit" : "units"} left in stock`,
            time: stockTimeLabel || p.date || "Recent",
            timestamp: stockTs,
            route: `/products/${encodeURIComponent(p.id)}`,
            read: false,
          });
        }
      }
    });

    (queriesList || []).forEach((q) => {
      const st = String(q.status || "").toLowerCase();
      if (st === "new" || st === "in_progress") {
        alerts.push({
          id: `qry-${q.id}`,
          type: "query",
          icon: "💬",
          title: `New Query ${q.id}`,
          description: `${q.customerName || q.name || "Customer"}: ${q.subject || ""}`,
          time: q.date || "Recent",
          timestamp: q.createdAt || q.date || null,
          route: `/queries/${encodeURIComponent(q.id)}`,
          read: false,
        });
      }
    });

    setNotifications((prev) => {
      let storedRead = [];
      let storedCleared = [];
      try {
        const parsedRead = JSON.parse(localStorage.getItem("sb_admin_read_alerts") || "[]");
        if (Array.isArray(parsedRead)) storedRead = parsedRead;
      } catch { }
      try {
        const parsedCleared = JSON.parse(localStorage.getItem("sb_admin_cleared_alerts") || "[]");
        if (Array.isArray(parsedCleared)) storedCleared = parsedCleared;
      } catch { }
      const clearedIds = new Set(storedCleared);
      const readIds = new Set([...storedRead, ...prev.filter((x) => x.read).map((x) => x.id)]);
      return alerts
        .filter((a) => !clearedIds.has(a.id))
        .map((a) => (readIds.has(a.id) ? { ...a, read: true } : a));
    });
  }, [ordersList, productsList, queriesList, lowStockAlerts]);

  const handleOrderCustomStartDateChange = (val) => {
    if (orderCustomEndDate && val && val > orderCustomEndDate) {
      setOrderDateRangeError("Start Date cannot be selected after End Date");
      setOrderCustomStartDate(val);
      return;
    }
    if (val && val > todayStr) {
      setOrderDateRangeError("Dates cannot be in the future");
      setOrderCustomStartDate(val);
      return;
    }
    setOrderDateRangeError("");
    setOrderCustomStartDate(val);
  };

  const handleOrderCustomEndDateChange = (val) => {
    if (orderCustomStartDate && val && val < orderCustomStartDate) {
      setOrderDateRangeError("End Date cannot be selected before Start Date");
      setOrderCustomEndDate(val);
      return;
    }
    if (val && val > todayStr) {
      setOrderDateRangeError("Dates cannot be in the future");
      setOrderCustomEndDate(val);
      return;
    }
    setOrderDateRangeError("");
    setOrderCustomEndDate(val);
  };

  const isOrderCustomRangeValid = !orderDateRangeError && Boolean(orderCustomStartDate && orderCustomEndDate);

  const updateOrderField = (orderId, fieldOrPatch, value) => {
    const rawPatch =
      fieldOrPatch && typeof fieldOrPatch === "object"
        ? { ...fieldOrPatch }
        : { [fieldOrPatch]: value };

    const isUnshipped =
      rawPatch.status &&
      ["new", "packed", "order placed", "cancel"].includes(rawPatch.status);

    const finalPatch = isUnshipped
      ? {
        ...rawPatch,
        shippingMethod: "",
        trackingNumber: "",
        trackingUrl: "",
      }
      : rawPatch;

    if (finalPatch.status) {
      logAdminAction("Order Status Changed", "Orders", `Changed order ${orderId} status to '${finalPatch.status}'`, "📦", "#38bdf8");
    } else {
      logAdminAction("Order Updated", "Orders", `Updated order ${orderId} fulfillment details`, "✏️", "#a78bfa");
    }

    setOrdersList((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, ...finalPatch } : o))
    );

    apiFetch(`/orders/${encodeURIComponent(orderId)}`, {
      method: "PUT",
      body: JSON.stringify(finalPatch),
    })
      .then((updated) => {
        if (updated && updated.id) {
          setOrdersList((prev) =>
            prev.map((o) => (o.id === orderId ? { ...o, ...updated } : o))
          );
        }
      })
      .catch(() => { });
  };

  // Filter Orders data by selected period and search query
  const filteredOrders = ordersList.filter(o => {
    // 1. Period filter (dynamic relative dates)
    let matchesPeriod = true;
    const getDaysAgoStr = (days) => {
      const d = new Date();
      d.setDate(d.getDate() - days);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    };
    if (orderTimeFilter === "today") {
      matchesPeriod = o.date === todayStr;
    } else if (orderTimeFilter === "7days") {
      matchesPeriod = o.date >= getDaysAgoStr(7);
    } else if (orderTimeFilter === "14days") {
      matchesPeriod = o.date >= getDaysAgoStr(14);
    } else if (orderTimeFilter === "1month") {
      matchesPeriod = o.date >= getDaysAgoStr(30);
    } else if (orderTimeFilter === "3months") {
      matchesPeriod = o.date >= getDaysAgoStr(90);
    } else if (orderTimeFilter === "6months") {
      matchesPeriod = o.date >= getDaysAgoStr(180);
    } else if (orderTimeFilter === "1year") {
      matchesPeriod = o.date >= getDaysAgoStr(365);
    } else if (orderTimeFilter === "2years") {
      matchesPeriod = o.date >= getDaysAgoStr(730);
    } else if (orderTimeFilter === "3years") {
      matchesPeriod = o.date >= getDaysAgoStr(1095);
    } else if (orderTimeFilter === "custom" && isOrderCustomRangeValid) {
      matchesPeriod = o.date >= orderCustomStartDate && o.date <= orderCustomEndDate;
    }

    if (!matchesPeriod) return false;

    // 2. Search filter
    if (orderSearch.trim()) {
      const q = orderSearch.toLowerCase().trim();
      const qClean = q.replace(/[₹,()]/g, "").trim();
      const qDigits = q.replace(/[^0-9]/g, ""); // strip symbols, spaces, commas to search numbers directly (e.g. "114900")
      const orderAmountDigits = (o.amount || "").replace(/[^0-9]/g, "");

      const displayAmountWithPayment = `${o.amount} (${o.paymentType || "Paid"})`.toLowerCase();
      const cleanDisplayAmount = displayAmountWithPayment.replace(/[₹,()]/g, "");

      const matchId = o.id.toLowerCase().includes(q) || o.id.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().includes(q);
      const matchCustomer = o.customer.toLowerCase().includes(q);
      const matchPhone = (o.phone || "").toLowerCase().includes(q) || (o.phone || "").replace(/[^0-9]/g, "").includes(q);
      const matchEmail = o.email.toLowerCase().includes(q);
      const matchItems = o.items.toLowerCase().includes(q);
      const matchAmount = o.amount.toLowerCase().includes(q) || (qDigits && orderAmountDigits.includes(qDigits)) || displayAmountWithPayment.includes(q) || cleanDisplayAmount.includes(qClean);
      const matchPayment = (o.paymentType || "").toLowerCase().includes(q) || (o.paymentMethod || "").toLowerCase().includes(q) || (q.includes("paid") && (o.paymentType || "Paid").toLowerCase() === "paid") || (q.includes("cod") && (o.paymentType || "").toLowerCase() === "cod");
      const matchStatus = (o.status || "").toLowerCase().includes(q);
      const matchShipping = (o.shippingMethod || "").toLowerCase().includes(q);
      const matchTracking = (o.trackingNumber || "").toLowerCase().includes(q);
      return Boolean(matchId || matchCustomer || matchPhone || matchEmail || matchItems || matchAmount || matchPayment || matchStatus || matchShipping || matchTracking);
    }

    return true;
  });

  const currentOrderStats = [
    { icon: "📦", label: "TOTAL ORDERS", value: isHydrating ? "..." : String(filteredOrders.length), color: "#38bdf8" },
    { icon: "💳", label: "TOTAL PAID ORDER", value: isHydrating ? "..." : String(filteredOrders.filter(o => String(o.payment || "").toLowerCase() !== "cod").length), color: "#a78bfa" },
    { icon: "💵", label: "TOTAL COD ORDER", value: isHydrating ? "..." : String(filteredOrders.filter(o => String(o.payment || "").toLowerCase() === "cod").length), color: "#fb923c" },
    { icon: "✅", label: "DELIVERED", value: isHydrating ? "..." : String(filteredOrders.filter(o => String(o.status || "").toLowerCase() === "delivered").length), color: "#34d399" },
    { icon: "⏳", label: "IN PROGRESS", value: isHydrating ? "..." : String(filteredOrders.filter(o => !["delivered", "cancel", "cancelled"].includes(String(o.status || "").toLowerCase())).length), color: "#fbbf24" },
    { icon: "❌", label: "CANCELLED", value: isHydrating ? "..." : String(filteredOrders.filter(o => ["cancel", "cancelled"].includes(String(o.status || "").toLowerCase())).length), color: "#f87171" },
  ];

  const toggleSelect = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === PRODUCTS.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(PRODUCTS.map(p => p.id)));
    }
  };

  const statusLabel = (s) => {
    switch (s) {
      case "published":
      case "active":
        return "Active";
      case "inactive":
        return "Inactive";
      case "outstock":
        return "Out of Stock";
      case "draft":
        return "Draft";
      case "archived":
        return "Archived";
      default:
        return s;
    }
  };

  // Products Metrics Calculation
  const totalProductsCount = productsList.length;
  const activeProductsCount = productsList.filter(p => p.status === "active" || p.status === "published").length;
  const inactiveProductsCount = productsList.filter(p => p.status === "inactive" || p.status === "draft" || p.status === "archived").length;
  const outOfStockCount = productsList.filter(p => p.status === "outstock" || Number(p.stock) === 0).length;

  // Filtered Products Calculation
  const filteredProducts = productsList.filter(p => {
    // 1. Status Dropdown Filter: (All / Active / Draft / Archived)
    if (productStatusFilter !== "all") {
      if (productStatusFilter === "active") {
        if (p.status !== "active" && p.status !== "published") return false;
      } else if (productStatusFilter === "inactive") {
        if (p.status !== "inactive") return false;
      } else if (productStatusFilter === "outstock") {
        if (p.status !== "outstock" && Number(p.stock) !== 0) return false;
      } else if (productStatusFilter === "draft") {
        if (p.status !== "draft") return false;
      } else if (productStatusFilter === "archived") {
        if (p.status !== "archived") return false;
      }
    }

    // 2. Quantity / Stock Dropdown Filter: (None / less than 10 / 30 / 50 / 100)
    if (productStockFilter) {
      const maxQty = Number(productStockFilter);
      const curStock = Number(String(p.stock).replace(/,/g, ""));
      if (curStock >= maxQty) return false;
    }

    // 3. Search query filter
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchSku = p.sku.toLowerCase().includes(q);
      const matchCat = p.category.toLowerCase().includes(q);
      if (!matchName && !matchSku && !matchCat) return false;
    }

    return true;
  });

  const handleSaveProduct = async (productPayload, isEditing) => {
    if (isEditing) {
      try {
        const saved = await apiFetch(`/products/${productPayload.id}`, {
          method: "PUT",
          body: JSON.stringify(productPayload),
        });
        setProductsList(prev => prev.map(p => (p.id === saved.id ? saved : p)));
      } catch {
        setProductsList(prev => prev.map(p => (p.id === productPayload.id ? productPayload : p)));
      }
      logAdminAction("Product Updated", "Products", `Modified details & pricing for '${productPayload.name}' (${productPayload.price})`, "🛍️", "#f43f5e");
    } else {
      try {
        const saved = await apiFetch("/products", {
          method: "POST",
          body: JSON.stringify(productPayload),
        });
        setProductsList(prev => [saved, ...prev]);
      } catch {
        setProductsList(prev => [productPayload, ...prev]);
      }
      logAdminAction("Product Created", "Products", `Added new catalog item '${productPayload.name}' in ${productPayload.category}`, "✨", "#34d399");
    }
  };

  const handleAddProductReviews = (productId, addedReviews) => {
    setProductsList(prev =>
      prev.map(p => {
        if (String(p.id) === String(productId)) {
          const updatedReviews = [...addedReviews, ...(p.reviews || [])];
          const newReviewsCount = updatedReviews.length;
          const newAvgRating = newReviewsCount > 0
            ? Number((updatedReviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / newReviewsCount).toFixed(1))
            : 0;
          apiFetch(`/products/${productId}`, {
            method: "PUT",
            body: JSON.stringify({ reviews: updatedReviews }),
          }).catch(() => { });
          return {
            ...p,
            reviews: updatedReviews,
            reviewsCount: newReviewsCount,
            rating: newAvgRating,
          };
        }
        return p;
      })
    );
  };

  const handleDeleteProductReview = (productId, reviewId) => {
    setProductsList(prev =>
      prev.map(p => {
        if (String(p.id) === String(productId)) {
          const updatedReviews = (p.reviews || []).filter(r => r.id !== reviewId);
          const newReviewsCount = updatedReviews.length;
          const newAvgRating = newReviewsCount > 0
            ? Number((updatedReviews.reduce((acc, r) => acc + Number(r.rating || 0), 0) / newReviewsCount).toFixed(1))
            : 0;
          apiFetch(`/products/${productId}`, {
            method: "PUT",
            body: JSON.stringify({ reviews: updatedReviews }),
          }).catch(() => { });
          return {
            ...p,
            reviews: updatedReviews,
            reviewsCount: newReviewsCount,
            rating: newAvgRating,
          };
        }
        return p;
      })
    );
  };

  const [productToast, setProductToast] = useState(null);

  const handleToggleProductStatus = (product) => {
    const isCurrentlyInactive = product.status === "inactive" || product.status === "draft";
    if (isCurrentlyInactive) {
      const mainCat = categoriesList.find(c => c.name === product.category);
      if (mainCat && mainCat.status !== "active") {
        setProductToast(`Cannot activate product: "${product.category}" category is inactive.`);
        setTimeout(() => setProductToast(null), 3500);
        return;
      }
    }
    const newStatus = isCurrentlyInactive
      ? (Number(product.stock) <= 0 ? "outstock" : "active")
      : "inactive";
    apiFetch(`/products/${product.id}`, {
      method: "PUT",
      body: JSON.stringify({ status: newStatus }),
    }).catch(() => { });
    setProductsList(prev =>
      prev.map(p => (p.id === product.id ? { ...p, status: newStatus } : p))
    );
  };

  const inactivateProductsByCategory = (categoryName, subCategoryName = null) => {
    const affectedIds = new Set();
    productsList.forEach(p => {
      if (p.category !== categoryName) return;
      if (subCategoryName && p.subCategory !== subCategoryName) return;
      if (p.status !== "inactive") {
        affectedIds.add(p.id);
        apiFetch(`/products/${p.id}`, {
          method: "PUT",
          body: JSON.stringify({ status: "inactive" }),
        }).catch(() => { });
      }
    });
    if (affectedIds.size > 0) {
      setProductsList(prev =>
        prev.map(p => (affectedIds.has(p.id) ? { ...p, status: "inactive" } : p))
      );
    }
  };

  const handleSaveCategory = async (categoryPayload, isEditing) => {
    if (isEditing) {
      const prevCat = categoriesList.find(c => c.id === categoryPayload.id);
      try {
        await apiFetch(`/categories/${categoryPayload.id}`, {
          method: "PUT",
          body: JSON.stringify(categoryPayload),
        });
      } catch { }
      setCategoriesList(prev => prev.map(c => (c.id === categoryPayload.id ? categoryPayload : c)));
      if (categoryPayload.status === "inactive") {
        inactivateProductsByCategory(categoryPayload.name);
      } else if (prevCat && Array.isArray(prevCat.subCategories)) {
        const nextSubs = new Set(categoryPayload.subCategories || []);
        prevCat.subCategories.forEach(sub => {
          if (!nextSubs.has(sub)) {
            inactivateProductsByCategory(categoryPayload.name, sub);
          }
        });
      }
      logAdminAction("Category Updated", "Categories", `Updated details for '${categoryPayload.name}' (Sub-cats: ${categoryPayload.subCategories?.length || 0})`, "✏️", "#38bdf8");
    } else {
      try {
        const saved = await apiFetch("/categories", {
          method: "POST",
          body: JSON.stringify(categoryPayload),
        });
        setCategoriesList(prev => [saved, ...prev]);
      } catch {
        setCategoriesList(prev => [categoryPayload, ...prev]);
      }
      logAdminAction("Category Created", "Categories", `Created new category '${categoryPayload.name}' with ${categoryPayload.subCategories?.length || 0} sub-categories`, "📑", "#34d399");
    }
  };

  const handleToggleCategoryStatus = (cat) => {
    const newStatus = cat.status === "active" ? "inactive" : "active";
    apiFetch(`/categories/${cat.id}`, {
      method: "PUT",
      body: JSON.stringify({ status: newStatus }),
    }).catch(() => { });
    setCategoriesList(prev =>
      prev.map(c => (c.id === cat.id ? { ...c, status: newStatus } : c))
    );
    if (newStatus === "inactive") {
      inactivateProductsByCategory(cat.name);
    }
  };

  // Category Metrics
  const totalCategoriesCount = categoriesList.length;
  const activeCategoriesCount = categoriesList.filter(c => c.status === "active").length;
  const inactiveCategoriesCount = categoriesList.filter(c => c.status === "inactive" || c.status === "archived").length;

  const filteredCategories = categoriesList.filter(c => {
    // 1. Status Filter
    if (catStatusFilter !== "all") {
      if (c.status !== catStatusFilter) return false;
    }
    // 2. Search
    if (catSearch.trim()) {
      const q = catSearch.toLowerCase();
      const matchName = c.name.toLowerCase().includes(q);
      const matchSlug = c.slug.toLowerCase().includes(q);
      const matchDesc = (c.description || "").toLowerCase().includes(q);
      if (!matchName && !matchSlug && !matchDesc) return false;
    }
    return true;
  });

  const filteredLogsAll = activityLogs.filter(log => {
    if (activityCategoryFilter !== "all" && log.category !== activityCategoryFilter) return false;
    if (activitySearch.trim()) {
      const q = activitySearch.toLowerCase();
      return (
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.category.toLowerCase().includes(q) ||
        log.admin.toLowerCase().includes(q) ||
        log.id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categoriesPagination = usePagination(filteredCategories, 10);
  const ordersPagination = usePagination(filteredOrders, 10);
  const productsPagination = usePagination(filteredProducts, 10);
  const activityPagination = usePagination(filteredLogsAll, 10);

  const baseDashboardData = DASHBOARD_DATA_BY_PERIOD[timeFilter] || DASHBOARD_DATA_BY_PERIOD["1month"];
  const dashGetDaysAgo = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const dashPeriodOrders = (ordersList || []).filter((o) => {
    if (timeFilter === "today") return o.date === todayStr;
    if (timeFilter === "7days") return o.date >= dashGetDaysAgo(7);
    if (timeFilter === "14days") return o.date >= dashGetDaysAgo(14);
    if (timeFilter === "1month") return o.date >= dashGetDaysAgo(30);
    if (timeFilter === "3months") return o.date >= dashGetDaysAgo(90);
    if (timeFilter === "6months") return o.date >= dashGetDaysAgo(180);
    if (timeFilter === "1year") return o.date >= dashGetDaysAgo(365);
    if (timeFilter === "2years") return o.date >= dashGetDaysAgo(730);
    if (timeFilter === "3years") return o.date >= dashGetDaysAgo(1095);
    if (timeFilter === "custom" && isCustomRangeValid) return o.date >= customStartDate && o.date <= customEndDate;
    return true;
  });
  const dashRevenue = dashPeriodOrders
    .filter((o) => !["cancel", "cancelled"].includes(String(o.status || "").toLowerCase()))
    .reduce((sum, o) => {
      const n = Number(String(o.total || "0").replace(/[^0-9.-]/g, ""));
      return sum + (Number.isFinite(n) ? n : 0);
    }, 0);
  const dashDelivered = dashPeriodOrders.filter((o) => String(o.status || "").toLowerCase() === "delivered").length;
  const dashCancelled = dashPeriodOrders.filter((o) => ["cancel", "cancelled"].includes(String(o.status || "").toLowerCase())).length;
  const dashInProgress = dashPeriodOrders.length - dashDelivered - dashCancelled;
  const dashTotalCustomers = (customersList || []).length;
  const dashActiveCustomers = (customersList || []).filter((c) => String(c.status || "active").toLowerCase() === "active").length;
  const dashActiveCoupons = (INITIAL_DISCOUNTS || []).filter((d) => String(d.status || "").toLowerCase() === "active").length;

  const currentDashboardData = {
    ...baseDashboardData,
    metrics: [
      { id: "revenue", icon: "💰", label: "TOTAL REVENUE", value: isHydrating ? "..." : formatINR(dashRevenue), color: "#a78bfa" },
      { id: "orders", icon: "📦", label: "TOTAL ORDER", value: isHydrating ? "..." : String(dashPeriodOrders.length), color: "#38bdf8" },
      { id: "delivered_orders", icon: "✅", label: "TOTAL DELIVERED ORDER", value: isHydrating ? "..." : String(dashDelivered), color: "#34d399" },
      { id: "inprogress_orders", icon: "⏳", label: "TOTAL INPROGRESS ORDER", value: isHydrating ? "..." : String(dashInProgress), color: "#fbbf24" },
      { id: "cancel_orders", icon: "❌", label: "TOTAL CANCEL ORDER", value: isHydrating ? "..." : String(dashCancelled), color: "#f87171" },
      { id: "customers", icon: "👥", label: "TOTAL CUSTOMER", value: isHydrating ? "..." : String(dashTotalCustomers), color: "#818cf8" },
      { id: "active_customers", icon: "🟢", label: "TOTAL ACTIVE CUSTOMER", value: isHydrating ? "..." : String(dashActiveCustomers), color: "#34d399" },
      { id: "active_coupons", icon: "🏷️", label: "TOTAL ACTIVE DISCOUNT COUPON", value: isHydrating ? "..." : String(dashActiveCoupons), color: "#e879f9" },
    ],
  };

  if (!isAuthenticated) {
    return (
      <LoginPage
        onLoginSuccess={(adminData) => {
          localStorage.setItem("sb_admin_auth", "true");
          if (adminData && typeof adminData === "object") {
            const nextProfile = {
              ...DEFAULT_PROFILE_USER,
              ...adminData,
              name: adminData.name || DEFAULT_PROFILE_USER.name,
              email: adminData.email || DEFAULT_PROFILE_USER.email,
              role: adminData.role || DEFAULT_PROFILE_USER.role,
              avatar: adminData.avatar || DEFAULT_PROFILE_USER.avatar,
            };
            localStorage.setItem("sb_admin_profile", JSON.stringify(nextProfile));
            setProfileUser(nextProfile);
          }
          setIsAuthenticated(true);
          navigate("/dashboard");
        }}
      />
    );
  }

  return (
    <div className="admin-root">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={`admin-sidebar-backdrop ${mobileMenuOpen ? "open" : ""}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* ════════ LEFT SIDEBAR ════════ */}
      <aside className={`admin-sidebar ${!sidebarOpen ? "collapsed" : ""} ${mobileMenuOpen ? "mobile-open" : ""}`}>
        <div className="sidebar-header">
          <div className="brand" onClick={() => navigate("/dashboard")} style={{ cursor: "pointer" }} title="SB Admin">
            <div className="brand-icon">SB</div>
            <span className="brand-name">SB Admin</span>
          </div>
          <button
            type="button"
            className="sidebar-mobile-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
          <button
            type="button"
            className="sidebar-arrow-toggle"
            onClick={() => setSidebarOpen(prev => !prev)}
            title={sidebarOpen ? "Collapse sidebar menu" : "Expand sidebar menu"}
            aria-label={sidebarOpen ? "Collapse sidebar menu" : "Expand sidebar menu"}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: sidebarOpen ? "rotate(0deg)" : "rotate(180deg)",
                transition: "transform 0.3s ease",
              }}
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
        </div>

        <nav className="sidebar-menu">
          {/* Main section */}
          <div className="menu-section">
            <div className="menu-label">Main</div>
            {MAIN_MENU.map(item => {
              // Dynamic live counts for sidebar badges
              let badgeCount = item.badge;
              let badgeColor = undefined;
              if (item.id === "orders") {
                badgeCount = (ordersList || []).filter(o => o.status === "order placed").length;
              } else if (item.id === "queries") {
                badgeCount = queriesList.filter(q => q.status === "new" || q.status === "in_progress").length;
                badgeColor = "#38bdf8";
              }

              return (
                <NavLink
                  key={item.id}
                  to={item.path}
                  title={item.label}
                  className={({ isActive }) =>
                    `menu-item ${isActive ||
                      (item.id === "orders" && location.pathname.startsWith("/orders")) ||
                      (item.id === "customers" && location.pathname.startsWith("/customers")) ||
                      (item.id === "products" && location.pathname.startsWith("/products")) ||
                      (item.id === "categories" && location.pathname.startsWith("/categories")) ||
                      (item.id === "queries" && location.pathname.startsWith("/queries")) ||
                      (item.id === "notifications-send" && location.pathname.startsWith("/notifications-send"))
                      ? "active"
                      : ""
                    }`
                  }
                >
                  <span className="menu-icon">{item.icon}</span>
                  <span className="menu-text">{item.label}</span>
                  {badgeCount ? (
                    <span
                      className="menu-badge"
                      style={badgeColor ? { background: badgeColor, color: "#fff", fontWeight: 700 } : {}}
                    >
                      {badgeCount}
                    </span>
                  ) : null}
                  {item.arrow && <span className="menu-arrow">▼</span>}
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="sidebar-footer">
          <NavLink
            to="/settings"
            title={profileUser.name}
            className={({ isActive }) => `menu-item ${isActive ? "active" : ""}`}
            style={{ marginBottom: "0.1rem", gap: "0.55rem" }}
          >
            <img
              src={profileUser.avatar}
              alt={profileUser.name}
              style={{
                width: "22px",
                height: "22px",
                minWidth: "22px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "1px solid rgba(167, 139, 250, 0.45)",
                flexShrink: 0,
              }}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
            <span
              className="menu-text"
              style={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                fontWeight: 600,
              }}
            >
              {profileUser.name}
            </span>
          </NavLink>
          <NavLink
            to="/home-design"
            title="Home Page Design"
            className={({ isActive }) => `menu-item ${isActive ? "active" : ""}`}
          >
            <span className="menu-icon">🏠</span>
            <span className="menu-text">Home Page Design</span>
          </NavLink>
          <NavLink
            to="/page-settings"
            title="Admin Settings"
            className={({ isActive }) => `menu-item ${isActive ? "active" : ""}`}
          >
            <span className="menu-icon">🧩</span>
            <span className="menu-text">Admin Settings</span>
          </NavLink>
          <div className="sidebar-copyright">
            <p>© {CURRENT_YEAR} SB Admin</p>
            <span>All rights reserved</span>
          </div>
        </div>
      </aside>

      {/* ════════ MAIN AREA ════════ */}
      <div className={`admin-main ${!sidebarOpen ? "sidebar-collapsed" : ""}`}>

        {/* Top bar */}
        <header className="admin-topbar" style={{ justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            </button>
            <div className="topbar-mobile-brand" onClick={() => navigate("/dashboard")}>
              <div className="brand-icon" style={{ width: "30px", height: "30px", fontSize: "0.75rem" }}>SB</div>
              <span>SB Admin</span>
            </div>
          </div>

          <div className="topbar-actions" style={{ marginLeft: "auto", position: "relative" }}>
            {/* Notification Menu Container */}
            <div className="notif-wrapper" ref={notifDropdownRef} style={{ position: "relative" }}>
              <button
                className={`topbar-icon-btn ${isNotifOpen ? "active" : ""}`}
                title="Notifications"
                onClick={() => setIsNotifOpen(prev => !prev)}
                aria-label="Notifications"
                aria-expanded={isNotifOpen}
                style={{
                  position: "relative",
                  width: "42px",
                  height: "42px",
                  borderRadius: "50%",
                  background: isNotifOpen ? "rgba(139, 92, 246, 0.2)" : "rgba(255, 255, 255, 0.05)",
                  border: isNotifOpen ? "1px solid var(--purple)" : "1px solid rgba(255, 255, 255, 0.1)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  color: isNotifOpen ? "#c084fc" : "#e2e8f0",
                  transition: "all 0.2s ease",
                  boxShadow: isNotifOpen ? "0 0 15px rgba(139, 92, 246, 0.4)" : "none",
                }}
              >
                {/* Modern Bell SVG Icon */}
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>

                {/* Unread Badge Count or Glowing Dot */}
                {unreadNotifCount > 0 && (
                  <span
                    style={{
                      position: "absolute",
                      top: "-2px",
                      right: "-2px",
                      background: "linear-gradient(135deg, #ef4444, #f43f5e)",
                      color: "#fff",
                      fontSize: "0.68rem",
                      fontWeight: 700,
                      minWidth: "18px",
                      height: "18px",
                      borderRadius: "10px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "0 4px",
                      border: "2px solid #0f1322",
                      boxShadow: "0 0 8px rgba(239, 68, 68, 0.6)",
                      animation: "pulse-subtle 2s infinite ease-in-out",
                    }}
                  >
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification Popover Dropdown */}
              {isNotifOpen && (
                <div
                  className="notif-dropdown-menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 12px)",
                    right: 0,
                    width: "390px",
                    maxWidth: "92vw",
                    background: "rgba(18, 22, 38, 0.98)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgba(139, 92, 246, 0.3)",
                    borderRadius: "16px",
                    boxShadow: "0 18px 40px -10px rgba(0, 0, 0, 0.7), 0 0 25px rgba(139, 92, 246, 0.15)",
                    zIndex: 1000,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    animation: "fadeInDown 0.2s ease-out",
                  }}
                >
                  {/* Header */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "1rem 1.25rem 0.75rem",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ fontSize: "1.05rem", fontWeight: 700, color: "#fff" }}>
                        Notifications
                      </span>
                      {unreadNotifCount > 0 && (
                        <span
                          style={{
                            background: "rgba(139, 92, 246, 0.2)",
                            color: "#c084fc",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            padding: "0.15rem 0.5rem",
                            borderRadius: "12px",
                            border: "1px solid rgba(139, 92, 246, 0.35)",
                          }}
                        >
                          {unreadNotifCount} new
                        </span>
                      )}
                    </div>
                    {unreadNotifCount > 0 && (
                      <button
                        onClick={markAllNotifsAsRead}
                        style={{
                          background: "transparent",
                          border: "none",
                          color: "var(--purple-light, #a78bfa)",
                          fontSize: "0.78rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          padding: "0.2rem 0.4rem",
                          borderRadius: "4px",
                          transition: "color 0.15s",
                        }}
                        onMouseEnter={e => (e.currentTarget.style.textDecoration = "underline")}
                        onMouseLeave={e => (e.currentTarget.style.textDecoration = "none")}
                      >
                        Mark all as read
                      </button>
                    )}
                  </div>

                  {/* Filter Pills */}
                  <div
                    style={{
                      display: "flex",
                      gap: "0.4rem",
                      padding: "0.6rem 1.25rem",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                      background: "rgba(0, 0, 0, 0.2)",
                    }}
                  >
                    {[
                      { key: "all", label: "All" },
                      { key: "unread", label: `Unread (${unreadNotifCount})` },
                    ].map(tab => (
                      <button
                        key={tab.key}
                        onClick={() => setNotifTab(tab.key)}
                        style={{
                          background: notifTab === tab.key ? "rgba(139, 92, 246, 0.25)" : "transparent",
                          border: notifTab === tab.key ? "1px solid rgba(139, 92, 246, 0.5)" : "1px solid transparent",
                          color: notifTab === tab.key ? "#fff" : "var(--text-muted, #94a3b8)",
                          borderRadius: "20px",
                          padding: "0.25rem 0.65rem",
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Notification Items List (Grouped: Today / Yesterday / DD-MM-YYYY) */}
                  <div
                    style={{
                      maxHeight: "380px",
                      overflowY: "auto",
                      padding: "0.25rem 0 0.4rem",
                    }}
                  >
                    {(() => {
                      const filteredNotifs = notifications.filter((n) =>
                        notifTab === "unread" ? !n.read : true
                      );
                      if (filteredNotifs.length === 0) {
                        return (
                          <div
                            style={{
                              padding: "2.5rem 1rem",
                              textAlign: "center",
                              color: "var(--text-muted, #94a3b8)",
                              fontSize: "0.85rem",
                            }}
                          >
                            <div style={{ fontSize: "1.8rem", marginBottom: "0.5rem" }}>🔔</div>
                            <p style={{ margin: 0 }}>No notifications found</p>
                          </div>
                        );
                      }

                      const parseNotifDate = (val) => {
                        if (!val) return null;
                        if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val;
                        const s = String(val).trim();
                        if (!s) return null;
                        const m = s.match(/^(\d{2})-(\d{2})-(\d{4})(?:,\s*(\d{1,2}):(\d{2})\s*(am|pm)?)?$/i);
                        if (m) {
                          const dd = Number(m[1]);
                          const mm = Number(m[2]) - 1;
                          const yyyy = Number(m[3]);
                          let hh = m[4] !== undefined ? Number(m[4]) : 0;
                          const min = m[5] !== undefined ? Number(m[5]) : 0;
                          const ap = (m[6] || "").toLowerCase();
                          if (ap === "pm" && hh < 12) hh += 12;
                          if (ap === "am" && hh === 12) hh = 0;
                          const dt = new Date(yyyy, mm, dd, hh, min, 0);
                          return Number.isNaN(dt.getTime()) ? null : dt;
                        }
                        const dt = new Date(s);
                        return Number.isNaN(dt.getTime()) ? null : dt;
                      };

                      const now = new Date();
                      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                      const yesterdayStart = todayStart - 86400000;

                      const groupMap = new Map();
                      filteredNotifs.forEach((n) => {
                        const dt = parseNotifDate(n.timestamp) || parseNotifDate(n.time);
                        let key = "Today";
                        let label = "Today";
                        let sortOrder = 0;
                        let sortDateMs = todayStart;
                        let timeDisplay = n.time || "";

                        if (dt) {
                          const dayStart = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
                          const formattedTime = dt.toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                            hour12: true,
                          });
                          if (dayStart >= todayStart) {
                            key = "Today";
                            label = "Today";
                            sortOrder = 0;
                            sortDateMs = todayStart;
                            timeDisplay = formattedTime;
                          } else if (dayStart >= yesterdayStart) {
                            key = "Yesterday";
                            label = "Yesterday";
                            sortOrder = 1;
                            sortDateMs = yesterdayStart;
                            timeDisplay = formattedTime;
                          } else {
                            const dateStr = formatDateDDMMYYYY(dt);
                            key = dateStr;
                            label = dateStr;
                            sortOrder = 2;
                            sortDateMs = dayStart;
                            timeDisplay = formattedTime;
                          }
                        } else if (n.type !== "stock") {
                          key = "Earlier";
                          label = "Earlier";
                          sortOrder = 3;
                          sortDateMs = 0;
                        }

                        if (!groupMap.has(key)) {
                          groupMap.set(key, { key, label, sortOrder, sortDateMs, items: [] });
                        }
                        groupMap.get(key).items.push({
                          ...n,
                          displayTime: timeDisplay,
                          fullDateTime: dt ? formatDateTimeDDMMYYYY(dt) : n.time || "",
                        });
                      });

                      const groups = Array.from(groupMap.values()).sort((a, b) => {
                        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
                        return b.sortDateMs - a.sortDateMs;
                      });

                      return groups.map((group) => {
                        const isCollapsed = Boolean(collapsedNotifGroups[group.key]);
                        return (
                          <div key={group.key}>
                            <button
                              type="button"
                              onClick={() => toggleNotifGroup(group.key)}
                              style={{
                                width: "100%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                padding: "0.45rem 1.25rem",
                                background: "rgba(255, 255, 255, 0.04)",
                                borderTop: "1px solid rgba(255, 255, 255, 0.05)",
                                borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                                borderLeft: "none",
                                borderRight: "none",
                                cursor: "pointer",
                                color: "#e2e8f0",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                letterSpacing: "0.02em",
                                position: "sticky",
                                top: 0,
                                zIndex: 2,
                                backdropFilter: "blur(8px)",
                              }}
                            >
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem" }}>
                                <span
                                  style={{
                                    display: "inline-block",
                                    fontSize: "0.7rem",
                                    color: "#a78bfa",
                                    transform: isCollapsed ? "rotate(-90deg)" : "rotate(0deg)",
                                    transition: "transform 0.18s ease",
                                  }}
                                >
                                  ▾
                                </span>
                                <span>{group.label}</span>
                              </span>
                              <span
                                style={{
                                  background: "rgba(139, 92, 246, 0.2)",
                                  color: "#c084fc",
                                  fontSize: "0.68rem",
                                  fontWeight: 700,
                                  padding: "0.08rem 0.45rem",
                                  borderRadius: "10px",
                                }}
                              >
                                {group.items.length}
                              </span>
                            </button>

                            {!isCollapsed &&
                              group.items.map((n) => (
                                <div
                                  key={n.id}
                                  onClick={() => {
                                    markNotifAsRead(n.id);
                                    if (n.route) {
                                      setIsNotifOpen(false);
                                      navigate(n.route);
                                    } else if (n.orderId) {
                                      setIsNotifOpen(false);
                                      navigate(`/orders/${n.orderId}`);
                                    }
                                  }}
                                  style={{
                                    display: "flex",
                                    alignItems: "flex-start",
                                    gap: "0.85rem",
                                    padding: "0.85rem 1.25rem",
                                    borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                                    background: n.read ? "transparent" : "rgba(139, 92, 246, 0.06)",
                                    cursor: n.route || n.orderId ? "pointer" : "default",
                                    transition: "background 0.15s",
                                    position: "relative",
                                  }}
                                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)")}
                                  onMouseLeave={(e) =>
                                    (e.currentTarget.style.background = n.read ? "transparent" : "rgba(139, 92, 246, 0.06)")
                                  }
                                >
                                  {/* Icon badge */}
                                  <div
                                    style={{
                                      width: "36px",
                                      height: "36px",
                                      borderRadius: "10px",
                                      background: n.badgeBg || "rgba(255,255,255,0.08)",
                                      border: `1px solid ${n.badgeColor || "rgba(255,255,255,0.15)"}44`,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: "1.05rem",
                                      flexShrink: 0,
                                      marginTop: "2px",
                                    }}
                                  >
                                    {n.icon}
                                  </div>

                                  {/* Content */}
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        marginBottom: "0.2rem",
                                      }}
                                    >
                                      <span
                                        title={n.title}
                                        style={{
                                          fontSize: "0.86rem",
                                          fontWeight: n.read ? 600 : 700,
                                          color: n.read ? "#cbd5e1" : "#fff",
                                          minWidth: 0,
                                          flex: 1,
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {n.title}
                                      </span>
                                      <span
                                        title={n.fullDateTime}
                                        style={{
                                          fontSize: "0.7rem",
                                          color: "var(--text-muted, #94a3b8)",
                                          whiteSpace: "nowrap",
                                          flexShrink: 0,
                                          marginLeft: "0.5rem",
                                        }}
                                      >
                                        {n.displayTime}
                                      </span>
                                    </div>
                                    <p
                                      style={{
                                        margin: 0,
                                        fontSize: "0.79rem",
                                        color: "var(--text-secondary, #94a3b8)",
                                        lineHeight: 1.4,
                                        overflow: "hidden",
                                        textOverflow: "ellipsis",
                                        display: "-webkit-box",
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: "vertical",
                                      }}
                                    >
                                      {n.description}
                                    </p>
                                    {n.orderId && (
                                      <div
                                        style={{
                                          marginTop: "0.35rem",
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "0.3rem",
                                          fontSize: "0.72rem",
                                          color: "var(--purple-light, #a78bfa)",
                                          fontWeight: 600,
                                        }}
                                      >
                                        <span>View Order #{n.orderId}</span>
                                        <span>→</span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Unread indicator dot */}
                                  {!n.read && (
                                    <div
                                      style={{
                                        width: "7px",
                                        height: "7px",
                                        borderRadius: "50%",
                                        background: "#8b5cf6",
                                        boxShadow: "0 0 6px #8b5cf6",
                                        flexShrink: 0,
                                        marginTop: "8px",
                                      }}
                                    />
                                  )}
                                </div>
                              ))}
                          </div>
                        );
                      });
                    })()}
                  </div>

                  {/* Footer: Clear all notifications with confirmation */}
                  {notifications.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "flex-end",
                        padding: "0.65rem 1.25rem",
                        borderTop: "1px solid rgba(255, 255, 255, 0.08)",
                        background: "rgba(0, 0, 0, 0.25)",
                      }}
                    >
                      {confirmClearNotifs ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", width: "100%", justifyContent: "space-between" }}>
                          <span style={{ fontSize: "0.75rem", color: "#fca5a5", fontWeight: 600 }}>
                            Are you sure? Clear all?
                          </span>
                          <div style={{ display: "flex", gap: "0.4rem" }}>
                            <button
                              type="button"
                              onClick={() => setConfirmClearNotifs(false)}
                              style={{
                                padding: "0.25rem 0.6rem",
                                borderRadius: "6px",
                                border: "1px solid rgba(255,255,255,0.14)",
                                background: "rgba(255,255,255,0.06)",
                                color: "#e2e8f0",
                                fontSize: "0.72rem",
                                fontWeight: 600,
                                cursor: "pointer",
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={clearAllNotifs}
                              style={{
                                padding: "0.25rem 0.65rem",
                                borderRadius: "6px",
                                border: "none",
                                background: "linear-gradient(135deg, #ef4444, #dc2626)",
                                color: "#fff",
                                fontSize: "0.72rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              Clear All
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearNotifs(true)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--text-muted, #94a3b8)",
                            fontSize: "0.75rem",
                            fontWeight: 600,
                            cursor: "pointer",
                            transition: "color 0.15s",
                          }}
                          onMouseEnter={e => (e.currentTarget.style.color = "#ef4444")}
                          onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted, #94a3b8)")}
                        >
                          Clear all notifications
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Avatar with Dropdown */}
            <div className="profile-wrapper" ref={profileDropdownRef} style={{ position: "relative" }}>
              <button
                className={`profile-avatar-btn ${isProfileOpen ? "active" : ""}`}
                onClick={() => setIsProfileOpen(prev => !prev)}
                title="Account Settings & Profile"
                aria-label="Account Settings"
                aria-expanded={isProfileOpen}
                style={{
                  background: "none",
                  border: isProfileOpen ? "2px solid var(--purple)" : "2px solid rgba(255, 255, 255, 0.15)",
                  padding: 0,
                  borderRadius: "50%",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  outline: "none",
                  transition: "all 0.2s ease",
                  boxShadow: isProfileOpen ? "0 0 15px rgba(139, 92, 246, 0.5)" : "none",
                }}
              >
                <img
                  src={profileUser.avatar}
                  alt={profileUser.name}
                  style={{
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    objectFit: "cover",
                    display: "block",
                  }}
                  onError={(e) => {
                    // Fallback avatar safely without innerHTML
                    const img = e.currentTarget;
                    const parent = img.parentElement;
                    if (!parent) return;
                    img.style.display = "none";
                    parent.textContent = "";
                    const fallback = document.createElement("div");
                    fallback.style.cssText =
                      "width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#8b5cf6,#06b6d4);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:0.9rem;";
                    fallback.textContent = (profileUser.name || "JD").slice(0, 2).toUpperCase();
                    parent.appendChild(fallback);
                  }}
                />
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileOpen && (
                <div
                  className="profile-dropdown-menu"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 12px)",
                    right: 0,
                    width: "250px",
                    background: "rgba(18, 22, 38, 0.98)",
                    backdropFilter: "blur(16px)",
                    border: "1px solid rgba(139, 92, 246, 0.3)",
                    borderRadius: "16px",
                    boxShadow: "0 18px 40px -10px rgba(0, 0, 0, 0.7), 0 0 25px rgba(139, 92, 246, 0.15)",
                    zIndex: 1000,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                    animation: "fadeInDown 0.2s ease-out",
                  }}
                >
                  {/* User Info Header */}
                  <div
                    style={{
                      padding: "1rem 1.25rem 0.85rem",
                      borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.75rem",
                    }}
                  >
                    <img
                      src={profileUser.avatar}
                      alt={profileUser.name}
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "1px solid rgba(139, 92, 246, 0.4)",
                      }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontSize: "0.88rem",
                          fontWeight: 700,
                          color: "#fff",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {profileUser.name}
                      </div>
                      <div
                        style={{
                          fontSize: "0.74rem",
                          color: "var(--purple-light, #a78bfa)",
                          fontWeight: 500,
                        }}
                      >
                        {profileUser.role}
                      </div>
                    </div>
                  </div>

                  {/* Actions List */}
                  <div style={{ padding: "0.5rem" }}>
                    {/* Profile */}
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        setActiveProfileTab("profile");
                        setOldPassword("");
                        setNewPassword("");
                        setConfirmPassword("");
                        setPasswordError("");
                        setPasswordSuccess(false);
                        navigate("/settings");
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.65rem 0.85rem",
                        background: "transparent",
                        border: "none",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                        fontSize: "0.85rem",
                        fontWeight: 500,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        textAlign: "left",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = "rgba(139, 92, 246, 0.15)";
                        e.currentTarget.style.color = "#c084fc";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "#e2e8f0";
                      }}
                    >
                      <span style={{ fontSize: "1.05rem" }}>👤</span>
                      <span>Profile</span>
                    </button>

                    {/* Change Password */}
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        setActiveProfileTab("password");
                        setOldPassword("");
                        setNewPassword("");
                        setConfirmPassword("");
                        setPasswordError("");
                        setPasswordSuccess(false);
                        navigate("/settings");
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.65rem 0.85rem",
                        background: "transparent",
                        border: "none",
                        borderRadius: "10px",
                        color: "#e2e8f0",
                        fontSize: "0.85rem",
                        fontWeight: 500,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        textAlign: "left",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = "rgba(139, 92, 246, 0.15)";
                        e.currentTarget.style.color = "#c084fc";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "#e2e8f0";
                      }}
                    >
                      <span style={{ fontSize: "1.05rem" }}>🔑</span>
                      <span>Change Password</span>
                    </button>

                    <div
                      style={{
                        height: "1px",
                        background: "rgba(255, 255, 255, 0.08)",
                        margin: "0.4rem 0.3rem",
                      }}
                    />

                    {/* Logout */}
                    <button
                      onClick={() => {
                        setIsProfileOpen(false);
                        setShowLogoutConfirm(true);
                      }}
                      style={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.65rem 0.85rem",
                        background: "transparent",
                        border: "none",
                        borderRadius: "10px",
                        color: "#ef4444",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                        textAlign: "left",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.background = "rgba(239, 68, 68, 0.12)";
                        e.currentTarget.style.color = "#f87171";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.background = "transparent";
                        e.currentTarget.style.color = "#ef4444";
                      }}
                    >
                      <span style={{ fontSize: "1.05rem" }}>🚪</span>
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content with Routes */}
        <main className="admin-content">
          <RouteErrorBoundary>
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />

              {/* ════════ DASHBOARD ROUTE ════════ */}
              <Route
                path="/dashboard"
                element={
                  <>
                    {/* Page header */}
                    <div className="page-header" style={{ alignItems: "center" }}>
                      <div className="page-header-left">
                        <h1 className="page-title">Dashboard Overview</h1>
                        <p className="page-subtitle">Real-time metrics and performance overview</p>
                      </div>
                      <div className="page-actions">
                        <button className="btn btn-outline" onClick={() => navigate("/orders")}>📦 Orders</button>
                        <button className="btn btn-outline" onClick={() => navigate("/products")}>🛍️ Products</button>
                        <button className="btn btn-outline" onClick={() => navigate("/categories")}>📑 Categories</button>
                      </div>
                    </div>

                    {/* Time Range Filter Bar */}
                    <div className="dashboard-filter-card">
                      <div className="dashboard-filter-header">
                        <span className="dashboard-filter-title">
                          <span>📅</span> Filter By Period:
                        </span>
                        {timeFilter === "custom" && (
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                            <div className={`custom-date-inputs ${dateRangeError ? "date-input-error" : ""}`}>
                              <div className="date-input-group">
                                <label>From:</label>
                                <div className="custom-date-field">
                                  <span className={`date-display-text ${!customStartDate ? "placeholder" : ""}`}>
                                    {customStartDate ? formatDisplayDate(customStartDate) : "DD-MM-YYYY"}
                                  </span>
                                  <input
                                    type="date"
                                    value={customStartDate}
                                    max={customEndDate || todayStr}
                                    onClick={(e) => {
                                      if (typeof e.target.showPicker === 'function') {
                                        e.target.showPicker();
                                      }
                                    }}
                                    onChange={(e) => handleCustomStartDateChange(e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="date-input-group">
                                <label>To:</label>
                                <div className="custom-date-field">
                                  <span className={`date-display-text ${!customEndDate ? "placeholder" : ""}`}>
                                    {customEndDate ? formatDisplayDate(customEndDate) : "DD-MM-YYYY"}
                                  </span>
                                  <input
                                    type="date"
                                    value={customEndDate}
                                    min={customStartDate || undefined}
                                    max={todayStr}
                                    onClick={(e) => {
                                      if (typeof e.target.showPicker === 'function') {
                                        e.target.showPicker();
                                      }
                                    }}
                                    onChange={(e) => handleCustomEndDateChange(e.target.value)}
                                  />
                                </div>
                              </div>
                            </div>
                            {Boolean(dateRangeError) && (
                              <div style={{ fontSize: "0.75rem", color: "var(--text-red)", display: "flex", alignItems: "center", gap: "4px" }}>
                                <span>⚠️</span> {dateRangeError}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="dashboard-filter-pills">
                        {TIME_FILTER_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            className={`filter-pill-btn ${timeFilter === opt.id ? "active" : ""}`}
                            onClick={() => setTimeFilter(opt.id)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 7 Required Metrics Grid */}
                    <div className="dashboard-metrics-grid">
                      {currentDashboardData.metrics.map((s) => (
                        <div key={s.id} className="stat-card metric-card" style={{ borderLeft: `3px solid ${s.color}` }}>
                          <div className="stat-header">
                            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              <span
                                style={{
                                  display: "inline-grid",
                                  placeItems: "center",
                                  width: "26px",
                                  height: "26px",
                                  minWidth: "26px",
                                  minHeight: "26px",
                                  borderRadius: "6px",
                                  background: `${s.color}22`,
                                  border: `1px solid ${s.color}44`,
                                  fontSize: "0.85rem",
                                  lineHeight: "1",
                                  boxSizing: "border-box",
                                  padding: 0,
                                  margin: 0,
                                }}
                              >
                                {s.id === "cancel_orders" ? (
                                  <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#f87171"
                                    strokeWidth="3.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    style={{ display: "block" }}
                                  >
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                  </svg>
                                ) : (
                                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                    {s.icon}
                                  </span>
                                )}
                              </span>
                              <span>{s.label}</span>
                            </span>
                          </div>
                          <div className="stat-value" style={{ fontSize: "2rem", margin: "0.5rem 0 0" }}>
                            {formatCurrencyString(s.value)}
                          </div>
                        </div>
                      ))}

                      {trackingPageEnabled &&
                        [
                          { id: "total_visitors", label: "Total Visitors", icon: "👁️", color: "#38bdf8", value: trackingStats.visits },
                          { id: "total_signups", label: "Total Signups", icon: "✨", color: "#10b981", value: trackingStats.signups },
                          { id: "total_logins", label: "Total Logins", icon: "🔐", color: "#a855f7", value: trackingStats.logins },
                        ].map((s) => (
                          <div key={s.id} className="stat-card metric-card" style={{ borderLeft: `3px solid ${s.color}` }}>
                            <div className="stat-header">
                              <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                                <span
                                  style={{
                                    display: "inline-grid",
                                    placeItems: "center",
                                    width: "26px",
                                    height: "26px",
                                    minWidth: "26px",
                                    minHeight: "26px",
                                    borderRadius: "6px",
                                    background: `${s.color}22`,
                                    border: `1px solid ${s.color}44`,
                                    fontSize: "0.85rem",
                                    lineHeight: "1",
                                    boxSizing: "border-box",
                                    padding: 0,
                                    margin: 0,
                                  }}
                                >
                                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                    {s.icon}
                                  </span>
                                </span>
                                <span>{s.label}</span>
                              </span>
                            </div>
                            <div className="stat-value" style={{ fontSize: "2rem", margin: "0.5rem 0 0" }}>
                              {trackingLoading ? "•••" : s.value}
                            </div>
                          </div>
                        ))}
                    </div>
                  </>
                }
              />

              {/* ════════ CATEGORIES LIST ROUTE ════════ */}
              <Route
                path="/categories"
                element={
                  <>
                    {/* Page header */}
                    <div className="page-header">
                      <div className="page-header-left">
                        <h1 className="page-title">Categories</h1>
                        <p className="page-subtitle">Organize and manage catalog departments and sub-categories</p>
                      </div>
                      <div className="page-actions">
                        <button className="btn btn-primary" onClick={() => navigate("/categories/new")}>
                          + Add category
                        </button>
                      </div>
                    </div>

                    {/* 3 Metric Cards: Total Categories, Active Categories, Inactive Categories */}
                    <div className="stats-row">
                      <div className="stat-card" style={{ borderLeft: "3px solid #38bdf8" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#38bdf822",
                                border: "1px solid #38bdf844",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                📑
                              </span>
                            </span>
                            <span>TOTAL CATEGORIES</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ margin: "0.5rem 0 0" }}>{isHydrating ? "..." : totalCategoriesCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>All registered departments</div>
                      </div>

                      <div className="stat-card" style={{ borderLeft: "3px solid #34d399" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#34d39922",
                                border: "1px solid #34d39944",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                🟢
                              </span>
                            </span>
                            <span>ACTIVE CATEGORIES</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ color: "#34d399", margin: "0.5rem 0 0" }}>{isHydrating ? "..." : activeCategoriesCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>Visible on storefront</div>
                      </div>

                      <div className="stat-card" style={{ borderLeft: "3px solid #fbbf24" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#fbbf2422",
                                border: "1px solid #fbbf2444",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                🟡
                              </span>
                            </span>
                            <span>INACTIVE CATEGORIES</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ color: "#fbbf24", margin: "0.5rem 0 0" }}>{isHydrating ? "..." : inactiveCategoriesCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>Inactive or archived</div>
                      </div>
                    </div>

                    {/* Toolbar: Search on left, Status dropdown on right (no filter button) */}
                    <div className="toolbar" style={{ flexWrap: "wrap", gap: "1rem" }}>
                      <div className="toolbar-left" style={{ flex: "1 1 300px" }}>
                        <div className="toolbar-search" style={{ width: "100%", maxWidth: "380px" }}>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>🔍</span>
                          <input
                            type="text"
                            placeholder="Search categories by name, slug or description..."
                            value={catSearch}
                            onChange={(e) => setCatSearch(e.target.value)}
                          />
                          {catSearch && (
                            <button
                              type="button"
                              onClick={() => setCatSearch("")}
                              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "0.85rem" }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right side status filter dropdown: (All / Active / Inactive / Archived) */}
                      <div className="toolbar-right" style={{ background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "6px" }}>
                        <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                          Status:
                        </label>
                        <select
                          value={catStatusFilter}
                          onChange={(e) => setCatStatusFilter(e.target.value)}
                          style={{
                            background: "var(--bg-card)",
                            color: catStatusFilter !== "all" ? "var(--purple-light)" : "var(--text-secondary)",
                            border: "1px solid var(--border)",
                            borderRadius: "var(--radius-md)",
                            padding: "0.45rem 0.85rem",
                            fontSize: "0.84rem",
                            cursor: "pointer",
                            outline: "none",
                            fontWeight: catStatusFilter !== "all" ? 600 : 500,
                          }}
                        >
                          <option value="all" style={{ background: "#161922", color: "#fff" }}>All</option>
                          <option value="active" style={{ background: "#161922", color: "#fff" }}>Active</option>
                          <option value="inactive" style={{ background: "#161922", color: "#fff" }}>Inactive</option>
                        </select>
                      </div>
                    </div>

                    {/* Categories table: all data center-aligned, icon removed from name */}
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th style={{ textAlign: "center" }}>Category Name</th>
                            <th style={{ textAlign: "center" }}>Sub-Categories</th>
                            <th style={{ textAlign: "center" }}>Slug</th>
                            <th style={{ textAlign: "center" }}>Description</th>
                            <th style={{ textAlign: "center" }}>Total Products</th>
                            <th style={{ textAlign: "center" }}>Status</th>
                            <th style={{ textAlign: "center" }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredCategories.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📑</div>
                                <div style={{ fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
                                  No categories found
                                </div>
                                <div style={{ fontSize: "0.82rem" }}>
                                  {catSearch || catStatusFilter !== "all"
                                    ? "Try clearing filters or search query to see all categories."
                                    : "Add your first category to get started."}
                                </div>
                              </td>
                            </tr>
                          ) : (
                            categoriesPagination.paginatedItems.map((c) => (
                              <tr
                                key={c.id}
                                draggable
                                onDragStart={(e) => e.dataTransfer.setData("text/plain", String(c.id))}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  const draggedId = e.dataTransfer.getData("text/plain");
                                  const fromIdx = categoriesList.findIndex(x => String(x.id) === draggedId);
                                  const toIdx = categoriesList.findIndex(x => x.id === c.id);
                                  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
                                  const next = [...categoriesList];
                                  const [moved] = next.splice(fromIdx, 1);
                                  next.splice(toIdx, 0, moved);
                                  setCategoriesList(next);
                                  apiFetch("/categories/reorder", {
                                    method: "PUT",
                                    body: JSON.stringify({ orderedIds: next.map(x => x.id) }),
                                  }).catch(() => { });
                                }}
                                style={{ cursor: "grab" }}
                                title="Drag row to reorder category"
                              >
                                <td style={{ textAlign: "center" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ color: "#a78bfa", fontSize: "1.15rem", padding: "2px 6px", letterSpacing: "0px", cursor: "grab" }}>⋮⋮</span>
                                    <div style={{ fontWeight: 600, color: "#fff", fontSize: "0.92rem" }}>
                                      {c.name}
                                    </div>
                                  </div>
                                </td>
                                <td style={{ textAlign: "center", maxWidth: "240px" }}>
                                  {c.subCategories && c.subCategories.length > 0 ? (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: "4px", justifyContent: "center" }}>
                                      {c.subCategories.map((sub, sIdx) => (
                                        <span
                                          key={sIdx}
                                          style={{
                                            background: "rgba(139, 92, 246, 0.12)",
                                            border: "1px solid rgba(139, 92, 246, 0.25)",
                                            color: "var(--purple-light)",
                                            fontSize: "0.74rem",
                                            padding: "2px 7px",
                                            borderRadius: "10px",
                                            fontWeight: 600,
                                            whiteSpace: "nowrap"
                                          }}
                                        >
                                          {sub}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span style={{ color: "var(--text-muted)", fontSize: "0.8rem", fontStyle: "italic" }}>
                                      None
                                    </span>
                                  )}
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <code style={{ background: "rgba(255, 255, 255, 0.05)", padding: "2px 8px", borderRadius: "4px", fontSize: "0.8rem", color: "var(--purple-light)" }}>
                                    /{c.slug}
                                  </code>
                                </td>
                                <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem", maxWidth: "240px" }}>
                                  {c.description || "—"}
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                                    {productsList.filter(p => p.category === c.name).length} items
                                  </span>
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <span
                                    className={`status-badge status-${c.status || "active"}`}
                                    style={{ margin: "0 auto", cursor: "pointer" }}
                                    onClick={() => handleToggleCategoryStatus(c)}
                                    title="Click to toggle Active / Inactive"
                                  >
                                    <span className="status-dot" />
                                    {c.status === "active" ? "Active" : "Inactive"}
                                  </span>
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                                    <button
                                      type="button"
                                      className="order-view-details-btn"
                                      title="Edit category"
                                      aria-label="Edit category"
                                      onClick={() => navigate(`/categories/${c.id}/edit`)}
                                    >
                                      <span><EditIcon /></span>
                                    </button>
                                    <button
                                      type="button"
                                      className="order-view-details-btn"
                                      title="Delete category"
                                      aria-label="Delete category"
                                      onClick={() => setCategoryToDelete(c)}
                                      style={{
                                        color: "#f87171",
                                        borderColor: "rgba(248, 113, 113, 0.3)",
                                        background: "rgba(248, 113, 113, 0.08)",
                                      }}
                                    >
                                      <span><TrashIcon /></span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={categoriesPagination.page}
                      totalItems={categoriesPagination.totalItems}
                      pageSize={categoriesPagination.pageSize}
                      onPageChange={categoriesPagination.setPage}
                      onPageSizeChange={categoriesPagination.setPageSize}
                    />
                  </>
                }
              />

              {/* ════════ CATEGORY NEW / EDIT SUBPAGE ROUTES ════════ */}
              <Route
                path="/categories/new"
                element={
                  <CategoryFormSubpage
                    categoriesList={categoriesList}
                    onSaveCategory={handleSaveCategory}
                  />
                }
              />
              <Route
                path="/categories/:categoryId/edit"
                element={
                  <CategoryFormSubpage
                    categoriesList={categoriesList}
                    onSaveCategory={handleSaveCategory}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* ════════ ORDERS LIST ROUTE ════════ */}
              <Route
                path="/orders"
                element={
                  <>
                    {/* Page header */}
                    <div className="page-header">
                      <div className="page-header-left">
                        <h1 className="page-title">Orders</h1>
                        <p className="page-subtitle">Track, filter and manage customer orders across all channels</p>
                      </div>
                      <div className="page-actions">
                        <ExportMenu
                          title="Orders Report"
                          filename="orders"
                          rows={filteredOrders}
                          columns={[
                            { label: "Order ID", value: (r) => r.id || "" },
                            { label: "Customer", value: (r) => r.customer || r.customerName || "" },
                            { label: "Date", value: (r) => r.date || "" },
                            { label: "Items", value: (r) => r.items ?? "" },
                            { label: "Amount", value: (r) => r.amount ?? r.total ?? "" },
                            { label: "Payment", value: (r) => r.payment || "" },
                            { label: "Status", value: (r) => r.status || "" },
                          ]}
                        />
                      </div>
                    </div>

                    {/* Time Range Filter Bar for Orders */}
                    <div className="dashboard-filter-card">
                      <div className="dashboard-filter-header">
                        <span className="dashboard-filter-title">
                          <span>📅</span> Filter By Period:
                        </span>
                        {orderTimeFilter === "custom" && (
                          <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                            <div className={`custom-date-inputs ${orderDateRangeError ? "date-input-error" : ""}`}>
                              <div className="date-input-group">
                                <label>From:</label>
                                <div className="custom-date-field">
                                  <span className={`date-display-text ${!orderCustomStartDate ? "placeholder" : ""}`}>
                                    {orderCustomStartDate ? formatDisplayDate(orderCustomStartDate) : "DD-MM-YYYY"}
                                  </span>
                                  <input
                                    type="date"
                                    value={orderCustomStartDate}
                                    max={orderCustomEndDate || todayStr}
                                    onClick={(e) => {
                                      if (typeof e.target.showPicker === 'function') {
                                        e.target.showPicker();
                                      }
                                    }}
                                    onChange={(e) => handleOrderCustomStartDateChange(e.target.value)}
                                  />
                                </div>
                              </div>
                              <div className="date-input-group">
                                <label>To:</label>
                                <div className="custom-date-field">
                                  <span className={`date-display-text ${!orderCustomEndDate ? "placeholder" : ""}`}>
                                    {orderCustomEndDate ? formatDisplayDate(orderCustomEndDate) : "DD-MM-YYYY"}
                                  </span>
                                  <input
                                    type="date"
                                    value={orderCustomEndDate}
                                    min={orderCustomStartDate || undefined}
                                    max={todayStr}
                                    onClick={(e) => {
                                      if (typeof e.target.showPicker === 'function') {
                                        e.target.showPicker();
                                      }
                                    }}
                                    onChange={(e) => handleOrderCustomEndDateChange(e.target.value)}
                                  />
                                </div>
                              </div>
                            </div>
                            {Boolean(orderDateRangeError) && (
                              <div style={{ fontSize: "0.75rem", color: "var(--text-red)", display: "flex", alignItems: "center", gap: "4px" }}>
                                <span>⚠️</span> {orderDateRangeError}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="dashboard-filter-pills">
                        {TIME_FILTER_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            className={`filter-pill-btn ${orderTimeFilter === opt.id ? "active" : ""}`}
                            onClick={() => setOrderTimeFilter(opt.id)}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Stat cards filtered by period */}
                    <div
                      className="stats-row"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                        gap: "1.1rem",
                      }}
                    >
                      {currentOrderStats.map(s => (
                        <div key={s.label} className="stat-card" style={{ borderLeft: s.color ? `3px solid ${s.color}` : "none" }}>
                          <div className="stat-header">
                            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                              <span
                                style={{
                                  display: "inline-grid",
                                  placeItems: "center",
                                  width: "26px",
                                  height: "26px",
                                  minWidth: "26px",
                                  minHeight: "26px",
                                  borderRadius: "6px",
                                  background: s.color ? `${s.color}22` : "rgba(255, 255, 255, 0.08)",
                                  border: s.color ? `1px solid ${s.color}44` : "1px solid rgba(255, 255, 255, 0.12)",
                                  fontSize: "0.82rem",
                                  lineHeight: "1",
                                  boxSizing: "border-box",
                                  padding: 0,
                                  margin: 0,
                                }}
                              >
                                {s.label === "CANCELLED" ? (
                                  <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#f87171"
                                    strokeWidth="3.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    style={{ display: "block" }}
                                  >
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                  </svg>
                                ) : (
                                  <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                    {s.icon}
                                  </span>
                                )}
                              </span>
                              <span>{s.label}</span>
                            </span>
                          </div>
                          <div className="stat-value" style={{ color: s.color || "#fff" }}>{formatCurrencyString(s.value)}</div>
                        </div>
                      ))}
                    </div>

                    {/* Toolbar with Search Bar (Search icon and Clear icon) */}
                    <div className="table-toolbar" style={{ marginTop: "1.25rem", marginBottom: "1rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1.5rem" }}>
                      <div className="toolbar-left" style={{ flex: "1 1 340px", maxWidth: "480px" }}>
                        <div className="toolbar-search" style={{ position: "relative", width: "100%", maxWidth: "100%" }}>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>🔍</span>
                          <input
                            type="text"
                            placeholder="Search orders (ID, customer, phone, product, amount, paid/cod, status, tracking)..."
                            value={orderSearch}
                            onChange={(e) => setOrderSearch(e.target.value)}
                            style={{ paddingRight: orderSearch ? "1.8rem" : "0" }}
                          />
                          {orderSearch && (
                            <button
                              type="button"
                              onClick={() => setOrderSearch("")}
                              title="Clear search"
                              style={{
                                position: "absolute",
                                right: "10px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "rgba(255, 255, 255, 0.1)",
                                border: "none",
                                color: "var(--text-muted)",
                                borderRadius: "50%",
                                width: "20px",
                                height: "20px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                fontSize: "0.75rem",
                                lineHeight: 1,
                                transition: "all 0.15s ease",
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.color = "#fff";
                                e.currentTarget.style.background = "rgba(248, 113, 113, 0.3)";
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.color = "var(--text-muted)";
                                e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", whiteSpace: "nowrap" }}>
                        Showing <strong style={{ color: "var(--text-primary)" }}>{filteredOrders.length}</strong> Orders
                      </div>
                    </div>

                    {/* Orders table */}
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th style={{ textAlign: "center" }}>Order ID</th>
                            <th style={{ textAlign: "center" }}>Customer &amp; Contact</th>
                            <th style={{ textAlign: "center" }}>Items &amp; Details</th>
                            <th style={{ textAlign: "center" }}>Total Amount</th>
                            <th style={{ textAlign: "center" }}>Status</th>
                            <th style={{ textAlign: "center" }}>Rating</th>
                            <th style={{ textAlign: "center" }}>Shipping &amp; Tracking</th>
                            <th style={{ textAlign: "center" }}>Order Date</th>
                            <th style={{ textAlign: "center" }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredOrders.length === 0 ? (
                            <tr>
                              <td colSpan={9} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📦</div>
                                <div style={{ fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.25rem" }}>No orders found</div>
                                <div style={{ fontSize: "0.82rem" }}>
                                  {orderSearch ? `No orders matched "${orderSearch}" in the selected period.` : "Try selecting a broader date range."}
                                </div>
                                {orderSearch && (
                                  <button
                                    className="btn btn-outline"
                                    onClick={() => setOrderSearch("")}
                                    style={{ marginTop: "1rem", padding: "0.4rem 0.9rem", fontSize: "0.82rem" }}
                                  >
                                    ✕ Clear search
                                  </button>
                                )}
                              </td>
                            </tr>
                          ) : (
                            ordersPagination.paginatedItems.map(o => {
                              const conf = ORDER_STATUS_CONFIG[o.status] || { label: o.status, color: "#a78bfa", bg: "rgba(167, 139, 250, 0.12)" };
                              const cleanId = encodeURIComponent(o.id.replace("#", ""));
                              return (
                                <tr key={o.id}>
                                  <td style={{ textAlign: "center" }}>
                                    <span style={{ fontWeight: 600, color: "var(--purple-light)" }}>{o.id}</span>
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    <div>
                                      <div style={{ fontWeight: 600, color: "#fff" }}>{o.customer}</div>
                                      <div style={{ fontSize: "0.75rem", color: "var(--purple-light)", fontWeight: 600 }}>📞 {o.phone || "+91 98765 43210"}</div>
                                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{o.email}</div>
                                    </div>
                                  </td>
                                  <td style={{ textAlign: "center", color: "var(--text-secondary)" }}>
                                    <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "center", maxWidth: "280px", margin: "0 auto" }}>
                                      {String(o.items || "")
                                        .split(/(?<=\(x\d+\)),\s*/)
                                        .filter(Boolean)
                                        .map((entry, idx) => {
                                          const match = entry.match(/^(.*?)\s*(?:\[([^\]]+)\])?\s*\(x(\d+)\)\s*$/);
                                          const itemName = match ? match[1].trim() : entry.trim();
                                          const itemColor = match && match[2] ? match[2].trim() : null;
                                          const itemQty = match ? match[3] : null;
                                          const words = itemName.split(/\s+/);
                                          const wrappedLines = [];
                                          let curLine = "";
                                          for (const w of words) {
                                            if ((curLine + " " + w).trim().length > 44 && curLine) {
                                              wrappedLines.push(curLine);
                                              curLine = w;
                                            } else {
                                              curLine = (curLine + " " + w).trim();
                                            }
                                          }
                                          if (curLine) wrappedLines.push(curLine);
                                          const wrappedTitle = [
                                            wrappedLines.join("\n"),
                                            itemColor ? `Color: ${itemColor}` : null,
                                            itemQty ? `Qty: ${itemQty}` : null,
                                          ]
                                            .filter(Boolean)
                                            .join("\n");
                                          return (
                                            <div key={idx} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "3px", maxWidth: "100%", padding: "2px 0" }}>
                                              <span
                                                title={wrappedTitle}
                                                style={{
                                                  overflow: "hidden",
                                                  textOverflow: "ellipsis",
                                                  whiteSpace: "nowrap",
                                                  maxWidth: "230px",
                                                  fontSize: "0.84rem",
                                                  fontWeight: 500,
                                                  color: "#f5f5f7",
                                                  lineHeight: 1.3,
                                                }}
                                              >
                                                {itemName}
                                              </span>
                                              {(itemColor || itemQty) && (
                                                <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                                  {itemColor && (
                                                    <span
                                                      style={{
                                                        fontSize: "0.68rem",
                                                        fontWeight: 600,
                                                        color: "#64d2ff",
                                                        background: "rgba(10, 132, 255, 0.14)",
                                                        padding: "2px 7px",
                                                        borderRadius: "9999px",
                                                        lineHeight: 1.2,
                                                      }}
                                                    >
                                                      {itemColor}
                                                    </span>
                                                  )}
                                                  {itemQty && (
                                                    <span
                                                      style={{
                                                        fontSize: "0.68rem",
                                                        fontWeight: 600,
                                                        color: "#f5f5f7",
                                                        background: "rgba(255, 255, 255, 0.1)",
                                                        padding: "2px 7px",
                                                        borderRadius: "9999px",
                                                        lineHeight: 1.2,
                                                      }}
                                                    >
                                                      Qty: {itemQty}
                                                    </span>
                                                  )}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                    </div>
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                                      <div>
                                        <span style={{ fontWeight: 700, color: "#fff" }}>{formatCurrencyString(o.amount)}</span>{" "}
                                        <span
                                          style={{
                                            fontWeight: 600,
                                            fontSize: "0.76rem",
                                            color: o.paymentType === "COD" ? "#f59e0b" : "#34d399",
                                            background: o.paymentType === "COD" ? "rgba(245, 158, 11, 0.12)" : "rgba(52, 211, 153, 0.12)",
                                            padding: "1px 6px",
                                            borderRadius: "6px",
                                            border: `1px solid ${o.paymentType === "COD" ? "rgba(245, 158, 11, 0.3)" : "rgba(52, 211, 153, 0.3)"}`,
                                            marginLeft: "2px",
                                            display: "inline-block",
                                          }}
                                        >
                                          ({o.paymentType || "Paid"})
                                        </span>
                                      </div>
                                      <span style={{ fontSize: "0.74rem", color: "#38bdf8", fontWeight: 600 }}>
                                        {o.paymentMethod || (o.paymentType === "COD" ? "Cash on Delivery" : "Online Prepaid")}
                                      </span>
                                    </div>
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    <span style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                      padding: "3px 9px",
                                      borderRadius: "12px",
                                      fontSize: "0.75rem",
                                      fontWeight: 700,
                                      color: conf.color,
                                      background: conf.bg,
                                      border: `1px solid ${conf.color}40`,
                                    }}>
                                      <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: conf.color }} />
                                      {conf.label.toUpperCase()}
                                    </span>
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    {(() => {
                                      const isDeliveryOrReturn = o.status === "delivered" || o.status === "return" || o.status === "refund";
                                      if (isDeliveryOrReturn && o.rating) {
                                        return (
                                          <div
                                            style={{
                                              display: "inline-flex",
                                              alignItems: "center",
                                              gap: "4px",
                                              padding: "3px 9px",
                                              borderRadius: "12px",
                                              background: "rgba(245, 158, 11, 0.12)",
                                              border: "1px solid rgba(245, 158, 11, 0.3)",
                                              color: "#fbbf24",
                                              fontWeight: 700,
                                              fontSize: "0.8rem",
                                            }}
                                            title={o.ratingComment || `${o.rating} out of 5 stars`}
                                          >
                                            <span>★</span>
                                            <span>{o.rating}.0</span>
                                          </div>
                                        );
                                      }
                                      if (isDeliveryOrReturn) {
                                        return (
                                          <span
                                            style={{
                                              display: "inline-flex",
                                              alignItems: "center",
                                              gap: "4px",
                                              padding: "2px 8px",
                                              borderRadius: "10px",
                                              background: "rgba(255, 255, 255, 0.04)",
                                              border: "1px solid rgba(255, 255, 255, 0.08)",
                                              color: "var(--text-muted)",
                                              fontSize: "0.75rem",
                                              fontWeight: 500,
                                              letterSpacing: "0.2px",
                                            }}
                                            title="Delivered / Returned order awaiting customer rating"
                                          >
                                            <span style={{ fontSize: "0.7rem", opacity: 0.6 }}>⭐</span>
                                            <span>Not rated</span>
                                          </span>
                                        );
                                      }
                                      return (
                                        <span
                                          style={{
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "4px",
                                            padding: "2px 8px",
                                            borderRadius: "10px",
                                            background: "rgba(255, 255, 255, 0.02)",
                                            border: "1px dashed rgba(255, 255, 255, 0.08)",
                                            color: "rgba(255, 255, 255, 0.3)",
                                            fontSize: "0.72rem",
                                            fontWeight: 500,
                                          }}
                                          title="Ratings available after delivery or return"
                                        >
                                          <span>—</span>
                                          <span style={{ fontSize: "0.7rem" }}>Pending</span>
                                        </span>
                                      );
                                    })()}
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px" }}>
                                      <div style={{ fontSize: "0.82rem", color: o.shippingMethod ? "var(--text-primary)" : "var(--text-muted)", fontWeight: 500 }}>{o.shippingMethod || "—"}</div>
                                      <div style={{ fontSize: "0.72rem", color: "var(--purple-light)", fontFamily: "monospace" }}>{o.trackingNumber || "—"}</div>
                                      {o.trackingUrl && (
                                        <a
                                          href={/^https?:\/\//i.test(o.trackingUrl) ? o.trackingUrl : `https://${o.trackingUrl}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          style={{
                                            fontSize: "0.72rem",
                                            fontWeight: 600,
                                            color: "#38bdf8",
                                            textDecoration: "underline",
                                            marginTop: "2px",
                                          }}
                                        >
                                          Track Link ↗
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                  <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                                    {(() => {
                                      if (o.displayDate) return o.displayDate;
                                      if (o.orderDateTime) return o.orderDateTime;
                                      if (/^\d{4}-\d{2}-\d{2}$/.test(o.date || "")) {
                                        const [y, m, d] = o.date.split("-");
                                        return `${d}-${m}-${y}`;
                                      }
                                      return o.date || "—";
                                    })()}
                                  </td>
                                  <td style={{ textAlign: "center" }}>
                                    <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                                      <button
                                        type="button"
                                        onClick={() => navigate(`/orders/${cleanId}`)}
                                        className="order-view-details-btn"
                                        title="View order details"
                                        aria-label="View order details"
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          lineHeight: 1,
                                        }}
                                      >
                                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}><EyeIcon /></span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setOrderToDelete(o)}
                                        className="order-view-details-btn"
                                        title="Delete order"
                                        aria-label="Delete order"
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          justifyContent: "center",
                                          lineHeight: 1,
                                          color: "#f87171",
                                          borderColor: "rgba(248, 113, 113, 0.3)",
                                          background: "rgba(248, 113, 113, 0.08)",
                                        }}
                                      >
                                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}><TrashIcon /></span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={ordersPagination.page}
                      totalItems={ordersPagination.totalItems}
                      pageSize={ordersPagination.pageSize}
                      onPageChange={ordersPagination.setPage}
                      onPageSizeChange={ordersPagination.setPageSize}
                    />
                  </>
                }
              />

              {/* ════════ ORDER DETAILS SUBPAGE ROUTE (/orders/:orderId) ════════ */}
              <Route
                path="/orders/:orderId"
                element={
                  <OrderDetailsSubpage
                    ordersList={ordersList}
                    updateOrderField={updateOrderField}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* ════════ PRODUCTS ROUTE ════════ */}
              <Route
                path="/products"
                element={
                  <>
                    {/* Page header */}
                    <div className="page-header">
                      <div className="page-header-left">
                        <h1 className="page-title">Products</h1>
                        <p className="page-subtitle">Manage inventory, pricing and availability across your store</p>
                      </div>
                      <div className="page-actions">
                        <ExportMenu
                          title="Products Catalog"
                          filename="products"
                          rows={filteredProducts}
                          columns={[
                            { label: "ID", value: (r) => r.id || "" },
                            { label: "Name", value: (r) => r.name || r.title || "" },
                            { label: "SKU", value: (r) => r.sku || "" },
                            { label: "Category", value: (r) => r.category || "" },
                            { label: "Price", value: (r) => r.price ?? "" },
                            { label: "Stock", value: (r) => r.stock ?? "" },
                            { label: "Status", value: (r) => r.status || "" },
                          ]}
                        />
                        <button
                          className="btn btn-primary"
                          onClick={() => navigate("/products/new")}
                        >
                          + Add product
                        </button>
                      </div>
                    </div>

                    {/* 1) 4 Metric cards: Total Products, Active Products, Inactive Products, Out of Stock Products */}
                    <div className="stats-row">
                      <div className="stat-card" style={{ borderLeft: "3px solid #38bdf8" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#38bdf822",
                                border: "1px solid #38bdf844",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                📦
                              </span>
                            </span>
                            <span>TOTAL PRODUCTS</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ margin: "0.5rem 0 0" }}>{isHydrating ? "..." : totalProductsCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>All catalog items</div>
                      </div>

                      <div className="stat-card" style={{ borderLeft: "3px solid #34d399" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#34d39922",
                                border: "1px solid #34d39944",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                🟢
                              </span>
                            </span>
                            <span>ACTIVE PRODUCTS</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ color: "#34d399", margin: "0.5rem 0 0" }}>{isHydrating ? "..." : activeProductsCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>Live &amp; purchasable</div>
                      </div>

                      <div className="stat-card" style={{ borderLeft: "3px solid #fbbf24" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#fbbf2422",
                                border: "1px solid #fbbf2444",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                🟡
                              </span>
                            </span>
                            <span>INACTIVE PRODUCTS</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ color: "#fbbf24", margin: "0.5rem 0 0" }}>{isHydrating ? "..." : inactiveProductsCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>Inactive, draft &amp; archived</div>
                      </div>

                      <div className="stat-card" style={{ borderLeft: "3px solid #f87171" }}>
                        <div className="stat-header">
                          <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#f87171" }}>
                            <span
                              style={{
                                display: "inline-grid",
                                placeItems: "center",
                                width: "26px",
                                height: "26px",
                                minWidth: "26px",
                                minHeight: "26px",
                                borderRadius: "6px",
                                background: "#f8717122",
                                border: "1px solid #f8717144",
                                fontSize: "0.85rem",
                                lineHeight: "1",
                                boxSizing: "border-box",
                                padding: 0,
                                margin: 0,
                              }}
                            >
                              <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                                🔴
                              </span>
                            </span>
                            <span>OUT OF STOCK PRODUCTS</span>
                          </span>
                        </div>
                        <div className="stat-value" style={{ color: "#f87171", margin: "0.5rem 0 0" }}>{outOfStockCount}</div>
                        <div className="stat-period" style={{ marginTop: "0.25rem" }}>Inventory exhausted</div>
                      </div>
                    </div>

                    {/* Toolbar: Search input on left, Filter Dropdowns on right */}
                    <div className="toolbar" style={{ flexWrap: "wrap", gap: "1rem" }}>
                      <div className="toolbar-left" style={{ flex: "1 1 300px" }}>
                        <div className="toolbar-search" style={{ width: "100%", maxWidth: "380px" }}>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>🔍</span>
                          <input
                            type="text"
                            placeholder="Search by product name, SKU or category..."
                            value={productSearch}
                            onChange={(e) => setProductSearch(e.target.value)}
                          />
                          {productSearch && (
                            <button
                              type="button"
                              onClick={() => setProductSearch("")}
                              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "0.85rem" }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Right side dropdowns */}
                      <div className="toolbar-right" style={{ background: "transparent", border: "none", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                        {/* 4) Quantity Filter Dropdown: default nothing selected with top 'nothing selection' option */}
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            Quantity:
                          </label>
                          <select
                            value={productStockFilter}
                            onChange={(e) => setProductStockFilter(e.target.value)}
                            style={{
                              background: "var(--bg-card)",
                              color: productStockFilter ? "var(--purple-light)" : "var(--text-secondary)",
                              border: "1px solid var(--border)",
                              borderRadius: "var(--radius-md)",
                              padding: "0.45rem 0.85rem",
                              fontSize: "0.84rem",
                              cursor: "pointer",
                              outline: "none",
                              fontWeight: productStockFilter ? 600 : 500,
                            }}
                          >
                            <option value="" style={{ background: "#161922", color: "#fff" }}>
                              All Quantities (No Filter)
                            </option>
                            <option value="10" style={{ background: "#161922", color: "#fff" }}>
                              Less than 10 quantity
                            </option>
                            <option value="30" style={{ background: "#161922", color: "#fff" }}>
                              Less than 30 quantity
                            </option>
                            <option value="50" style={{ background: "#161922", color: "#fff" }}>
                              Less than 50 quantity
                            </option>
                            <option value="100" style={{ background: "#161922", color: "#fff" }}>
                              Less than 100 quantity
                            </option>
                          </select>
                        </div>

                        {/* 3) Status Filter Dropdown: default 'All', options (All / Active / Draft / Archived) */}
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                            Status:
                          </label>
                          <select
                            value={productStatusFilter}
                            onChange={(e) => setProductStatusFilter(e.target.value)}
                            style={{
                              background: "var(--bg-card)",
                              color: productStatusFilter !== "all" ? "var(--purple-light)" : "var(--text-secondary)",
                              border: "1px solid var(--border)",
                              borderRadius: "var(--radius-md)",
                              padding: "0.45rem 0.85rem",
                              fontSize: "0.84rem",
                              cursor: "pointer",
                              outline: "none",
                              fontWeight: productStatusFilter !== "all" ? 600 : 500,
                            }}
                          >
                            <option value="all" style={{ background: "#161922", color: "#fff" }}>All</option>
                            <option value="active" style={{ background: "#161922", color: "#fff" }}>Active</option>
                            <option value="inactive" style={{ background: "#161922", color: "#fff" }}>Inactive</option>
                            <option value="outstock" style={{ background: "#161922", color: "#fff" }}>Out of Stock</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Products table: Product Name left-aligned, others centered, single export removed */}
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th style={{ textAlign: "left", paddingLeft: "1.25rem" }}>Product Name</th>
                            <th style={{ textAlign: "center" }}>ID / SKU</th>
                            <th style={{ textAlign: "center" }}>Price &amp; Details</th>
                            <th style={{ textAlign: "center" }}>Rating</th>
                            <th style={{ textAlign: "center" }}>Stock</th>
                            <th style={{ textAlign: "center" }}>Status</th>
                            <th style={{ textAlign: "center" }}>Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredProducts.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ textAlign: "center", padding: "3rem 1.5rem", color: "var(--text-muted)" }}>
                                <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>🔍</div>
                                <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#fff", marginBottom: "0.25rem" }}>
                                  No products found
                                </div>
                                <div style={{ fontSize: "0.82rem" }}>
                                  {productSearch || productStockFilter || productStatusFilter !== "all"
                                    ? "Try clearing filters or search query to see all products."
                                    : "Add your first product to get started."}
                                </div>
                              </td>
                            </tr>
                          ) : (
                            productsPagination.paginatedItems.map(p => (
                              <tr key={p.id}>
                                <td style={{ textAlign: "left", paddingLeft: "1.25rem" }}>
                                  <div className="product-cell" style={{ justifyContent: "flex-start" }}>
                                    <div
                                      className="product-img"
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: "1.2rem",
                                        flexShrink: 0,
                                        overflow: "hidden",
                                        borderRadius: "6px",
                                      }}
                                    >
                                      {typeof p.img === "string" && (p.img.startsWith("data:") || p.img.startsWith("http")) ? (
                                        <img
                                          src={p.img}
                                          alt={p.name}
                                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                        />
                                      ) : (
                                        p.img || "🛍️"
                                      )}
                                    </div>
                                    <div style={{ textAlign: "left", minWidth: 0 }}>
                                      <div
                                        className="product-name"
                                        title={wrapTooltip(p.name)}
                                        style={{
                                          maxWidth: "360px",
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        }}
                                      >
                                        {p.name}
                                      </div>
                                      <div className="product-category">{p.category}{p.subCategory ? ` • ${p.subCategory}` : ""}</div>
                                    </div>
                                  </div>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <div className="id-main">{p.sku}</div>
                                  <div className="id-date">{p.date}</div>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <div className="price-main">{formatCurrencyString(p.price)}</div>
                                  <div className="price-sub">{p.sellPrice ? formatCurrencyString(p.sellPrice) : "—"}</div>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <div
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                      padding: "3px 9px",
                                      borderRadius: "12px",
                                      background: "rgba(245, 158, 11, 0.12)",
                                      border: "1px solid rgba(245, 158, 11, 0.3)",
                                      color: "#fbbf24",
                                      fontWeight: 700,
                                      fontSize: "0.82rem",
                                    }}
                                    title={`${Number(p.rating || 0).toFixed(1)} out of 5 (${p.reviewsCount || 0} reviews)`}
                                  >
                                    <span>★</span>
                                    <span>{Number(p.rating || 0).toFixed(1)}</span>
                                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", fontWeight: 500 }}>
                                      ({p.reviewsCount || 0})
                                    </span>
                                  </div>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <span
                                    style={{
                                      fontWeight: 700,
                                      fontSize: "0.92rem",
                                      color: Number(p.stock) === 0 ? "#f87171" : Number(p.stock) < 10 ? "#fbbf24" : "#fff",
                                    }}
                                  >
                                    {p.stock}
                                  </span>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <span
                                    className={`status-badge status-${p.status}`}
                                    style={{ margin: "0 auto", cursor: "pointer" }}
                                    onClick={() => handleToggleProductStatus(p)}
                                    title="Click to toggle Active / Inactive"
                                  >
                                    <span className="status-dot" />
                                    {statusLabel(p.status)}
                                  </span>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                                    <button
                                      type="button"
                                      className="order-view-details-btn"
                                      title="View product details"
                                      aria-label="View product details"
                                      onClick={() => navigate(`/products/${p.id}`)}
                                    >
                                      <span><EyeIcon /></span>
                                    </button>
                                    <button
                                      type="button"
                                      className="order-view-details-btn"
                                      title="Delete product"
                                      aria-label="Delete product"
                                      onClick={() => setProductToDelete(p)}
                                      style={{
                                        color: "#f87171",
                                        borderColor: "rgba(248, 113, 113, 0.3)",
                                        background: "rgba(248, 113, 113, 0.08)",
                                      }}
                                    >
                                      <span><TrashIcon /></span>
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={productsPagination.page}
                      totalItems={productsPagination.totalItems}
                      pageSize={productsPagination.pageSize}
                      onPageChange={productsPagination.setPage}
                      onPageSizeChange={productsPagination.setPageSize}
                    />
                  </>
                }
              />

              {/* ════════ DEDICATED PROFILE & SETTINGS ROUTE ════════ */}
              <Route
                path="/settings"
                element={
                  <div style={{ maxWidth: "780px", margin: "0 auto", padding: "1rem 0 3rem" }}>
                    {/* Page header */}
                    <div className="page-header" style={{ marginBottom: "1.5rem" }}>
                      <div className="page-header-left">
                        <h1 className="page-title">Admin Account Settings</h1>
                        <p className="page-subtitle">Manage your personal profile details and security credentials</p>
                      </div>
                    </div>

                    {/* Navigation Tabs (Profile vs Change Password) */}
                    <div
                      style={{
                        display: "flex",
                        gap: "0.75rem",
                        borderBottom: "1px solid var(--border)",
                        marginBottom: "1.75rem",
                        paddingBottom: "0.25rem",
                      }}
                    >
                      <button
                        onClick={() => {
                          setActiveProfileTab("profile");
                          setOldPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                          setPasswordError("");
                          setPasswordSuccess(false);
                        }}
                        style={{
                          background: activeProfileTab === "profile" ? "rgba(139, 92, 246, 0.18)" : "transparent",
                          border: activeProfileTab === "profile" ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid transparent",
                          borderBottom: activeProfileTab === "profile" ? "2px solid var(--purple)" : "2px solid transparent",
                          color: activeProfileTab === "profile" ? "#fff" : "var(--text-muted)",
                          padding: "0.6rem 1.25rem",
                          borderRadius: "10px 10px 0 0",
                          fontSize: "0.9rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <span>👤</span>
                        <span>Profile</span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveProfileTab("password");
                          setIsEditingProfile(false);
                          setOldPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                          setPasswordError("");
                          setPasswordSuccess(false);
                        }}
                        style={{
                          background: activeProfileTab === "password" ? "rgba(139, 92, 246, 0.18)" : "transparent",
                          border: activeProfileTab === "password" ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid transparent",
                          borderBottom: activeProfileTab === "password" ? "2px solid var(--purple)" : "2px solid transparent",
                          color: activeProfileTab === "password" ? "#fff" : "var(--text-muted)",
                          padding: "0.6rem 1.25rem",
                          borderRadius: "10px 10px 0 0",
                          fontSize: "0.9rem",
                          fontWeight: 600,
                          cursor: "pointer",
                          display: "flex",
                          alignItems: "center",
                          gap: "0.5rem",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <span>🔑</span>
                        <span>Change Password</span>
                      </button>
                    </div>

                    {/* ════════ TAB 1: PROFILE ════════ */}
                    {activeProfileTab === "profile" && (
                      <>
                        {/* Success notification banner */}
                        {profileSaveSuccess && (
                          <div
                            style={{
                              background: "rgba(16, 185, 129, 0.12)",
                              border: "1px solid rgba(16, 185, 129, 0.3)",
                              color: "#34d399",
                              borderRadius: "12px",
                              padding: "0.85rem 1.25rem",
                              marginBottom: "1.5rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.6rem",
                              fontSize: "0.9rem",
                              animation: "fadeInDown 0.2s ease-out",
                            }}
                          >
                            <span style={{ fontSize: "1.1rem" }}>✅</span>
                            <span>Profile updated successfully! Name and profile picture have been updated.</span>
                          </div>
                        )}

                        {!isEditingProfile ? (
                          /* ─── Profile View Card (Only Picture, Name, Email) ─── */
                          <div
                            style={{
                              background: "rgba(22, 27, 46, 0.8)",
                              border: "1px solid var(--border)",
                              borderRadius: "18px",
                              padding: "2rem",
                              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
                            }}
                          >
                            <div
                              className="admin-profile-view-header"
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: "1.75rem",
                                borderBottom: "1px solid var(--border)",
                                paddingBottom: "1.25rem",
                                flexWrap: "wrap",
                                gap: "1rem"
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap", minWidth: 0, flex: "1 1 200px" }}>
                                {/* Avatar */}
                                <div
                                  style={{
                                    position: "relative",
                                    width: "80px",
                                    height: "80px",
                                    borderRadius: "50%",
                                    border: "3px solid var(--purple)",
                                    overflow: "hidden",
                                    boxShadow: "0 0 20px rgba(139, 92, 246, 0.35)",
                                    background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
                                    flexShrink: 0,
                                  }}
                                >
                                  <img
                                    src={profileUser.avatar}
                                    alt={profileUser.name}
                                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                    onError={(e) => {
                                      e.currentTarget.style.display = "none";
                                    }}
                                  />
                                </div>

                                {/* Name & Email Details */}
                                <div style={{ minWidth: 0 }}>
                                  <h2 style={{ fontSize: "1.35rem", fontWeight: 700, color: "#fff", margin: "0 0 0.35rem", wordBreak: "break-word" }}>
                                    {profileUser.name}
                                  </h2>
                                  <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.88rem", display: "flex", alignItems: "center", gap: "0.4rem", wordBreak: "break-all" }}>
                                    <span>✉️</span>
                                    <span>{profileUser.email}</span>
                                  </p>
                                </div>
                              </div>

                              <button
                                className="btn btn-primary"
                                onClick={() => {
                                  setProfileEditName(profileUser.name);
                                  setProfileEditAvatar(profileUser.avatar);
                                  setIsEditingProfile(true);
                                  setProfileSaveSuccess(false);
                                }}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  gap: "0.5rem",
                                  whiteSpace: "nowrap",
                                  boxShadow: "0 4px 15px rgba(139, 92, 246, 0.35)",
                                  flexShrink: 0
                                }}
                              >
                                <span>✏️</span>
                                <span>Edit Profile</span>
                              </button>
                            </div>

                            {/* Detail Rows (Only Name & Email) */}
                            <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                              <div
                                style={{
                                  background: "rgba(0, 0, 0, 0.25)",
                                  borderRadius: "12px",
                                  padding: "1rem 1.25rem",
                                  border: "1px solid rgba(255, 255, 255, 0.05)",
                                }}
                              >
                                <span style={{ fontSize: "0.74rem", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)", display: "block" }}>
                                  Full Name
                                </span>
                                <span style={{ fontSize: "1.05rem", fontWeight: 600, color: "#fff", marginTop: "0.2rem", display: "block" }}>
                                  {profileUser.name}
                                </span>
                              </div>

                              <div
                                style={{
                                  background: "rgba(0, 0, 0, 0.25)",
                                  borderRadius: "12px",
                                  padding: "1rem 1.25rem",
                                  border: "1px solid rgba(255, 255, 255, 0.05)",
                                }}
                              >
                                <span style={{ fontSize: "0.74rem", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--text-muted)", display: "block" }}>
                                  Email Address
                                </span>
                                <span style={{ fontSize: "1.05rem", fontWeight: 600, color: "#94a3b8", marginTop: "0.2rem", display: "block" }}>
                                  {profileUser.email}
                                </span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          /* ─── Profile Edit Form (Only Name & Profile Picture) ─── */
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              if (!profileEditName.trim()) return;
                              try {
                                await apiFetch("/auth/admin/profile", {
                                  method: "PUT",
                                  body: JSON.stringify({
                                    email: profileUser.email,
                                    name: profileEditName.trim(),
                                    avatar: profileEditAvatar,
                                  }),
                                });
                              } catch { }
                              setProfileUser(prev => {
                                const updated = {
                                  ...prev,
                                  name: profileEditName.trim(),
                                  avatar: profileEditAvatar,
                                };
                                try {
                                  localStorage.setItem("sb_admin_profile", JSON.stringify(updated));
                                } catch { }
                                return updated;
                              });
                              setIsEditingProfile(false);
                              setProfileSaveSuccess(true);
                              setTimeout(() => setProfileSaveSuccess(false), 4000);
                            }}
                            style={{
                              background: "rgba(22, 27, 46, 0.8)",
                              border: "1px solid var(--border)",
                              borderRadius: "18px",
                              padding: "2rem",
                              boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
                            }}
                          >
                            <div style={{ marginBottom: "1.75rem", borderBottom: "1px solid var(--border)", paddingBottom: "1rem" }}>
                              <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#fff", margin: 0 }}>
                                Edit Profile
                              </h2>
                              <p style={{ margin: "0.25rem 0 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                                Name and Profile Picture are editable. Email address is permanent.
                              </p>
                            </div>

                            {/* Profile Picture Section */}
                            <div style={{ marginBottom: "2rem" }}>
                              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#fff", marginBottom: "0.75rem" }}>
                                Profile Picture
                              </label>
                              <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", flexWrap: "wrap" }}>
                                <div
                                  style={{
                                    position: "relative",
                                    width: "90px",
                                    height: "90px",
                                    borderRadius: "50%",
                                    border: "3px solid var(--purple)",
                                    overflow: "hidden",
                                    boxShadow: "0 0 18px rgba(139, 92, 246, 0.4)",
                                    background: "linear-gradient(135deg, #8b5cf6, #06b6d4)",
                                    flexShrink: 0,
                                  }}
                                >
                                  <img
                                    src={profileEditAvatar}
                                    alt="Preview"
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  />
                                </div>

                                <div style={{ flex: 1, minWidth: "240px" }}>
                                  <input
                                    type="file"
                                    ref={profileFileInputRef}
                                    accept="image/*"
                                    style={{ display: "none" }}
                                    onChange={(e) => {
                                      const file = e.target.files && e.target.files[0];
                                      if (file) {
                                        const reader = new FileReader();
                                        reader.onload = (event) => {
                                          if (event.target && event.target.result) {
                                            setProfileEditAvatar(event.target.result);
                                          }
                                        };
                                        reader.readAsDataURL(file);
                                      }
                                    }}
                                  />

                                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      onClick={() => profileFileInputRef.current && profileFileInputRef.current.click()}
                                      style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "0.4rem",
                                        fontSize: "0.82rem",
                                        padding: "0.5rem 0.9rem",
                                      }}
                                    >
                                      <span>📁</span>
                                      <span>Upload New Photo</span>
                                    </button>

                                    <button
                                      type="button"
                                      className="btn btn-outline"
                                      onClick={() => {
                                        const presets = [
                                          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
                                          "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&auto=format&fit=crop&q=80",
                                          "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80",
                                          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
                                        ];
                                        const nextIdx = (presets.indexOf(profileEditAvatar) + 1) % presets.length;
                                        setProfileEditAvatar(presets[nextIdx >= 0 ? nextIdx : 0]);
                                      }}
                                      style={{
                                        fontSize: "0.82rem",
                                        padding: "0.5rem 0.9rem",
                                      }}
                                    >
                                      <span>🎲 Choose Preset</span>
                                    </button>
                                  </div>

                                  <p style={{ margin: 0, fontSize: "0.76rem", color: "var(--text-muted)" }}>
                                    Supported formats: JPG, PNG, WEBP, GIF.
                                  </p>
                                </div>
                              </div>
                            </div>

                            {/* Full Name Input (Editable) */}
                            <div style={{ marginBottom: "1.5rem" }}>
                              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#fff", marginBottom: "0.5rem" }}>
                                Full Name <span style={{ color: "#ef4444" }}>*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={profileEditName}
                                onChange={(e) => setProfileEditName(e.target.value)}
                                placeholder="Enter your full name"
                                style={{
                                  width: "100%",
                                  background: "rgba(0, 0, 0, 0.25)",
                                  border: "1px solid var(--purple)",
                                  borderRadius: "10px",
                                  padding: "0.75rem 1rem",
                                  color: "#fff",
                                  fontSize: "0.95rem",
                                  outline: "none",
                                  boxShadow: "0 0 10px rgba(139, 92, 246, 0.2)",
                                }}
                              />
                            </div>

                            {/* Email Address */}
                            <div style={{ marginBottom: "2rem" }}>
                              <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: "0.5rem" }}>
                                Email Address
                              </label>
                              <input
                                type="email"
                                readOnly
                                disabled
                                value={profileUser.email}
                                style={{
                                  width: "100%",
                                  background: "rgba(0, 0, 0, 0.45)",
                                  border: "1px solid rgba(255, 255, 255, 0.08)",
                                  borderRadius: "10px",
                                  padding: "0.75rem 1rem",
                                  color: "#64748b",
                                  fontSize: "0.95rem",
                                  cursor: "not-allowed",
                                }}
                              />
                            </div>

                            {/* Action Buttons */}
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.85rem", borderTop: "1px solid var(--border)", paddingTop: "1.25rem" }}>
                              <button
                                type="button"
                                className="btn btn-outline"
                                onClick={() => {
                                  setIsEditingProfile(false);
                                  setProfileEditName(profileUser.name);
                                  setProfileEditAvatar(profileUser.avatar);
                                }}
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                className="btn btn-primary"
                                style={{
                                  boxShadow: "0 4px 15px rgba(139, 92, 246, 0.35)",
                                }}
                              >
                                Save Changes
                              </button>
                            </div>
                          </form>
                        )}
                      </>
                    )}

                    {/* ════════ TAB 2: CHANGE PASSWORD ════════ */}
                    {activeProfileTab === "password" && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setPasswordError("");
                          setPasswordSuccess(false);

                          // 1. Validation: Current password check
                          if (!oldPassword.trim()) {
                            setPasswordError("Please enter your current password.");
                            return;
                          }

                          // 2. Validation: Minimum 6 characters for new password
                          if (newPassword.length < 6) {
                            setPasswordError("New password must be at least 6 characters long.");
                            return;
                          }

                          // 3. Validation: Confirm password must be entered
                          if (!confirmPassword.trim()) {
                            setPasswordError("Please enter the confirm password.");
                            return;
                          }

                          // 4. Validation: Match new password & confirm password
                          if (newPassword !== confirmPassword) {
                            setPasswordError("New password and confirm password do not match.");
                            return;
                          }

                          try {
                            await apiFetch("/auth/admin/profile", {
                              method: "PUT",
                              body: JSON.stringify({
                                email: profileUser.email,
                                currentPassword: oldPassword,
                                newPassword,
                              }),
                            });
                          } catch (err) {
                            setPasswordError(err.message || "Failed to update password.");
                            return;
                          }

                          // Success: Reset password form
                          setPasswordSuccess(true);
                          setOldPassword("");
                          setNewPassword("");
                          setConfirmPassword("");
                          setTimeout(() => setPasswordSuccess(false), 5000);
                        }}
                        style={{
                          background: "rgba(22, 27, 46, 0.8)",
                          border: "1px solid var(--border)",
                          borderRadius: "18px",
                          padding: "2rem",
                          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.35)",
                        }}
                      >
                        <div style={{ marginBottom: "1.75rem", borderBottom: "1px solid var(--border)", paddingBottom: "1rem" }}>
                          <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#fff", margin: 0 }}>
                            Change Password
                          </h2>
                          <p style={{ margin: "0.25rem 0 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                            Ensure your account stays secure by using a strong password of at least 6 characters.
                          </p>
                        </div>

                        {/* Error Alert */}
                        {passwordError && (
                          <div
                            style={{
                              background: "rgba(239, 68, 68, 0.12)",
                              border: "1px solid rgba(239, 68, 68, 0.3)",
                              color: "#f87171",
                              borderRadius: "12px",
                              padding: "0.85rem 1.25rem",
                              marginBottom: "1.5rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.6rem",
                              fontSize: "0.88rem",
                              animation: "fadeInDown 0.2s ease-out",
                            }}
                          >
                            <span style={{ fontSize: "1.1rem" }}>⚠️</span>
                            <span>{passwordError}</span>
                          </div>
                        )}

                        {/* Success Alert */}
                        {passwordSuccess && (
                          <div
                            style={{
                              background: "rgba(16, 185, 129, 0.12)",
                              border: "1px solid rgba(16, 185, 129, 0.3)",
                              color: "#34d399",
                              borderRadius: "12px",
                              padding: "0.85rem 1.25rem",
                              marginBottom: "1.5rem",
                              display: "flex",
                              alignItems: "center",
                              gap: "0.6rem",
                              fontSize: "0.9rem",
                              animation: "fadeInDown 0.2s ease-out",
                            }}
                          >
                            <span style={{ fontSize: "1.1rem" }}>✅</span>
                            <span>Password changed successfully! Your account credentials have been updated.</span>
                          </div>
                        )}

                        {/* 1. Current Password */}
                        <div style={{ marginBottom: "1.5rem" }}>
                          <label style={{ display: "block", fontSize: "0.85rem", fontWeight: 600, color: "#fff", marginBottom: "0.5rem" }}>
                            Current Password <span style={{ color: "#ef4444" }}>*</span>
                          </label>
                          <div style={{ position: "relative" }}>
                            <input
                              type={showOldPassword ? "text" : "password"}
                              value={oldPassword}
                              onChange={(e) => {
                                setOldPassword(e.target.value);
                                if (passwordError) setPasswordError("");
                              }}
                              placeholder="Enter current password"
                              style={{
                                width: "100%",
                                background: "rgba(0, 0, 0, 0.25)",
                                border: "1px solid var(--border)",
                                borderRadius: "10px",
                                padding: "0.75rem 2.75rem 0.75rem 1rem",
                                color: "#fff",
                                fontSize: "0.95rem",
                                outline: "none",
                                transition: "border-color 0.2s ease",
                              }}
                              onFocus={e => (e.target.style.borderColor = "var(--purple)")}
                              onBlur={e => (e.target.style.borderColor = "var(--border)")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowOldPassword(prev => !prev)}
                              title={showOldPassword ? "Hide password" : "Show password"}
                              aria-label={showOldPassword ? "Hide password" : "Show password"}
                              style={{
                                position: "absolute",
                                right: "12px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "none",
                                border: "none",
                                color: "var(--text-muted)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "4px",
                                transition: "color 0.15s ease",
                              }}
                              onMouseEnter={e => (e.currentTarget.style.color = "var(--purple-light)")}
                              onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
                            >
                              {showOldPassword ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* 2. New Password */}
                        <div style={{ marginBottom: "1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                            <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff" }}>
                              New Password <span style={{ color: "#ef4444" }}>*</span>
                            </label>
                            <span style={{ fontSize: "0.74rem", color: newPassword.length >= 6 ? "#34d399" : "var(--text-muted)" }}>
                              {newPassword.length >= 6 ? "✓ Minimum 6 characters met" : "Minimum 6 characters"}
                            </span>
                          </div>
                          <div style={{ position: "relative" }}>
                            <input
                              type={showNewPassword ? "text" : "password"}
                              value={newPassword}
                              onChange={(e) => {
                                setNewPassword(e.target.value);
                                if (passwordError) setPasswordError("");
                              }}
                              placeholder="Enter new password (min. 6 characters)"
                              style={{
                                width: "100%",
                                background: "rgba(0, 0, 0, 0.25)",
                                border: "1px solid var(--border)",
                                borderRadius: "10px",
                                padding: "0.75rem 2.75rem 0.75rem 1rem",
                                color: "#fff",
                                fontSize: "0.95rem",
                                outline: "none",
                                transition: "border-color 0.2s ease",
                              }}
                              onFocus={e => (e.target.style.borderColor = "var(--purple)")}
                              onBlur={e => (e.target.style.borderColor = "var(--border)")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowNewPassword(prev => !prev)}
                              title={showNewPassword ? "Hide password" : "Show password"}
                              aria-label={showNewPassword ? "Hide password" : "Show password"}
                              style={{
                                position: "absolute",
                                right: "12px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "none",
                                border: "none",
                                color: "var(--text-muted)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "4px",
                                transition: "color 0.15s ease",
                              }}
                              onMouseEnter={e => (e.currentTarget.style.color = "var(--purple-light)")}
                              onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
                            >
                              {showNewPassword ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* 3. Confirm Password */}
                        <div style={{ marginBottom: "2rem" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                            <label style={{ fontSize: "0.85rem", fontWeight: 600, color: "#fff" }}>
                              Confirm New Password <span style={{ color: "#ef4444" }}>*</span>
                            </label>
                            {confirmPassword && (
                              <span style={{ fontSize: "0.74rem", color: newPassword === confirmPassword ? "#34d399" : "#ef4444" }}>
                                {newPassword === confirmPassword ? "✓ Passwords match" : "✕ Passwords do not match"}
                              </span>
                            )}
                          </div>
                          <div style={{ position: "relative" }}>
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              value={confirmPassword}
                              onChange={(e) => {
                                setConfirmPassword(e.target.value);
                                if (passwordError) setPasswordError("");
                              }}
                              placeholder="Confirm your new password"
                              style={{
                                width: "100%",
                                background: "rgba(0, 0, 0, 0.25)",
                                border: "1px solid var(--border)",
                                borderRadius: "10px",
                                padding: "0.75rem 2.75rem 0.75rem 1rem",
                                color: "#fff",
                                fontSize: "0.95rem",
                                outline: "none",
                                transition: "border-color 0.2s ease",
                              }}
                              onFocus={e => (e.target.style.borderColor = "var(--purple)")}
                              onBlur={e => (e.target.style.borderColor = "var(--border)")}
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword(prev => !prev)}
                              title={showConfirmPassword ? "Hide password" : "Show password"}
                              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                              style={{
                                position: "absolute",
                                right: "12px",
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "none",
                                border: "none",
                                color: "var(--text-muted)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                padding: "4px",
                                transition: "color 0.15s ease",
                              }}
                              onMouseEnter={e => (e.currentTarget.style.color = "var(--purple-light)")}
                              onMouseLeave={e => (e.currentTarget.style.color = "var(--text-muted)")}
                            >
                              {showConfirmPassword ? (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              ) : (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                  <line x1="1" y1="1" x2="23" y2="23" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Submit Button */}
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "0.85rem", borderTop: "1px solid var(--border)", paddingTop: "1.25rem" }}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            onClick={() => {
                              setOldPassword("");
                              setNewPassword("");
                              setConfirmPassword("");
                              setPasswordError("");
                            }}
                          >
                            Clear
                          </button>
                          <button
                            type="submit"
                            className="btn btn-primary"
                            style={{
                              boxShadow: "0 4px 15px rgba(139, 92, 246, 0.35)",
                            }}
                          >
                            Update Password
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                }
              />

              {/* ════════ CUSTOMERS ROUTE ════════ */}
              <Route
                path="/customers"
                element={
                  <CustomersPage
                    customers={customersList}
                    setCustomers={setCustomersList}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* ════════ CUSTOMER DETAILS SUBPAGE ROUTE (/customers/:customerId) ════════ */}
              <Route
                path="/customers/:customerId"
                element={
                  <CustomerDetailsSubpage
                    customersList={customersList}
                    ordersList={ordersList}
                    isLoading={isHydrating}
                    onDeleteOrder={handleDeleteOrderById}
                    onArchiveCustomer={(updatedCust) => {
                      apiFetch(`/customers/${encodeURIComponent(updatedCust.id)}`, {
                        method: "PUT",
                        body: JSON.stringify({ status: updatedCust.status }),
                      }).catch(() => { });
                      setCustomersList(prev =>
                        prev.map(c => (c.id === updatedCust.id ? updatedCust : c))
                      );
                    }}
                  />
                }
              />

              {/* ════════ HOME PAGE DESIGN ROUTE ════════ */}
              <Route path="/home-design" element={<HomePageDesignPage />} />

              {/* ════════ CONTENT / CMS ROUTE ════════ */}
              <Route path="/content" element={<ContentCMSPage />} />
              <Route
                path="/page-settings"
                element={
                  <PageSettingsPage
                    onSettingsChange={(s) => {
                      if (s && s.trackingPageEnabled !== undefined) {
                        setTrackingPageEnabled(Boolean(s.trackingPageEnabled));
                      }
                      if (s && s.lowStockAlerts) {
                        setLowStockAlerts({
                          enabled: s.lowStockAlerts.enabled !== false,
                          warningThreshold: Number(s.lowStockAlerts.warningThreshold) || 10,
                          criticalThreshold: Number(s.lowStockAlerts.criticalThreshold) || 5,
                        });
                      }
                    }}
                  />
                }
              />
              <Route
                path="/settings/page-settings"
                element={
                  <PageSettingsPage
                    onSettingsChange={(s) => {
                      if (s && s.trackingPageEnabled !== undefined) {
                        setTrackingPageEnabled(Boolean(s.trackingPageEnabled));
                      }
                    }}
                  />
                }
              />
              {/* ════════ FINANCES ROUTE ════════ */}
              <Route path="/finances" element={<FinancesPage isLoading={isHydrating} />} />
              <Route path="/finances/khatabook" element={<KhatabookSubpage />} />

              {/* ════════ DISCOUNTS ROUTE (Before Notifications Send) ════════ */}
              <Route path="/discounts" element={<DiscountsPage />} />
              <Route path="/discounts/new" element={<CreateDiscountSubpage />} />
              <Route path="/discounts/edit/:discountId" element={<CreateDiscountSubpage />} />
              <Route path="/discounts/:discountId" element={<CouponUsageSubpage />} />

              {/* ════════ NOTIFICATIONS SEND ROUTE ════════ */}
              <Route
                path="/notifications-send"
                element={
                  <NotificationsSendPage
                    onBroadcastSent={() => { }}
                  />
                }
              />
              <Route
                path="/notifications-send/new"
                element={
                  <SendNotificationSubpage
                    customers={customersList}
                    onBroadcastSent={() => { }}
                  />
                }
              />

              {/* ════════ QUERIES ROUTE (After Notifications Send) ════════ */}
              <Route path="/queries" element={<QueriesPage isLoading={isHydrating} />} />
              <Route path="/queries/:queryId" element={<QueryReplySubpage />} />

              {/* ════════ ACTIVITY LOG ROUTE ════════ */}
              <Route
                path="/activity-log"
                element={
                  <>
                    {/* Page header */}
                    <div className="page-header">
                      <div className="page-header-left">
                        <h1 className="page-title">Admin Activity Log</h1>
                        <p className="page-subtitle">Track real-time actions, audit trails, and timestamps of admin operations</p>
                      </div>
                      <div className="page-actions" style={{ display: "flex", gap: "10px" }}>
                        <button
                          className="btn btn-outline"
                          onClick={() => {
                            if (window.confirm("Clear all recorded admin activity logs?")) {
                              setActivityLogs([]);
                              localStorage.removeItem("sb_admin_activity_logs");
                            }
                          }}
                        >
                          🗑️ Clear Logs
                        </button>
                      </div>
                    </div>

                    {/* Metric Cards */}
                    <div className="stats-row">
                      <div className="stat-card" style={{ borderLeft: "3px solid #a78bfa" }}>
                        <div className="stat-header">
                          <span className="stat-label">TOTAL LOGGED ACTIONS</span>
                        </div>
                        <div className="stat-value">{activityLogs.length}</div>
                        <div className="stat-period">Recorded audit trail events</div>
                      </div>
                      <div className="stat-card" style={{ borderLeft: "3px solid #34d399" }}>
                        <div className="stat-header">
                          <span className="stat-label">ACTIVE ADMIN</span>
                        </div>
                        <div className="stat-value" style={{ color: "#34d399", fontSize: "1.4rem" }}>{profileUser.name}</div>
                        <div className="stat-period">{profileUser.role}</div>
                      </div>
                      <div className="stat-card" style={{ borderLeft: "3px solid #38bdf8" }}>
                        <div className="stat-header">
                          <span className="stat-label">SYSTEM STATUS</span>
                        </div>
                        <div className="stat-value" style={{ color: "#38bdf8" }}>Active</div>
                        <div className="stat-period">Real-time audit logging enabled</div>
                      </div>
                    </div>

                    {/* Toolbar */}
                    <div className="toolbar" style={{ flexWrap: "wrap", gap: "1rem" }}>
                      <div className="toolbar-left" style={{ flex: "1 1 300px" }}>
                        <div className="toolbar-search" style={{ width: "100%", maxWidth: "380px" }}>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>🔍</span>
                          <input
                            type="text"
                            placeholder="Search activity by action, details, admin or category..."
                            value={activitySearch}
                            onChange={(e) => setActivitySearch(e.target.value)}
                          />
                          {activitySearch && (
                            <button
                              type="button"
                              onClick={() => setActivitySearch("")}
                              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "0.85rem" }}
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="toolbar-right" style={{ background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "6px" }}>
                        <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
                          Category:
                        </label>
                        <select
                          value={activityCategoryFilter}
                          onChange={(e) => setActivityCategoryFilter(e.target.value)}
                          style={{
                            background: "var(--bg-card)",
                            color: activityCategoryFilter !== "all" ? "var(--purple-light)" : "var(--text-secondary)",
                            border: "1px solid var(--border)",
                            borderRadius: "var(--radius-md)",
                            padding: "0.45rem 0.85rem",
                            fontSize: "0.84rem",
                            cursor: "pointer",
                            outline: "none",
                            fontWeight: activityCategoryFilter !== "all" ? 600 : 500,
                          }}
                        >
                          <option value="all">All Modules</option>
                          <option value="Categories">Categories</option>
                          <option value="Orders">Orders</option>
                          <option value="Products">Products</option>
                          <option value="Authentication">Authentication</option>
                          <option value="Notifications">Notifications</option>
                        </select>
                      </div>
                    </div>

                    {/* Activity Table */}
                    <div className="data-table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th style={{ textAlign: "center" }}>Log ID</th>
                            <th style={{ textAlign: "center" }}>Action &amp; Module</th>
                            <th style={{ textAlign: "center" }}>Action Details</th>
                            <th style={{ textAlign: "center" }}>Performed By</th>
                            <th style={{ textAlign: "center" }}>Timing &amp; Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const filteredLogs = filteredLogsAll;

                            if (filteredLogs.length === 0) {
                              return (
                                <tr>
                                  <td colSpan={5} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                                    <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>📋</div>
                                    <div style={{ fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
                                      No activity logs found
                                    </div>
                                    <div style={{ fontSize: "0.82rem" }}>
                                      {activitySearch || activityCategoryFilter !== "all"
                                        ? "Try adjusting search or category filter."
                                        : "Admin actions will automatically log here."}
                                    </div>
                                  </td>
                                </tr>
                              );
                            }

                            return activityPagination.paginatedItems.map((log) => (
                              <tr key={log.id}>
                                <td style={{ textAlign: "center" }}>
                                  <span style={{ fontWeight: 700, color: "var(--purple-light)", fontSize: "0.85rem" }}>
                                    {log.id}
                                  </span>
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                                    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                      <span style={{ fontSize: "1.15rem" }}>{log.icon || "⚡"}</span>
                                      <strong style={{ color: "#fff", fontSize: "0.9rem" }}>{log.action}</strong>
                                    </div>
                                    <span style={{
                                      fontSize: "0.72rem",
                                      color: log.color || "#a78bfa",
                                      background: `${log.color || "#a78bfa"}1a`,
                                      border: `1px solid ${log.color || "#a78bfa"}40`,
                                      padding: "1px 8px",
                                      borderRadius: "6px",
                                      fontWeight: 600,
                                      display: "inline-block"
                                    }}>
                                      {log.category}
                                    </span>
                                  </div>
                                </td>
                                <td style={{ textAlign: "center", maxWidth: "340px", color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                                  {log.details}
                                </td>
                                <td style={{ textAlign: "center" }}>
                                  <span style={{ color: "#fff", fontWeight: 600, fontSize: "0.85rem" }}>
                                    {log.admin}
                                  </span>
                                </td>
                                <td style={{ textAlign: "center", whiteSpace: "nowrap" }}>
                                  <div style={{ color: "#38bdf8", fontWeight: 600, fontSize: "0.84rem" }}>
                                    🕒 {log.timestamp ? formatDateTimeDDMMYYYY(log.timestamp) : (log.time || "—")}
                                  </div>
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                    <Pagination
                      page={activityPagination.page}
                      totalItems={activityPagination.totalItems}
                      pageSize={activityPagination.pageSize}
                      onPageChange={activityPagination.setPage}
                      onPageSizeChange={activityPagination.setPageSize}
                    />
                  </>
                }
              />

              {/* ════════ PRODUCT VIEW DETAILS SUBPAGE ════════ */}
              <Route
                path="/products/:productId"
                element={
                  <ProductDetailsSubpage
                    productsList={productsList}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* ════════ PRODUCT CUSTOMER REVIEWS & RATINGS SUBPAGE ════════ */}
              <Route
                path="/products/:productId/reviews"
                element={
                  <ProductReviewsSubpage
                    productsList={productsList}
                    onDeleteReview={handleDeleteProductReview}
                    onAddReviews={handleAddProductReviews}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* ════════ PRODUCT ADD & EDIT SUBPAGES ════════ */}
              <Route
                path="/products/new"
                element={
                  <ProductFormSubpage
                    productsList={productsList}
                    categoriesList={categoriesList}
                    onSaveProduct={handleSaveProduct}
                  />
                }
              />
              <Route
                path="/products/:productId/edit"
                element={
                  <ProductFormSubpage
                    productsList={productsList}
                    categoriesList={categoriesList}
                    onSaveProduct={handleSaveProduct}
                    isLoading={isHydrating}
                  />
                }
              />

              {/* Catch-all redirect */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </RouteErrorBoundary>
        </main>
      </div>

      {/* ════════ LOGOUT CONFIRMATION MODAL ════════ */}
      {showLogoutConfirm && (
        <div
          className="order-modal-overlay"
          onClick={() => setShowLogoutConfirm(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.65)",
            backdropFilter: "blur(6px)",
            WebkitBackdropFilter: "blur(6px)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: "1rem",
            animation: "fadeIn 0.15s ease-out",
          }}
        >
          <div
            className="logout-modal-content"
            onClick={e => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "420px",
              background: "#161b2e",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              borderRadius: "18px",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.7), 0 0 25px rgba(239, 68, 68, 0.15)",
              overflow: "hidden",
              animation: "scaleUp 0.2s ease-out",
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: "1.5rem 1.5rem 1rem",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "50%",
                  background: "rgba(239, 68, 68, 0.15)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1rem",
                  fontSize: "1.75rem",
                }}
              >
                🚪
              </div>
              <h3 style={{ fontSize: "1.25rem", fontWeight: 700, color: "#fff", margin: "0 0 0.4rem" }}>
                Confirm Logout?
              </h3>
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.88rem", lineHeight: 1.5 }}>
                Are you sure you want to log out of the admin panel?
              </p>
            </div>

            {/* Modal Actions */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "0.75rem",
                padding: "1rem 1.5rem",
                background: "rgba(0, 0, 0, 0.25)",
                borderTop: "1px solid var(--border)",
              }}
            >
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowLogoutConfirm(false)}
                style={{
                  flex: 1,
                  padding: "0.65rem 1rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowLogoutConfirm(false);
                  localStorage.removeItem("sb_admin_auth");
                  localStorage.removeItem("sb_admin_profile");
                  localStorage.removeItem("sb_admin_token");
                  setIsAuthenticated(false);
                  navigate("/dashboard");
                }}
                style={{
                  flex: 1,
                  background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  border: "none",
                  borderRadius: "8px",
                  color: "#fff",
                  padding: "0.65rem 1rem",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  textAlign: "center",
                  boxShadow: "0 4px 15px rgba(239, 68, 68, 0.4)",
                  transition: "opacity 0.15s ease",
                }}
                onMouseEnter={e => (e.currentTarget.style.opacity = "0.9")}
                onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Permanent floating Notes & Calculator quick tools */}
      <AdminQuickTools />

      {deleteToast && (
        <div
          style={{
            position: "fixed",
            bottom: "1.5rem",
            right: "1.5rem",
            zIndex: 9999,
            background: "rgba(28, 28, 30, 0.94)",
            backdropFilter: "saturate(180%) blur(20px)",
            border: "1px solid rgba(48, 209, 88, 0.35)",
            color: "#f5f5f7",
            padding: "0.75rem 1.25rem",
            borderRadius: "9999px",
            boxShadow: "0 12px 32px rgba(0, 0, 0, 0.55)",
            fontWeight: 500,
            fontSize: "0.86rem",
            display: "flex",
            alignItems: "center",
            gap: "0.55rem",
          }}
        >
          <span style={{ color: "#30d158", fontWeight: 700 }}>✓</span>
          <span>{deleteToast}</span>
        </div>
      )}

      {productToast && (
        <div
          style={{
            position: "fixed",
            bottom: "1.5rem",
            right: "1.5rem",
            zIndex: 9999,
            background: "rgba(239, 68, 68, 0.95)",
            color: "#fff",
            padding: "0.85rem 1.25rem",
            borderRadius: "10px",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.45)",
            fontWeight: 600,
            fontSize: "0.88rem",
            maxWidth: "380px",
            display: "flex",
            alignItems: "center",
            gap: "0.5rem",
          }}
        >
          <span>⚠️</span>
          <span>{productToast}</span>
        </div>
      )}

      {/* Permanent floating Notes & Calculator quick tools */}
      <AdminQuickTools />

      {/* Delete Confirmation Popups (Orders & Products) */}
      <DeleteConfirmModal
        isOpen={Boolean(orderToDelete)}
        title="Delete Order?"
        itemLabel={orderToDelete ? (orderToDelete.id || "") : ""}
        description="Warning: This will permanently delete this order, its items, coupon redemptions, linked support tickets, and related finance/refund entries. Stock will be restored if not cancelled."
        isDeleting={isDeletingRow}
        onCancel={() => setOrderToDelete(null)}
        onConfirm={handleConfirmDeleteOrder}
      />
      <DeleteConfirmModal
        isOpen={Boolean(productToDelete)}
        title="Delete Product?"
        itemLabel={productToDelete ? productToDelete.name : ""}
        description="This product will be permanently removed from your catalog."
        isDeleting={isDeletingRow}
        onCancel={() => setProductToDelete(null)}
        onConfirm={handleConfirmDeleteProduct}
      />
      <DeleteConfirmModal
        isOpen={Boolean(categoryToDelete)}
        title="Delete Category?"
        itemLabel={categoryToDelete ? categoryToDelete.name : ""}
        description="This category will be permanently removed from Admin and Website."
        isDeleting={isDeletingRow}
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={handleConfirmDeleteCategory}
      />

    </div>
  );
}
