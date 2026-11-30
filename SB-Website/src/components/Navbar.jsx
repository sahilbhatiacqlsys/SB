// src/components/Navbar.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/storeData";
import { ShoppingBag, Heart, User, Search, Package, Menu, X, Sparkles, ChevronDown, LogIn, LogOut, Settings } from "lucide-react";

export default function Navbar() {
  const { cart, wishlist, user, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeDropdown, setActiveDropdown] = useState(null); // id of the category currently hovered/clicked
  const [mobileExpandedCat, setMobileExpandedCat] = useState(null);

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
      {/* Top Notification Bar for Store Promotions */}
      <div
        className="promo-top-bar"
        style={{
          background: "linear-gradient(90deg, #7c3aed 0%, #2563eb 50%, #06b6d4 100%)",
          color: "#fff",
          fontSize: "0.78rem",
          fontWeight: 600,
          textAlign: "center",
          padding: "0.28rem 0.75rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexWrap: "wrap",
          gap: "4px 8px",
          position: "relative",
          zIndex: 60,
          letterSpacing: "0.2px",
          lineHeight: 1.3
        }}
      >
        <Sparkles size={13} className="animate-spin-slow" />
        <span>Festive Sale! Use code <strong>CYBER25</strong> for 25% OFF.</span>
        <Link
          to="/shop"
          style={{
            marginLeft: "4px",
            textDecoration: "underline",
            fontWeight: 800,
            color: "#ffedd5"
          }}
        >
          Explore →
        </Link>
      </div>

      {/* Main Glassmorphic Navigation Bar */}
      <header
        style={{
          position: "sticky",
          top: 0,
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
                      <span>{cat.icon}</span>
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
                        top: "calc(100% + 4px)",
                        left: 0,
                        minWidth: "230px",
                        background: "rgba(15, 20, 36, 0.98)",
                        backdropFilter: "blur(24px)",
                        border: "1px solid rgba(139, 92, 246, 0.35)",
                        boxShadow: "0 16px 40px rgba(0,0,0,0.6), 0 0 25px rgba(139, 92, 246, 0.2)",
                        borderRadius: "14px",
                        padding: "0.55rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "3px",
                        zIndex: 100,
                        animation: "fadeInDown 0.16s ease"
                      }}
                    >
                      <Link
                        to={`/shop?category=${cat.id}`}
                        onClick={() => setActiveDropdown(null)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0.5rem 0.8rem",
                          borderRadius: "6px",
                          color: "#fff",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          background: "rgba(139, 92, 246, 0.15)",
                          textDecoration: "none",
                          marginBottom: "4px"
                        }}
                      >
                        <span>All {cat.name}</span>
                        <span style={{ fontSize: "0.75rem", color: "#a78bfa" }}>→</span>
                      </Link>

                      {cat.subCategories.map((sub) => (
                        <Link
                          key={sub.id}
                          to={`/shop?category=${cat.id}&sub=${sub.id}`}
                          onClick={() => setActiveDropdown(null)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "0.5rem 0.8rem",
                            borderRadius: "6px",
                            color: "var(--text-secondary)",
                            fontSize: "0.82rem",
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
                          <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#a78bfa" }} />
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
                style={{ position: "relative" }}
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
                      top: "calc(100% + 4px)",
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
                        logout();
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
                        <span>{cat.icon}</span> {cat.name}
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
                            • {sub.name}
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
    </>
  );
}
