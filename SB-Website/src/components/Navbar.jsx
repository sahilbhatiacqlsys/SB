// src/components/Navbar.jsx
import React, { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { CATEGORIES } from "../data/storeData";
import { ShoppingBag, Heart, User, Search, Menu, X, Zap, LogIn, LogOut, ChevronDown } from "lucide-react";

export default function Navbar() {
  const { cart, wishlist, user, logout } = useStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null); // category id currently hovered/opened
  const [mobileExpandedCat, setMobileExpandedCat] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const isShopPage = location.pathname === "/shop";
  const dropdownTimeoutRef = useRef(null);

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Read current query params to highlight active category / subcategory
  const searchParams = new URLSearchParams(location.search);
  const activeCatParam = searchParams.get("category");
  const activeSubParam = searchParams.get("sub");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      setMobileMenuOpen(false);
      setOpenDropdown(null);
    }
  };

  const handleClearSearch = () => {
    setSearchQuery("");
  };

  const handleMouseEnter = (catId) => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    setOpenDropdown(catId);
  };

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setOpenDropdown(null);
    }, 150);
  };

  // Filter out the 'all' pseudo category for the top nav item list so main categories stand out
  const mainCategories = CATEGORIES.filter((cat) => cat.id !== "all");

  return (
    <>
      {/* Top 3D Announcement Bar */}
      <div
        className="announcement-bar-3d"
        style={{
          fontSize: "0.85rem",
          fontWeight: 900,
          textTransform: "uppercase",
          letterSpacing: "0.5px",
          textAlign: "center",
          padding: "0.55rem 1rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "10px",
          position: "relative",
          zIndex: 60,
        }}
      >
        <Zap size={16} fill="#0f172a" color="#0f172a" />
        <span>LIMITED DROP // USE CODE: <strong>CYBER25</strong> FOR 25% OFF EVERYTHING</span>
        <Link
          to="/shop"
          style={{
            marginLeft: "10px",
            textDecoration: "none",
            fontWeight: 900,
            background: "#0f172a",
            color: "#fff",
            padding: "3px 10px",
            borderRadius: "6px",
            boxShadow: "0 2px 0 rgba(255,255,255,0.4), 0 3px 6px rgba(0,0,0,0.2)",
            fontSize: "0.78rem",
            transition: "all 0.15s ease",
          }}
        >
          GRAB NOW →
        </Link>
      </div>

      {/* Main 3D Navigation Bar */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
          borderBottom: "2px solid rgba(15, 23, 42, 0.8)",
          boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
          padding: "0.75rem 1.25rem",
        }}
      >
        <div
          style={{
            maxWidth: "1380px",
            margin: "0 auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1.25rem",
          }}
        >
          {/* Logo / Brand with 3D Embossed Badge */}
          <Link
            to="/"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontWeight: 900,
              fontSize: "1.45rem",
              textTransform: "uppercase",
              letterSpacing: "-0.5px",
              color: "#ffffff",
              textShadow: "0 1px 2px rgba(0,0,0,0.3)",
              background: "linear-gradient(145deg, #0284c7, #0369a1)",
              padding: "5px 14px",
              borderRadius: "8px",
              border: "2px solid #0f172a",
              boxShadow: "0 4px 0 #0f172a, 0 6px 12px rgba(2, 132, 199, 0.25)",
              transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
              flexShrink: 0,
            }}
          >
            <span>LS STORE</span>
          </Link>

          {/* Top Category Nav with Dropdown Subcategories (Replaces Shop All) */}
          <nav
            style={{
              display: "none",
              alignItems: "center",
              gap: "8px",
            }}
            className="md-flex"
          >
            {mainCategories.map((cat) => {
              const isCatActive = isShopPage && activeCatParam === cat.id;
              const hasSubs = cat.subCategories && cat.subCategories.length > 0;
              const isDropdownOpen = openDropdown === cat.id;

              return (
                <div
                  key={cat.id}
                  style={{ position: "relative" }}
                  onMouseEnter={() => handleMouseEnter(cat.id)}
                  onMouseLeave={handleMouseLeave}
                >
                  <Link
                    to={`/shop?category=${cat.id}`}
                    className={`spatial-pill ${isCatActive ? "active" : ""}`}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "0.5rem 0.9rem",
                      fontSize: "0.85rem",
                      fontWeight: 800,
                      textTransform: "uppercase",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                    onClick={() => setOpenDropdown(null)}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                    {hasSubs && (
                      <ChevronDown
                        size={14}
                        strokeWidth={2.8}
                        style={{
                          transform: isDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.18s ease",
                        }}
                      />
                    )}
                  </Link>

                  {/* 3D Dropdown Menu for Subcategories */}
                  {hasSubs && isDropdownOpen && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        left: 0,
                        minWidth: "220px",
                        background: "#ffffff",
                        border: "2px solid #0f172a",
                        boxShadow: "0 8px 0 #0f172a, 0 12px 24px rgba(15, 23, 42, 0.15)",
                        borderRadius: "8px",
                        padding: "8px",
                        zIndex: 100,
                        display: "flex",
                        flexDirection: "column",
                        gap: "4px",
                        animation: "fadeInDropdown 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    >
                      {/* View All in this Category Link */}
                      <Link
                        to={`/shop?category=${cat.id}`}
                        onClick={() => setOpenDropdown(null)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "8px 12px",
                          borderRadius: "6px",
                          textDecoration: "none",
                          fontSize: "0.78rem",
                          fontWeight: 900,
                          textTransform: "uppercase",
                          color: "#0f172a",
                          background: "#f1f5f9",
                          borderBottom: "1.5px solid #e2e8f0",
                          marginBottom: "4px",
                        }}
                      >
                        <span>All {cat.name}</span>
                        <span style={{ fontSize: "0.85rem" }}>→</span>
                      </Link>

                      {/* Subcategory Links */}
                      {cat.subCategories.map((sub) => {
                        const isSubActive =
                          isShopPage && activeCatParam === cat.id && activeSubParam === sub.id;

                        return (
                          <Link
                            key={sub.id}
                            to={`/shop?category=${cat.id}&sub=${sub.id}`}
                            onClick={() => setOpenDropdown(null)}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "8px 12px",
                              borderRadius: "6px",
                              textDecoration: "none",
                              fontSize: "0.82rem",
                              fontWeight: 700,
                              color: isSubActive ? "#ffffff" : "#1e293b",
                              background: isSubActive
                                ? "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)"
                                : "transparent",
                              transition: "all 0.12s ease",
                            }}
                            onMouseEnter={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = "#f8fafc";
                                e.currentTarget.style.color = "#0284c7";
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSubActive) {
                                e.currentTarget.style.background = "transparent";
                                e.currentTarget.style.color = "#1e293b";
                              }
                            }}
                          >
                            <span
                              style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                background: isSubActive ? "#38bdf8" : "#94a3b8",
                              }}
                            />
                            <span>{sub.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Track Orders Link */}
            <NavLink
              to="/orders"
              className={({ isActive }) => `spatial-pill ${isActive ? "active" : ""}`}
              style={{
                padding: "0.5rem 0.9rem",
                fontSize: "0.85rem",
                fontWeight: 800,
                textTransform: "uppercase",
                whiteSpace: "nowrap",
              }}
            >
              Track Orders
            </NavLink>
          </nav>

          {/* Brutalist Hard Search Input (Hidden on /shop page where dedicated shop search exists) */}
          {!isShopPage && (
            <form
              onSubmit={handleSearchSubmit}
              style={{
                display: "none",
                alignItems: "center",
                position: "relative",
                flex: 1,
                maxWidth: "240px",
              }}
              className="lg-flex"
            >
              <Search
                size={16}
                style={{
                  position: "absolute",
                  left: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "#64748b",
                  pointerEvents: "none",
                  zIndex: 10,
                }}
              />
              <input
                type="text"
                placeholder="SEARCH GEAR..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="nav-search-input"
                style={{
                  width: "100%",
                  borderRadius: "6px",
                  background: "#f8fafc",
                  border: "2px solid #0f172a",
                  boxShadow: "0 2px 0 #0f172a",
                  color: "#0f172a",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  outline: "none",
                  textTransform: "uppercase",
                  padding: "0.5rem 2rem 0.5rem 2.2rem",
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#000000",
                    zIndex: 10,
                  }}
                  title="Clear search"
                >
                  <X size={15} strokeWidth={3} />
                </button>
              )}
            </form>
          )}

          {/* Action Buttons */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
            {/* Wishlist / Favorites */}
            <Link
              to="/wishlist"
              className="spatial-pill"
              style={{
                padding: "0.5rem",
                width: "42px",
                height: "42px",
                justifyContent: "center",
                position: "relative",
                background: "var(--brutal-pink)",
              }}
              title="Saved Favorites (Wishlist)"
            >
              <Heart size={19} color="#000" fill={wishlist.length > 0 ? "#000" : "none"} />
              {wishlist.length > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: "-6px",
                    right: "-6px",
                    background: "#0f172a",
                    color: "#fff",
                    fontSize: "0.72rem",
                    fontWeight: 900,
                    width: "20px",
                    height: "20px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1.5px solid #fff",
                  }}
                >
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Shopping Cart Button */}
            <Link
              to="/cart"
              className="spatial-pill"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "0.5rem 0.85rem",
                fontSize: "0.85rem",
                background: "var(--brutal-pink)",
              }}
              title="Cart Items"
            >
              <ShoppingBag size={18} />
              <span style={{ fontWeight: 900 }}>[{totalCartCount}]</span>
            </Link>

            {/* User Profile or Direct Login with Mobile */}
            {user ? (
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <Link
                  to="/profile"
                  className="spatial-pill"
                  style={{
                    padding: "0.5rem 0.85rem",
                    fontSize: "0.85rem",
                    background: "var(--brutal-yellow)",
                  }}
                  title="My Profile"
                >
                  <User size={18} />
                  <span className="md-flex" style={{ display: "none" }}>
                    {user.name.split(" ")[0]}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="spatial-pill"
                  style={{
                    padding: "0.5rem",
                    width: "42px",
                    height: "42px",
                    justifyContent: "center",
                    color: "#b91c1c",
                  }}
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="spatial-pill"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "0.5rem 0.9rem",
                  fontSize: "0.85rem",
                  background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                  color: "#ffffff",
                  borderColor: "#0f172a",
                }}
              >
                <LogIn size={16} />
                <span style={{ fontWeight: 900 }}>LOGIN</span>
              </Link>
            )}

            {/* Mobile Menu Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="spatial-pill md-hide"
              style={{
                padding: "0.5rem",
                width: "42px",
                height: "42px",
                justifyContent: "center",
              }}
              title="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div
            style={{
              maxWidth: "1380px",
              margin: "1rem auto 0",
              padding: "1.25rem",
              background: "#fff",
              border: "2px solid #0f172a",
              boxShadow: "0 6px 0 #0f172a",
              borderRadius: "8px",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            <form onSubmit={handleSearchSubmit} style={{ position: "relative" }}>
              <input
                type="text"
                placeholder="SEARCH GEAR..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.6rem 2.2rem 0.6rem 1rem",
                  border: "2px solid #0f172a",
                  borderRadius: "6px",
                  fontWeight: 800,
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: "2px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#000000",
                  }}
                  title="Clear search"
                >
                  <X size={16} strokeWidth={3} />
                </button>
              )}
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 900,
                  color: "#64748b",
                  textTransform: "uppercase",
                  padding: "0.25rem 0.5rem",
                }}
              >
                CATEGORIES
              </div>

              {mainCategories.map((cat) => {
                const hasSubs = cat.subCategories && cat.subCategories.length > 0;
                const isExpanded = mobileExpandedCat === cat.id;

                return (
                  <div key={cat.id} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <div style={{ display: "flex", gap: "6px" }}>
                      <Link
                        to={`/shop?category=${cat.id}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="spatial-pill"
                        style={{ flex: 1, justifyContent: "flex-start", gap: "8px" }}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.name}</span>
                      </Link>
                      {hasSubs && (
                        <button
                          type="button"
                          onClick={() => setMobileExpandedCat(isExpanded ? null : cat.id)}
                          className="spatial-pill"
                          style={{ width: "42px", justifyContent: "center" }}
                        >
                          <ChevronDown
                            size={16}
                            style={{
                              transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                              transition: "transform 0.15s ease",
                            }}
                          />
                        </button>
                      )}
                    </div>

                    {/* Subcategories list in mobile */}
                    {hasSubs && isExpanded && (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                          paddingLeft: "1.5rem",
                          borderLeft: "2px dashed #cbd5e1",
                          marginLeft: "1rem",
                          marginVertical: "4px",
                        }}
                      >
                        {cat.subCategories.map((sub) => (
                          <Link
                            key={sub.id}
                            to={`/shop?category=${cat.id}&sub=${sub.id}`}
                            onClick={() => setMobileMenuOpen(false)}
                            style={{
                              padding: "6px 10px",
                              fontSize: "0.82rem",
                              fontWeight: 700,
                              textDecoration: "none",
                              color: "#334155",
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <span style={{ width: "4px", height: "4px", borderRadius: "50%", background: "#0284c7" }} />
                            <span>{sub.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 900,
                  color: "#64748b",
                  textTransform: "uppercase",
                  padding: "0.5rem 0.5rem 0.25rem",
                }}
              >
                ACCOUNT &amp; ORDERS
              </div>

              <Link
                to="/orders"
                onClick={() => setMobileMenuOpen(false)}
                className="spatial-pill"
                style={{ justifyContent: "flex-start" }}
              >
                Track Orders
              </Link>

              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="spatial-pill"
                    style={{ justifyContent: "flex-start", background: "var(--brutal-yellow)" }}
                  >
                    My Profile ({user.name})
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setMobileMenuOpen(false);
                    }}
                    className="spatial-pill"
                    style={{ justifyContent: "flex-start", color: "#b91c1c" }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="spatial-pill"
                  style={{
                    justifyContent: "flex-start",
                    background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
                    color: "#fff",
                  }}
                >
                  <LogIn size={16} /> Login with Mobile
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Responsive helper styles & Dropdown animation */}
      <style>{`
        @keyframes fadeInDropdown {
          from {
            opacity: 0;
            transform: translateY(-6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @media (min-width: 768px) {
          .md-flex { display: flex !important; }
          .md-hide { display: none !important; }
        }
        @media (min-width: 1024px) {
          .lg-flex { display: flex !important; }
        }
      `}</style>
    </>
  );
}
