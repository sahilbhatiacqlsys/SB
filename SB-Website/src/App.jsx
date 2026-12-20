// src/App.jsx
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { CheckCircle2, Info } from "lucide-react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, info) {
    console.error("App ErrorBoundary caught:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: "2rem", color: "#fff", background: "#0b0f19", minHeight: "100vh", fontFamily: "monospace" }}>
          <h2 style={{ color: "#f87171", marginBottom: "1rem" }}>Something went wrong</h2>
          <pre style={{ whiteSpace: "pre-wrap", color: "#fca5a5", background: "#1e293b", padding: "1rem", borderRadius: "8px" }}>
            {this.state.error?.toString()}
            {"\n"}
            {this.state.error?.stack}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            style={{ marginTop: "1rem", padding: "0.6rem 1.2rem", background: "#8b5cf6", color: "#fff", borderRadius: "8px", border: "none", cursor: "pointer" }}
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import { StoreProvider, useStore } from "./context/StoreContext";
import { API_BASE } from "./api/client";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import BackToTopButton from "./components/BackToTopButton";

// Pages
import HomePage from "./pages/HomePage";
import ShopPage from "./pages/ShopPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import OrdersPage from "./pages/OrdersPage";
import WishlistPage from "./pages/WishlistPage";
import ProfilePage from "./pages/ProfilePage";
import ContactQueriesPage from "./pages/ContactQueriesPage";
import ContactQueryDetailPage from "./pages/ContactQueryDetailPage";
import LoginPage from "./pages/LoginPage";
import TermsPage from "./pages/TermsPage";

// Toast component for animated popups
function ToastContainer() {
  const { toast } = useStore();
  if (!toast) return null;

  // Determine cute celebration icon
  const isCelebration =
    toast.message.toLowerCase().includes("applied") ||
    toast.message.toLowerCase().includes("welcome") ||
    toast.message.toLowerCase().includes("verified") ||
    toast.message.toLowerCase().includes("added");

  return (
    <div
      className={isCelebration ? "cute-popper-toast" : ""}
      style={{
        position: "fixed",
        bottom: "30px",
        right: "30px",
        zIndex: 9999,
        pointerEvents: "none",
        background: "rgba(28, 28, 30, 0.88)",
        backdropFilter: "saturate(180%) blur(20px)",
        WebkitBackdropFilter: "saturate(180%) blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.14)",
        boxShadow: "0 16px 40px rgba(0, 0, 0, 0.5)",
        borderRadius: "980px",
        padding: "0.75rem 1.3rem",
        color: "#f5f5f7",
        fontSize: "0.9rem",
        fontWeight: 500,
        letterSpacing: "-0.01em",
        lineHeight: 1.4,
        maxWidth: "min(420px, calc(100vw - 2rem))",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        animation: "fadeInDown 0.25s cubic-bezier(0.28, 0.11, 0.32, 1) forwards"
      }}
    >
      {isCelebration ? (
        <CheckCircle2 size={18} style={{ color: "#30d158", flexShrink: 0 }} />
      ) : (
        <Info size={18} style={{ color: "#2997ff", flexShrink: 0 }} />
      )}
      <span>{toast.message}</span>
    </div>
  );
}

// ScrollToTop on route change (instant scroll to prevent animated scrolling from footer/bottom)
function ScrollToTop() {
  const { pathname, search } = useLocation();
  React.useEffect(() => {
    // Temporarily disable smooth scrolling so navigation starts at top instantly without visible scrolling animation
    const originalScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    const timeout = setTimeout(() => {
      document.documentElement.style.scrollBehavior = originalScrollBehavior;
    }, 50);
    return () => clearTimeout(timeout);
  }, [pathname, search]);
  return null;
}

// Track unique daily website visitors (same guest/user counted once per day) + live Online heartbeat
function getOrCreateVisitorId() {
  try {
    let vid = localStorage.getItem("sb_visitor_id");
    if (!vid) {
      vid = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem("sb_visitor_id", vid);
    }
    return vid;
  } catch {
    return "";
  }
}

function WebsiteEventTracker() {
  const { pathname } = useLocation();
  const { user } = useStore();
  React.useEffect(() => {
    const _now = new Date();
    const todayKey = `${_now.getFullYear()}-${String(_now.getMonth() + 1).padStart(2, "0")}-${String(_now.getDate()).padStart(2, "0")}`;
    const visitorId = getOrCreateVisitorId();
    const actorKey = user?.id || visitorId || "guest";
    const dailyKey = `sb_visit_day_${todayKey}_${actorKey}`;
    if (localStorage.getItem(dailyKey)) return;
    localStorage.setItem(dailyKey, "1");
    fetch(`${API_BASE}/analytics/event`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventType: "visit",
        userId: user?.id || "",
        userName: user?.name || "Guest Visitor",
        userEmail: user?.email || "",
        userPhone: user?.phone || "",
        visitorId,
        pagePath: pathname,
      }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, user?.id, user?.name, user?.email, user?.phone]);

  // Send lightweight Online heartbeat every 30s while logged-in customer has Website open
  React.useEffect(() => {
    if (!user?.id && !user?.email) return;
    const sendHeartbeat = () => {
      fetch(`${API_BASE}/analytics/heartbeat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user?.id || "", userEmail: user?.email || "" }),
        keepalive: true,
      }).catch(() => {});
    };
    sendHeartbeat();
    const interval = setInterval(sendHeartbeat, 30000);
    return () => clearInterval(interval);
  }, [user?.id, user?.email]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <WebsiteEventTracker />
        <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/shop" element={<ShopPage />} />
              <Route path="/product/:id" element={<ProductDetailPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/contact" element={<ContactQueriesPage />} />
              <Route path="/contact/:id" element={<ContactQueryDetailPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/privacy" element={<TermsPage />} />
              <Route path="/about" element={<TermsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
        </div>
        <BackToTopButton />
        <ToastContainer />
      </BrowserRouter>
    </StoreProvider>
    </ErrorBoundary>
  );
}
