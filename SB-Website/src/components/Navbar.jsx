// src/components/Navbar.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { ShoppingBag, Heart, User, Search, Package, Menu, X, Sparkles, ChevronDown, LogIn, LogOut, Settings } from "lucide-react";
import LogoutConfirmModal from "./LogoutConfirmModal";

export default function Navbar() {
  const { cart, wishlist, user, logout, categories: CATEGORIES } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDropdown, setActiveDropdown] = useState(null); // id of the category currently hovered/clicked
  const [mobileExpandedCat, setMobileExpandedCat] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [activeNotifIdx, setActiveNotifIdx] = useState(0);
  const [notifPaused, setNotifPaused] = useState(false);

  // Fetch live broadcast notifications from backend filtered for the current user
  useEffect(() => {
    let active = true;
    const loadNotifications = () => {
      const params = new URLSearchParams({ audience: "web" });
      if (user?.id) params.set("userId", String(user.id));
      if (user?.email) params.set("email", String(user.email));
      if (user?.phone) params.set("phone", String(user.phone));
      fetch(`http://localhost:5000/api/notifications?${params.toString()}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (active && Array.isArray(data)) {
            setNotifications(data);
            setActiveNotifIdx((prev) => (data.length > 0 ? prev % data.length : 0));
          }
        })
        .catch(() => {});
    };

    loadNotifications();
    window.addEventListener("focus", loadNotifications);
    const interval = setInterval(loadNotifications, 5000);
    return () => {
      active = false;
      window.removeEventListener("focus", loadNotifications);
      clearInterval(interval);
    };
  }, [user?.id, user?.email, user?.phone]);

  // Auto-rotate top notification banner every 3.5s (pauses on hover)
  useEffect(() => {
    if (notifications.length <= 1 || notifPaused) return;
    const timer = setInterval(() => {
      setActiveNotifIdx((prev) => (prev + 1) % notifications.length);
    }, 3500);
    return () => clearInterval(timer);
  }, [notifications.length, notifPaused]);

  const handlePrevNotif = () => {
    if (notifications.length <= 1) return;
    setActiveNotifIdx((prev) => (prev - 1 + notifications.length) % notifications.length);
  };

  const handleNotifClick = (notif) => {
    if (!notif?.id) return;
    fetch(`http://localhost:5000/api/notifications/${encodeURIComponent(notif.id)}/click`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: user?.id || "",
        email: user?.email || "",
        phone: user?.phone || "",
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const handleNextNotif = () => {
    if (notifications.length <= 1) return;
    setActiveNotifIdx((prev) => (prev + 1) % notifications.length);
  };

  const activeNotif = notifications.length > 0 ? notifications[activeNotifIdx % notifications.length] : null;
  const rawNotifRoute = (activeNotif?.targetRoute || "/shop").trim();
  const isExternalNotifRoute =
    /^https?:\/\//i.test(rawNotifRoute) ||
    (!rawNotifRoute.startsWith("/") && /^[a-z0-9.-]+\.[a-z]{2,}/i.test(rawNotifRoute));
  const normalizedNotifHref = /^https?:\/\//i.test(rawNotifRoute)
    ? rawNotifRoute
    : `https://${rawNotifRoute}`;

  const navRef = useRef(null);
  const mobileMenuRef = useRef(null);
  const mobileToggleRef = useRef(null);
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Check if user is currently on the products/shop page (or has searched)
  const isShopOrSearchPage = location.pathname === "/shop";
  const isLoginPage = location.pathname === "/login";

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Automatically close mobile menu when route or query changes
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const userDropdownRef = useRef(null);
  const dropdownLeaveTimeoutRef = useRef(null);
  const categoryLeaveTimeoutRef = useRef(null);

  // Close dropdowns and mobile menu when clicking outside or anywhere outside the menu
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setActiveDropdown(null);
      }
      if (userDropdownRef.current && !userDropdownRef.current.contains(e.target)) {
        setUserDropdownOpen(false);
      }
      if (
        mobileMenuOpen &&
        mobileMenuRef.current &&
        !mobileMenuRef.current.contains(e.target) &&
        mobileToggleRef.current &&
        !mobileToggleRef.current.contains(e.target)
      ) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside, { passive: true });
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      setSearchQuery(""); // Clear top search query
      setMobileMenuOpen(false);
      setActiveDropdown(null);
      // Navigate to products/shop page with search query
      navigate(`/shop?search=${encodeURIComponent(q)}`);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  // All individual categories except 'all'
  const navCategories = CATEGORIES.filter((c) => c.id !== "all");

  return (
    <>
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          width: "100%",
        }}
      >
      {/* Top Notification Bar (only rendered when this user has a live notification) */}
      {activeNotif && (
        <div
          className="promo-top-bar"
          onMouseEnter={() => setNotifPaused(true)}
          onMouseLeave={() => setNotifPaused(false)}
          style={{
            background: "linear-gradient(90deg, #6d28d9 0%, #2563eb 50%, #0891b2 100%)",
            borderBottom: "1px solid rgba(255,255,255,0.14)",
            color: "#fff",
            fontSize: "0.78rem",
            fontWeight: 500,
            padding: "0.35rem 1rem",
            minHeight: "34px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            zIndex: 60,
            letterSpacing: "0.15px",
            lineHeight: 1.3
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "1280px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            {/* Left Prev Arrow */}
            <div style={{ width: "64px", display: "flex", alignItems: "center", justifyContent: "flex-start", flexShrink: 0 }}>
              {notifications.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrevNotif}
                  aria-label="Previous notification"
                  title="Previous"
                  style={{
                    background: "rgba(255,255,255,0.14)",
                    border: "1px solid rgba(255,255,255,0.22)",
                    color: "#fff",
                    width: "22px",
                    height: "22px",
                    borderRadius: "6px",
                    display: "inline-grid",
                    placeItems: "center",
                    cursor: "pointer",
                    fontSize: "0.95rem",
                    lineHeight: 1,
                    padding: 0,
                    transition: "background 0.15s ease",
                  }}
                >
                  ‹
                </button>
              )}
            </div>

            {/* Center Content */}
            <div
              key={activeNotif.id || activeNotifIdx}
              className="animate-fade-in"
              style={{
                flex: 1,
                minWidth: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                textAlign: "center",
                overflow: "hidden",
              }}
            >
              <Sparkles size={13} style={{ flexShrink: 0, opacity: 0.9 }} />
              <span
                style={{
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                <strong style={{ fontWeight: 700, color: "#fff" }}>{activeNotif.title}</strong>
                {activeNotif.message ? (
                  <span style={{ opacity: 0.92 }}>{` — ${activeNotif.message}`}</span>
                ) : null}
              </span>
              {isExternalNotifRoute ? (
                <a
                  href={normalizedNotifHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => handleNotifClick(activeNotif)}
                  style={{
                    flexShrink: 0,
                    padding: "2px 10px",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.2)",
                    border: "1px solid rgba(255,255,255,0.32)",
                    color: "#fff",
                    textDecoration: "none",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    letterSpacing: "0.2px",
                    transition: "background 0.15s ease",
                  }}
                >
                  Explore →
                </a>
              ) : (
                <Link
                  to={rawNotifRoute || "/shop"}
                  onClick={() => handleNotifClick(activeNotif)}
                  style={{
                    flexShrink: 0,
                    padding: "2px 10px",
                    borderRadius: "999px",
                    background: "rgba(255,255,255,0.2)",
                    border: "1px solid rgba(255,255,255,0.32)",
                    color: "#fff",
                    textDecoration: "none",
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    letterSpacing: "0.2px",
                    transition: "background 0.15s ease",
                  }}
                >
                  Explore →
                </Link>
              )}
            </div>

            {/* Right Dots + Next Arrow */}
            <div style={{ width: "64px", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "6px", flexShrink: 0 }}>
              {notifications.length > 1 && (
                <>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    {notifications.map((n, idx) => {
                      const isActive = idx === activeNotifIdx % notifications.length;
                      return (
                        <button
                          key={n.id || idx}
                          type="button"
                          onClick={() => setActiveNotifIdx(idx)}
                          aria-label={`Show notification ${idx + 1}`}
                          style={{
                            width: isActive ? "14px" : "5px",
                            height: "5px",
                            borderRadius: "999px",
                            border: "none",
                            padding: 0,
                            cursor: "pointer",
                            background: isActive ? "#fff" : "rgba(255,255,255,0.45)",
                            transition: "all 0.2s ease",
                          }}
                        />
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={handleNextNotif}
                    aria-label="Next notification"
                    title="Next"
                    style={{
                      background: "rgba(255,255,255,0.14)",
                      border: "1px solid rgba(255,255,255,0.22)",
                      color: "#fff",
                      width: "22px",
                      height: "22px",
                      borderRadius: "6px",
                      display: "inline-grid",
                      placeItems: "center",
                      cursor: "pointer",
                      fontSize: "0.95rem",
                      lineHeight: 1,
                      padding: 0,
                      transition: "background 0.15s ease",
                    }}
                  >
                    ›
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Glassmorphic Navigation Bar */}
      <header
        style={{
          position: "relative",
          zIndex: 50,
          background: isScrolled ? "rgba(10, 13, 24, 0.96)" : "rgba(10, 13, 24, 0.88)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderBottom: isScrolled ? "1px solid rgba(139, 92, 246, 0.25)" : "1px solid rgba(255, 255, 255, 0.05)",
          transition: "all 0.3s ease",
          padding: isScrolled ? "0.75rem 0" : "1rem 0"
        }}
      >
        <div
          ref={navRef}
          className="nav-inner"
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 1.25rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.85rem"
          }}
        >
          {/* Brand Logo */}
          <Link
            to="/"
            className="nav-brand-link"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              textDecoration: "none",
              flexShrink: 0
            }}
          >
            <div
              className="nav-brand-icon"
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                fontWeight: 900,
                fontSize: "1.25rem",
                boxShadow: "0 0 20px rgba(139, 92, 246, 0.5)",
                fontFamily: "var(--font-display)"
              }}
            >
              ⚡
            </div>
            <div>
              <span
                className="nav-brand-title"
                style={{
                  fontFamily: "var(--font-display)",
                  fontWeight: 900,
                  fontSize: "1.35rem",
                  letterSpacing: "-0.5px",
                  color: "#fff"
                }}
              >
                SB <span style={{ color: "#a78bfa" }}>STORE</span>
              </span>
              <span
                className="nav-brand-tagline"
                style={{
                  display: "block",
                  fontSize: "0.68rem",
                  color: "var(--text-muted)",
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  fontWeight: 700
                }}
              >
                Lifestyle &amp; Tech
              </span>
            </div>
          </Link>

          {/* Center Nav: All Individual Categories (Electric, Shoes, Fashion, Accessories) */}
          <nav
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              fontSize: "0.88rem",
              fontWeight: 600,
              flexWrap: "nowrap"
            }}
            className="desktop-nav"
          >
            {navCategories.map((cat) => {
              const hasSubs = cat.subCategories && cat.subCategories.length > 0;
              const isOpen = activeDropdown === cat.id;

              return (
                <div
                  key={cat.id}
                  style={{ position: "relative" }}
                  onMouseEnter={() => {
                    if (hasSubs) {
                      if (categoryLeaveTimeoutRef.current) {
                        clearTimeout(categoryLeaveTimeoutRef.current);
                      }
                      setActiveDropdown(cat.id);
                    }
                  }}
                  onMouseLeave={() => {
                    if (hasSubs) {
                      categoryLeaveTimeoutRef.current = setTimeout(() => {
                        setActiveDropdown(null);
                      }, 200);
                    }
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      borderRadius: "8px",
                      background: isOpen ? "rgba(139, 92, 246, 0.12)" : "transparent",
                      transition: "all 0.2s ease"
                    }}
                  >
                    <Link
                      to={`/shop?category=${cat.id}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "5px",
                        padding: hasSubs ? "0.45rem 0.35rem 0.45rem 0.65rem" : "0.45rem 0.65rem",
                        color: isOpen ? "#a78bfa" : "var(--text-secondary)",
                        textDecoration: "none",
                        whiteSpace: "nowrap"
                      }}
                      onClick={() => setActiveDropdown(null)}
                    >
                      <span>{cat.name}</span>
                    </Link>

                    {hasSubs && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setActiveDropdown((prev) => (prev === cat.id ? null : cat.id));
                        }}
                        style={{
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                          padding: "0.45rem 0.5rem 0.45rem 0.1rem",
                          display: "flex",
                          alignItems: "center",
                          color: isOpen ? "#a78bfa" : "var(--text-muted)"
                        }}
                        title={`View ${cat.name} subcategories`}
                      >
                        <ChevronDown
                          size={14}
                          style={{
                            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                            transition: "transform 0.2s ease"
                          }}
                        />
                      </button>
                    )}
                  </div>

                  {/* Sub-categories Dropdown Menu on Click */}
                  {hasSubs && isOpen && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        left: 0,
                        width: "max-content",
                        minWidth: "100%",
                        background: "rgba(13, 17, 30, 0.98)",
                        backdropFilter: "blur(20px)",
                        WebkitBackdropFilter: "blur(20px)",
                        border: "1px solid rgba(148, 163, 184, 0.18)",
                        boxShadow: "0 18px 42px rgba(0, 0, 0, 0.55)",
                        borderRadius: "12px",
                        padding: "0.45rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "2px",
                        zIndex: 100,
                        animation: "fadeInDown 0.16s ease"
                      }}
                    >
                      {cat.subCategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/shop?category=${cat.id}&sub=${sub.id}`}
                          onClick={() => setActiveDropdown(null)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            padding: "0.55rem 0.85rem",
                            borderRadius: "8px",
                            color: "#cbd5e1",
                            fontSize: "0.84rem",
                            fontWeight: 500,
                            letterSpacing: "0.15px",
                            textDecoration: "none",
                            whiteSpace: "nowrap",
                            transition: "all 0.15s ease"
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.color = "#ffffff";
                            e.currentTarget.style.background = "rgba(139, 92, 246, 0.14)";
                            e.currentTarget.style.paddingLeft = "1.05rem";
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.color = "#cbd5e1";
                            e.currentTarget.style.background = "transparent";
                            e.currentTarget.style.paddingLeft = "0.85rem";
                          }}
                        >
                          <span>{sub.name}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          {/* Top Search Bar (Hidden when on /shop page after searching so user uses the bottom search bar) */}
          {!isShopOrSearchPage && (
            <form
              onSubmit={handleSearchSubmit}
              style={{
                position: "relative",
                width: "100%",
                minWidth: "150px",
                maxWidth: "360px",
                flex: "1 1 180px"
              }}
              className="desktop-search"
            >
              <input
                type="text"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  height: "36px",
                  padding: searchQuery ? "0.45rem 2.2rem 0.45rem 2.5rem" : "0.45rem 1.25rem 0.45rem 2.5rem",
                  borderRadius: "var(--radius-full)",
                  background: "#12182b",
                  border: "1.5px solid #8b5cf6",
                  color: "#ffffff",
                  fontSize: "0.86rem",
                  fontWeight: 600,
                  outline: "none",
                  boxShadow: "0 2px 8px rgba(0, 0, 0, 0.3)",
                  transition: "all 0.2s ease"
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = "#a78bfa";
                  e.target.style.boxShadow = "0 0 14px rgba(139, 92, 246, 0.45)";
                  e.target.style.background = "#182038";
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = "#8b5cf6";
                  e.target.style.boxShadow = "0 2px 8px rgba(0, 0, 0, 0.3)";
                  e.target.style.background = "#12182b";
                }}
              />
              <Search
                size={15}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#a78bfa",
                  pointerEvents: "none"
                }}
              />
              {/* Cross (X) Button in top search bar */}
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  style={{
                    position: "absolute",
                    right: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "rgba(255, 255, 255, 0.25)",
                    border: "none",
                    borderRadius: "50%",
                    width: "20px",
                    height: "20px",
                    display: "grid",
                    placeItems: "center",
                    color: "#fff",
                    cursor: "pointer",
                    padding: 0
                  }}
                  title="Clear search"
                >
                  <X size={12} strokeWidth={3} />
                </button>
              )}
            </form>
          )}

          {/* Right Action Icons: Wishlist, Cart, Profile/Login */}
          <div className="nav-actions" style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexShrink: 0 }}>
            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="nav-icon-btn"
              style={{
                position: "relative",
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px solid var(--border)",
                display: "grid",
                placeItems: "center",
                color: wishlist.length > 0 ? "#f43f5e" : "var(--text-secondary)",
                transition: "all 0.2s ease"
              }}
              title="Wishlist"
            >
              <Heart size={18} fill={wishlist.length > 0 ? "#f43f5e" : "none"} />
              {wishlist.length > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "-5px",
                    right: "-5px",
                    background: "#f43f5e",
                    color: "#fff",
                    fontSize: "0.7rem",
                    fontWeight: 800,
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    boxShadow: "0 0 10px rgba(244, 63, 94, 0.5)"
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart with Live Count Badge */}
            <Link
              to="/cart"
              data-cart-target="true"
              className="nav-icon-btn"
              style={{
                position: "relative",
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                background: "rgba(139, 92, 246, 0.12)",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                display: "grid",
                placeItems: "center",
                color: "#a78bfa",
                transition: "all 0.2s ease"
              }}
              title="View Cart"
            >
              <ShoppingBag size={18} />
              {totalCartCount > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "-6px",
                    right: "-6px",
                    background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                    color: "#fff",
                    fontSize: "0.72rem",
                    fontWeight: 800,
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    display: "grid",
                    placeItems: "center",
                    boxShadow: "0 0 12px rgba(16, 185, 129, 0.6)"
                  }}
                >
                  {totalCartCount}
                </span>
              )}
            </Link>

            {/* User Profile Dropdown or Login Button */}
            {user ? (
              <div
                ref={userDropdownRef}
                onMouseEnter={() => setUserDropdownOpen(true)}
                onMouseLeave={() => setUserDropdownOpen(false)}
                style={{ position: "relative", paddingBottom: "4px", marginBottom: "-4px" }}
              >
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen((prev) => !prev)}
                  className="nav-profile-trigger"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "0.4rem 0.75rem",
                    borderRadius: "10px",
                    background: userDropdownOpen ? "rgba(139, 92, 246, 0.2)" : "rgba(255, 255, 255, 0.05)",
                    border: userDropdownOpen ? "1.5px solid var(--accent-purple-light)" : "1px solid var(--border)",
                    color: "var(--text-primary)",
                    fontSize: "0.85rem",
                    fontWeight: 600,
                    cursor: "pointer",
                    transition: "all 0.2s ease"
                  }}
                >
                  <div
                    style={{
                      width: "26px",
                      height: "26px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #8b5cf6, #3b82f6)",
                      display: "grid",
                      placeItems: "center",
                      color: "#fff",
                      fontSize: "0.8rem",
                      fontWeight: 800,
                      overflow: "hidden"
                    }}
                  >
                    {user.avatar ? (
                      <img src={user.avatar} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : (
                      user.name ? user.name[0].toUpperCase() : <User size={14} />
                    )}
                  </div>
                  <span className="profile-name" style={{ maxWidth: "80px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#fff" }}>
                    {user.name ? user.name.split(" ")[0] : user.phone ? user.phone.slice(-4) : "User"}
                  </span>
                  <ChevronDown
                    size={14}
                    style={{
                      transform: userDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                      color: "var(--text-muted)"
                    }}
                  />
                </button>

                {/* Profile Dropdown: Track Orders, Logout */}
                {userDropdownOpen && (
                  <div
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "100%",
                      minWidth: "210px",
                      background: "rgba(15, 20, 36, 0.98)",
                      backdropFilter: "blur(24px)",
                      border: "1px solid rgba(139, 92, 246, 0.35)",
                      boxShadow: "0 16px 40px rgba(0,0,0,0.6), 0 0 25px rgba(139, 92, 246, 0.2)",
                      borderRadius: "14px",
                      padding: "0.6rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                      zIndex: 150,
                      animation: "fadeInDown 0.16s ease"
                    }}
                  >
                    {/* User summary header */}
                    <div style={{ padding: "0.4rem 0.75rem 0.6rem", borderBottom: "1px solid rgba(255, 255, 255, 0.08)", marginBottom: "4px" }}>
                      <div style={{ fontSize: "0.88rem", fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {user.name || "Customer"}
                      </div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                        {user.phone}
                      </div>
                    </div>

                    {/* 1. Track Orders */}
                    <Link
                      to="/orders"
                      onClick={() => setUserDropdownOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "0.6rem 0.75rem",
                        borderRadius: "8px",
                        color: "var(--text-secondary)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        textDecoration: "none",
                        transition: "all 0.15s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "#38bdf8";
                        e.currentTarget.style.background = "rgba(6, 182, 212, 0.12)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = "var(--text-secondary)";
                        e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <Package size={16} />
                      <span>Track Orders</span>
                    </Link>

                    {/* 2. My Account Setting */}
                    <Link
                      to="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "0.6rem 0.75rem",
                        borderRadius: "8px",
                        color: "var(--text-secondary)",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        textDecoration: "none",
                        transition: "all 0.15s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.color = "#a78bfa";
                        e.currentTarget.style.background = "rgba(139, 92, 246, 0.15)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.color = "var(--text-secondary)";
                        e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <Settings size={16} />
                      <span>Account Settings</span>
                    </Link>

                    <div style={{ height: "1px", background: "rgba(255, 255, 255, 0.08)", margin: "4px 0" }} />

                    {/* 3. Logout */}
                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        setShowLogoutConfirm(true);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "10px",
                        padding: "0.6rem 0.75rem",
                        borderRadius: "8px",
                        color: "#fb7185",
                        background: "transparent",
                        border: "none",
                        fontSize: "0.85rem",
                        fontWeight: 600,
                        cursor: "pointer",
                        width: "100%",
                        textAlign: "left",
                        transition: "all 0.15s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = "rgba(244, 63, 94, 0.12)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = "transparent";
                      }}
                    >
                      <LogOut size={16} />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="nav-login-btn"
                onClick={(e) => {
                  if (isLoginPage) {
                    e.preventDefault();
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0.45rem 0.85rem",
                  borderRadius: "10px",
                  background: isLoginPage ? "rgba(139, 92, 246, 0.25)" : "linear-gradient(135deg, #8b5cf6 0%, #6366f1 100%)",
                  color: isLoginPage ? "#c4b5fd" : "#fff",
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  textDecoration: "none",
                  boxShadow: isLoginPage ? "none" : "0 0 15px rgba(139, 92, 246, 0.35)",
                  border: isLoginPage ? "1px solid rgba(139, 92, 246, 0.4)" : "none",
                  cursor: isLoginPage ? "default" : "pointer",
                  opacity: isLoginPage ? 0.75 : 1,
                  pointerEvents: isLoginPage ? "none" : "auto"
                }}
                aria-disabled={isLoginPage}
              >
                <LogIn size={15} />
                <span>Login</span>
              </Link>
            )}

            {/* Mobile Menu Toggle */}
            <button
              ref={mobileToggleRef}
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="mobile-toggle-btn"
              style={{
                padding: "8px",
                color: "#fff",
                display: "none",
                background: "transparent",
                border: "none",
                cursor: "pointer"
              }}
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu with Expandable Subcategories */}
        {mobileMenuOpen && (
          <div
            ref={mobileMenuRef}
            style={{
              background: "rgba(15, 20, 36, 0.98)",
              borderTop: "1px solid var(--border)",
              padding: "1.25rem 1.25rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
              maxHeight: "calc(100vh - 80px)",
              overflowY: "auto",
              position: "relative",
              zIndex: 100
            }}
          >
            {!isShopOrSearchPage && (
              <form onSubmit={handleSearchSubmit} style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    padding: searchQuery ? "0.65rem 2.2rem 0.65rem 2.4rem" : "0.65rem 1rem 0.65rem 2.4rem",
                    borderRadius: "8px",
                    background: "rgba(255, 255, 255, 0.06)",
                    border: "1px solid var(--border)",
                    color: "#fff"
                  }}
                />
                <Search size={16} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    style={{
                      position: "absolute",
                      right: "10px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "rgba(255, 255, 255, 0.12)",
                      border: "none",
                      borderRadius: "50%",
                      width: "22px",
                      height: "22px",
                      display: "grid",
                      placeItems: "center",
                      color: "#cbd5e1",
                      cursor: "pointer",
                      padding: 0
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </form>
            )}

            <div style={{ fontWeight: 700, color: "#a78bfa", fontSize: "0.85rem", textTransform: "uppercase", letterSpacing: "1px" }}>
              Categories
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", paddingLeft: "0.5rem" }}>
              {navCategories.map((cat) => {
                const hasSubs = cat.subCategories && cat.subCategories.length > 0;
                const isExpanded = mobileExpandedCat === cat.id;

                return (
                  <div key={cat.id} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <Link
                        to={`/shop?category=${cat.id}`}
                        onClick={() => setMobileMenuOpen(false)}
                        style={{ color: "var(--text-secondary)", fontSize: "0.92rem", textDecoration: "none", display: "flex", alignItems: "center", gap: "8px" }}
                      >
                        {cat.name}
                      </Link>
                      {hasSubs && (
                        <button
                          type="button"
                          onClick={() => setMobileExpandedCat(isExpanded ? null : cat.id)}
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "var(--text-muted)",
                            padding: "4px 8px",
                            cursor: "pointer"
                          }}
                        >
                          <ChevronDown
                            size={16}
                            style={{
                              transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                              transition: "transform 0.2s ease"
                            }}
                          />
                        </button>
                      )}
                    </div>

                    {/* Mobile Sub-categories List */}
                    {hasSubs && isExpanded && (
                      <div style={{ paddingLeft: "1.75rem", display: "flex", flexDirection: "column", gap: "6px", marginTop: "2px" }}>
                        {cat.subCategories.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/shop?category=${cat.id}&sub=${sub.id}`}
                            onClick={() => setMobileMenuOpen(false)}
                            style={{ color: "var(--text-muted)", fontSize: "0.82rem", textDecoration: "none" }}
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ height: "1px", background: "rgba(255,255,255,0.08)", margin: "0.25rem 0" }} />

            {user ? (
              <>
                <NavLink to="/orders" onClick={() => setMobileMenuOpen(false)} style={{ color: "#fff", padding: "0.25rem 0", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
                  <Package size={18} /> Track Order
                </NavLink>
                <NavLink to="/profile" onClick={() => setMobileMenuOpen(false)} style={{ color: "#fff", padding: "0.25rem 0", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px", textDecoration: "none" }}>
                  <User size={18} /> Account Setting
                </NavLink>
              </>
            ) : (
              <NavLink
                to="/login"
                onClick={(e) => {
                  if (isLoginPage) {
                    e.preventDefault();
                  }
                  setMobileMenuOpen(false);
                }}
                style={{
                  color: isLoginPage ? "var(--text-muted)" : "#a78bfa",
                  padding: "0.25rem 0",
                  fontWeight: 700,
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  textDecoration: "none",
                  cursor: isLoginPage ? "default" : "pointer",
                  pointerEvents: isLoginPage ? "none" : "auto"
                }}
                aria-disabled={isLoginPage}
              >
                <LogIn size={18} /> Login
              </NavLink>
            )}
          </div>
        )}
      </header>
      </div>

      {/* Spacer for fixed top bar */}
      <div style={{ height: isScrolled ? "94px" : "104px" }} />

      {/* Backdrop overlay for mobile menu */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(0, 0, 0, 0.55)",
            backdropFilter: "blur(3px)",
            WebkitBackdropFilter: "blur(3px)",
            zIndex: 40
          }}
        />
      )}

      <style>{`
        @media (max-width: 1120px) {
          .desktop-nav, .desktop-search {
            display: none !important;
          }
          .mobile-toggle-btn {
            display: block !important;
          }
          .profile-name {
            display: none !important;
          }
        }
        @media (max-width: 480px) {
          .promo-top-bar {
            font-size: 0.72rem !important;
            padding: 0.22rem 0.5rem !important;
            line-height: 1.25 !important;
            gap: 3px 6px !important;
          }
          .nav-inner {
            padding: 0 0.75rem !important;
            gap: 0.4rem !important;
          }
          .nav-brand-link {
            gap: 7px !important;
          }
          .nav-brand-icon {
            width: 34px !important;
            height: 34px !important;
            font-size: 1rem !important;
            border-radius: 9px !important;
          }
          .nav-brand-title {
            font-size: 1.08rem !important;
          }
          .nav-brand-tagline {
            font-size: 0.56rem !important;
            letter-spacing: 0.6px !important;
          }
          .nav-actions {
            gap: 0.4rem !important;
          }
          .nav-icon-btn {
            width: 34px !important;
            height: 34px !important;
            border-radius: 9px !important;
          }
          .nav-profile-trigger {
            padding: 0.3rem 0.45rem !important;
            gap: 4px !important;
          }
          .nav-login-btn {
            padding: 0.38rem 0.6rem !important;
            font-size: 0.78rem !important;
            gap: 4px !important;
          }
          .mobile-toggle-btn {
            padding: 4px !important;
          }
        }
      `}</style>
      <LogoutConfirmModal
        isOpen={showLogoutConfirm}
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          logout();
        }}
      />
    </>
  );
}
