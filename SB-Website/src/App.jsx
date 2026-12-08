// src/App.jsx
import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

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
        background: "rgba(15, 20, 36, 0.95)",
        backdropFilter: "blur(14px)",
        border: "1px solid rgba(139, 92, 246, 0.4)",
        boxShadow: "0 12px 35px rgba(0, 0, 0, 0.6), 0 0 25px rgba(139, 92, 246, 0.3)",
        borderRadius: "14px",
        padding: "0.9rem 1.4rem",
        color: "#fff",
        fontSize: "0.92rem",
        fontWeight: 600,
        lineHeight: 1.4,
        maxWidth: "min(400px, calc(100vw - 2rem))",
        display: "flex",
        alignItems: "center",
        gap: "10px",
        animation: isCelebration
          ? "cutePopperBurst 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards"
          : "fadeInDown 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards"
      }}
    >
      <span style={{ fontSize: "1.2rem", display: "inline-block" }}>
        {isCelebration ? "🎉" : "⚡"}
      </span>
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

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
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
