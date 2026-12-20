// src/pages/ShopPage.jsx
import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../data/storeData";
import { Search, ArrowUpDown, X, ChevronDown } from "lucide-react";
import Pagination, { usePagination } from "../components/Pagination";

export default function ShopPage() {
  const { products, categories: CATEGORIES } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get("category") || "all";
  const activeSubCategory = searchParams.get("sub") || "";
  const searchParam = searchParams.get("search") || "";

  // The bottom search box reflects what is currently filtered
  const [searchQuery, setSearchQuery] = useState(searchParam);
  const [sortBy, setSortBy] = useState("popular"); // 'popular', 'price-low', 'price-high', 'rating'
  const [maxPrice, setMaxPrice] = useState(50000);
  const [hoveredShopCat, setHoveredShopCat] = useState(null);
  const hoverTimeoutRef = React.useRef(null);

  // When URL searchParam changes (e.g. from top navbar search), sync to bottom search box
  useEffect(() => {
    setSearchQuery(searchParam);
  }, [searchParam]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Main Category filter
      if (activeCategory !== "all") {
        const matchesCategory =
          p.categorySlug === activeCategory ||
          p.category.toLowerCase().includes(activeCategory.toLowerCase());
        if (!matchesCategory) return false;
      }

      // Sub Category filter
      if (activeSubCategory) {
        const matchesSub =
          p.subCategorySlug === activeSubCategory ||
          p.subCategory === activeSubCategory ||
          (p.subCategory && p.subCategory.toLowerCase().replace(/[^a-z0-9]+/g, "-") === activeSubCategory);
        if (!matchesSub) return false;
      }

      // Bottom Search filter
      const q = searchQuery.toLowerCase().trim();
      if (q) {
        const matchesName = p.name.toLowerCase().includes(q);
        const matchesCat = p.category.toLowerCase().includes(q);
        const matchesSub = (p.subCategory || "").toLowerCase().includes(q);
        const matchesDesc = (p.description || "").toLowerCase().includes(q);
        if (!matchesName && !matchesCat && !matchesSub && !matchesDesc) return false;
      }

      // Price filter
      if (p.price > maxPrice) return false;

      return true;
    }).sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      if (sortBy === "rating") return b.rating - a.rating;
      return b.reviewsCount - a.reviewsCount; // popular
    });
  }, [products, activeCategory, activeSubCategory, searchQuery, maxPrice, sortBy]);

  const handleCategoryClick = (catId) => {
    if (catId === "all") {
      searchParams.delete("category");
      searchParams.delete("sub");
    } else {
      searchParams.set("category", catId);
      searchParams.delete("sub");
    }
    setSearchParams(searchParams);
  };

  const shopPagination = usePagination(filteredProducts, 10);

  const handleSubCategoryClick = (subId) => {
    if (activeSubCategory === subId) {
      searchParams.delete("sub");
    } else {
      searchParams.set("sub", subId);
    }
    setSearchParams(searchParams);
  };

  const handleClearBottomSearch = () => {
    setSearchQuery("");
    if (searchParams.has("search")) {
      searchParams.delete("search");
      setSearchParams(searchParams);
    }
  };

  const currentCategoryObj = CATEGORIES.find((c) => c.id === activeCategory);

  return (
    <div className="animate-fade-in page-wrap" style={{ paddingBottom: "4rem" }}>
      {/* Page Title & Breadcrumb */}
      <div style={{ marginBottom: "2rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "0.4rem" }}>
          <span>Shop</span>
          <span>/</span>
          <span style={{ color: "#a78bfa" }}>{currentCategoryObj ? currentCategoryObj.name : "All Products"}</span>
          {activeSubCategory && (
            <>
              <span>/</span>
              <span style={{ color: "#38bdf8", textTransform: "capitalize" }}>{activeSubCategory}</span>
            </>
          )}
        </div>
        <h1 style={{ fontSize: "2.5rem", color: "#fff", marginBottom: "0.4rem" }}>
          {currentCategoryObj && currentCategoryObj.id !== "all" ? currentCategoryObj.name : "All Products"}
        </h1>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", color: "var(--text-muted)", fontSize: "0.95rem" }}>
          <span>Showing {filteredProducts.length} items verified in stock.</span>
          {searchQuery && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "3px 10px",
                borderRadius: "20px",
                background: "rgba(139, 92, 246, 0.2)",
                border: "1px solid rgba(139, 92, 246, 0.4)",
                color: "#e2e8f0",
                fontSize: "0.86rem"
              }}
            >
              <span>Search query: <strong style={{ color: "#a78bfa" }}>"{searchQuery}"</strong></span>
              <button
                type="button"
                onClick={handleClearBottomSearch}
                style={{
                  background: "rgba(255, 255, 255, 0.15)",
                  border: "none",
                  borderRadius: "50%",
                  width: "18px",
                  height: "18px",
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  cursor: "pointer",
                  padding: 0
                }}
                title="Remove search query"
              >
                <X size={11} strokeWidth={3} />
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Filter and Controls Toolbar (Bottom Search Box Section) */}
      <div
        className="glass-panel"
        style={{
          borderRadius: "18px",
          padding: "1.25rem 1.5rem",
          marginBottom: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.2rem"
        }}
      >
        {/* Top row of Toolbar: Category Pills */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)", fontWeight: 700, marginRight: "4px" }}>
              CATEGORIES:
            </span>
            {CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              const hasSubs = cat.subCategories && cat.subCategories.length > 0;
              const isHovered = hoveredShopCat === cat.id;

              return (
                <div
                  key={cat.id}
                  style={{ position: "relative" }}
                  onMouseEnter={() => {
                    if (hasSubs) {
                      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
                      setHoveredShopCat(cat.id);
                    }
                  }}
                  onMouseLeave={() => {
                    if (hasSubs) {
                      hoverTimeoutRef.current = setTimeout(() => {
                        setHoveredShopCat(null);
                      }, 200);
                    }
                  }}
                >
                  <button
                    type="button"
                    onClick={() => handleCategoryClick(cat.id)}
                    style={{
                      padding: hasSubs ? "0.45rem 0.65rem 0.45rem 0.95rem" : "0.45rem 0.95rem",
                      borderRadius: "var(--radius-full)",
                      background: isSelected ? "var(--accent-purple)" : isHovered ? "rgba(139, 92, 246, 0.2)" : "rgba(255, 255, 255, 0.05)",
                      border: isSelected ? "1.5px solid var(--accent-purple-light)" : isHovered ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid var(--border)",
                      color: isSelected ? "#fff" : isHovered ? "#c4b5fd" : "var(--text-secondary)",
                      fontSize: "0.84rem",
                      fontWeight: 600,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      transition: "all 0.2s ease"
                    }}
                  >
                    <span>{cat.name}</span>
                    {hasSubs && (
                      <ChevronDown
                        size={13}
                        style={{
                          transform: isHovered ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 0.2s ease",
                          opacity: 0.8
                        }}
                      />
                    )}
                  </button>

                  {/* Dropdown Menu on Hover */}
                  {hasSubs && isHovered && (
                    <div
                      style={{
                        position: "absolute",
                        top: "calc(100% + 6px)",
                        left: 0,
                        minWidth: "220px",
                        background: "rgba(15, 20, 36, 0.98)",
                        backdropFilter: "blur(20px)",
                        border: "1px solid rgba(139, 92, 246, 0.35)",
                        boxShadow: "0 16px 40px rgba(0,0,0,0.6), 0 0 25px rgba(139, 92, 246, 0.25)",
                        borderRadius: "14px",
                        padding: "0.5rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: "3px",
                        zIndex: 100,
                        animation: "fadeInDown 0.15s ease"
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          handleCategoryClick(cat.id);
                          setHoveredShopCat(null);
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "0.5rem 0.75rem",
                          borderRadius: "8px",
                          color: "#fff",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                          background: "rgba(139, 92, 246, 0.15)",
                          border: "none",
                          cursor: "pointer",
                          textAlign: "left",
                          marginBottom: "3px"
                        }}
                      >
                        <span>All {cat.name}</span>
                        <span style={{ fontSize: "0.75rem", color: "#a78bfa" }}>→</span>
                      </button>

                      {cat.subCategories.map((sub) => {
                        const isSubSelected = activeCategory === cat.id && activeSubCategory === sub.id;
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              searchParams.set("category", cat.id);
                              searchParams.set("sub", sub.id);
                              setSearchParams(searchParams);
                              setHoveredShopCat(null);
                            }}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              padding: "0.5rem 0.75rem",
                              borderRadius: "6px",
                              color: isSubSelected ? "#38bdf8" : "var(--text-secondary)",
                              background: isSubSelected ? "rgba(6, 182, 212, 0.15)" : "transparent",
                              border: "none",
                              fontSize: "0.82rem",
                              fontWeight: 600,
                              cursor: "pointer",
                              textAlign: "left",
                              transition: "all 0.15s ease"
                            }}
                            onMouseEnter={(e) => {
                              if (!isSubSelected) {
                                e.currentTarget.style.color = "#38bdf8";
                                e.currentTarget.style.background = "rgba(6, 182, 212, 0.12)";
                              }
                            }}
                            onMouseLeave={(e) => {
                              if (!isSubSelected) {
                                e.currentTarget.style.color = "var(--text-secondary)";
                                e.currentTarget.style.background = "transparent";
                              }
                            }}
                          >
                            <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: isSubSelected ? "#38bdf8" : "#a78bfa" }} />
                            <span>{sub.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Second row of Toolbar: Perfectly Aligned Search Bar + Sort & Results Counter */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
            paddingTop: "1rem",
            borderTop: "1px solid rgba(255, 255, 255, 0.06)"
          }}
        >
          {/* Left: Bottom Search Box (Compact & Sleek) */}
          <div className="shop-search-box" style={{ position: "relative", flex: "1 1 240px", maxWidth: "340px", minWidth: "0" }}>
            <input
              type="text"
              placeholder="Search in results..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                height: "36px",
                padding: searchQuery ? "0.45rem 2.2rem 0.45rem 2.25rem" : "0.45rem 1rem 0.45rem 2.25rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.06)",
                border: "1px solid rgba(139, 92, 246, 0.35)",
                color: "#fff",
                fontSize: "0.85rem",
                outline: "none",
                transition: "all 0.2s ease",
                boxShadow: "0 2px 6px rgba(0,0,0,0.18)"
              }}
              onFocus={(e) => {
                e.target.style.borderColor = "var(--accent-purple-light)";
                e.target.style.background = "rgba(255, 255, 255, 0.1)";
                e.target.style.boxShadow = "0 0 10px rgba(139, 92, 246, 0.25)";
              }}
              onBlur={(e) => {
                e.target.style.borderColor = "rgba(139, 92, 246, 0.35)";
                e.target.style.background = "rgba(255, 255, 255, 0.06)";
                e.target.style.boxShadow = "0 2px 6px rgba(0,0,0,0.18)";
              }}
            />
            <Search
              size={15}
              style={{
                position: "absolute",
                left: "10px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--accent-purple-light)",
                pointerEvents: "none"
              }}
            />
            {/* Cross (X) button for bottom search */}
            {searchQuery && (
              <button
                type="button"
                onClick={handleClearBottomSearch}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "rgba(255, 255, 255, 0.2)",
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
                <X size={11} strokeWidth={3} />
              </button>
            )}
          </div>

          {/* Right: Products Count + Sort Dropdown */}
          <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
              Showing <strong style={{ color: "#fff" }}>{filteredProducts.length}</strong> items
            </span>

            {/* Sort Dropdown */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)", display: "flex", alignItems: "center", gap: "5px" }}>
                <ArrowUpDown size={14} color="#a78bfa" /> Sort By:
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                style={{
                  height: "42px",
                  padding: "0.5rem 0.95rem",
                  borderRadius: "10px",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border)",
                  color: "#fff",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  outline: "none",
                  cursor: "pointer"
                }}
              >
                <option value="popular">Most Popular</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>
        </div>

        {/* Subcategories Row (if current category has sub-categories) */}
        {currentCategoryObj && currentCategoryObj.subCategories && currentCategoryObj.subCategories.length > 0 && (
          <div
            style={{
              paddingTop: "0.85rem",
              borderTop: "1px solid rgba(255, 255, 255, 0.06)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap"
            }}
          >
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>
              Sub-Categories:
            </span>
            <button
              type="button"
              onClick={() => handleSubCategoryClick("")}
              style={{
                padding: "0.35rem 0.85rem",
                borderRadius: "8px",
                background: !activeSubCategory ? "rgba(6, 182, 212, 0.25)" : "rgba(255, 255, 255, 0.04)",
                border: !activeSubCategory ? "1px solid rgba(6, 182, 212, 0.5)" : "1px solid var(--border)",
                color: !activeSubCategory ? "#38bdf8" : "var(--text-secondary)",
                fontSize: "0.8rem",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              All {currentCategoryObj.name}
            </button>
            {currentCategoryObj.subCategories.map((sub) => {
              const isSubActive = activeSubCategory === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSubCategoryClick(sub.id)}
                  style={{
                    padding: "0.35rem 0.85rem",
                    borderRadius: "8px",
                    background: isSubActive ? "rgba(6, 182, 212, 0.25)" : "rgba(255, 255, 255, 0.04)",
                    border: isSubActive ? "1px solid rgba(6, 182, 212, 0.5)" : "1px solid var(--border)",
                    color: isSubActive ? "#38bdf8" : "var(--text-secondary)",
                    fontSize: "0.8rem",
                    fontWeight: 600,
                    cursor: "pointer"
                  }}
                >
                  {sub.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Products Grid */}
      {filteredProducts.length === 0 ? (
        <div
          className="glass-panel"
          style={{
            textAlign: "center",
            padding: "4rem 2rem",
            borderRadius: "20px"
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🔍</div>
          <h3 style={{ color: "#fff", fontSize: "1.4rem", marginBottom: "0.5rem" }}>No matching products found</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginBottom: "1.5rem" }}>
            Try clearing your search query or selecting a different category.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              handleClearBottomSearch();
              handleCategoryClick("all");
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))",
            gap: "1.75rem"
          }}
        >
          {shopPagination.paginatedItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        <Pagination
          page={shopPagination.page}
          totalItems={shopPagination.totalItems}
          pageSize={shopPagination.pageSize}
          onPageChange={shopPagination.setPage}
          onPageSizeChange={shopPagination.setPageSize}
        />
        </>
      )}
    </div>
  );
}
