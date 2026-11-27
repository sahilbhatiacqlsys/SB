// src/pages/ShopPage.jsx
import React, { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../data/storeData";
import { Search, ArrowUpDown, RefreshCw, X, ChevronRight } from "lucide-react";

export default function ShopPage() {
  const { products } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeCategory = searchParams.get("category") || "all";
  const activeSubCategory = searchParams.get("sub") || "all";
  const searchParam = searchParams.get("search") || "";

  const [searchQuery, setSearchQuery] = useState(searchParam);
  const [sortBy, setSortBy] = useState("popular"); // 'popular', 'price-low', 'price-high', 'rating'
  const [maxPrice, setMaxPrice] = useState(50000);

  // Find the currently active category object
  const currentCategoryObj = useMemo(() => {
    return CATEGORIES.find((c) => c.id === activeCategory);
  }, [activeCategory]);

  const currentSubCategories = useMemo(() => {
    return currentCategoryObj?.subCategories || [];
  }, [currentCategoryObj]);

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Category filter
        if (activeCategory !== "all") {
          const catSlug = p.categorySlug?.toLowerCase() || "";
          const catName = p.category?.toLowerCase() || "";
          const target = activeCategory.toLowerCase();
          const matchesCategory =
            catSlug === target ||
            catSlug.includes(target) ||
            target.includes(catSlug) ||
            catName === target ||
            catName.includes(target) ||
            (target === "accessories" &&
              (catSlug === "accessories" ||
                catName.includes("accessories") ||
                catName.includes("wallet") ||
                catName.includes("bag"))) ||
            (target === "fashion" &&
              (catSlug === "fashion" ||
                catName.includes("fashion") ||
                catName.includes("style") ||
                catName.includes("apparel") ||
                catName.includes("clothing")));
          if (!matchesCategory) {
            return false;
          }
        }

        // Subcategory filter
        if (activeSubCategory !== "all") {
          const subSlug = p.subCategorySlug?.toLowerCase() || p.subCategory?.toLowerCase() || "";
          const targetSub = activeSubCategory.toLowerCase();
          const matchesSub =
            subSlug === targetSub ||
            subSlug.includes(targetSub) ||
            targetSub.includes(subSlug) ||
            p.name.toLowerCase().includes(targetSub);
          if (!matchesSub) {
            return false;
          }
        }

        // Search filter
        const q = searchQuery.toLowerCase().trim();
        if (q) {
          const matchesName = p.name.toLowerCase().includes(q);
          const matchesCat = p.category.toLowerCase().includes(q);
          const matchesDesc = p.description.toLowerCase().includes(q);
          if (!matchesName && !matchesCat && !matchesDesc) return false;
        }

        // Price filter
        if (p.price > maxPrice) return false;

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "price-low") return a.price - b.price;
        if (sortBy === "price-high") return b.price - a.price;
        if (sortBy === "rating") return b.rating - a.rating;
        return b.reviewsCount - a.reviewsCount; // popular
      });
  }, [products, activeCategory, activeSubCategory, searchQuery, maxPrice, sortBy]);

  const handleClearSearch = () => {
    setSearchQuery("");
    if (searchParams.has("search")) {
      searchParams.delete("search");
      setSearchParams(searchParams);
    }
  };

  const handleCategoryClick = (catId) => {
    if (catId === "all") {
      searchParams.delete("category");
      searchParams.delete("sub");
    } else {
      searchParams.set("category", catId);
      searchParams.delete("sub"); // Reset subcategory when switching parent category
    }
    setSearchParams(searchParams);
  };

  const handleSubCategoryClick = (subId) => {
    if (subId === "all") {
      searchParams.delete("sub");
    } else {
      searchParams.set("sub", subId);
    }
    setSearchParams(searchParams);
  };

  return (
    <div style={{ maxWidth: "1380px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Page Title & Status */}
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "inline-block",
            background: "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)",
            color: "#ffffff",
            borderRadius: "6px",
            border: "1.5px solid #0f172a",
            boxShadow: "0 2px 0 #0f172a",
            padding: "3px 10px",
            fontSize: "0.75rem",
            fontWeight: 900,
            textTransform: "uppercase",
            marginBottom: "0.6rem",
          }}
        >
          {activeCategory !== "all"
            ? `${currentCategoryObj?.name || "CATEGORY"} // ${filteredProducts.length} ITEMS`
            : `ALL PRODUCTS // ${filteredProducts.length} ITEMS AVAILABLE`}
        </div>
        <h1
          style={{
            fontSize: "clamp(2rem, 4vw, 2.8rem)",
            color: "#0f172a",
            fontWeight: 900,
            textTransform: "uppercase",
            letterSpacing: "-0.5px",
            marginBottom: "0.4rem",
          }}
        >
          {activeCategory !== "all" ? currentCategoryObj?.name : "All Products & Collections"}
        </h1>
        <p style={{ color: "#64748b", fontSize: "0.95rem", fontWeight: 600 }}>
          Explore premium electronics, footwear, apparel, and lifestyle accessories.
        </p>
      </div>

      {/* Filter and Controls Toolbar */}
      <div
        style={{
          background: "#ffffff",
          border: "2px solid #0f172a",
          boxShadow: "0 5px 0 #0f172a, 0 10px 20px rgba(15, 23, 42, 0.06)",
          borderRadius: "10px",
          padding: "1.25rem 1.5rem",
          marginBottom: "2rem",
          display: "flex",
          flexDirection: "column",
          gap: "1.25rem",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "1.25rem",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Main Category Filter Buttons */}
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center" }}>
            {CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryClick(cat.id)}
                  className={`spatial-pill ${isSelected ? "active" : ""}`}
                  style={{
                    padding: "0.5rem 1rem",
                    fontSize: "0.85rem",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Right Controls: Search + Sort */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
            {/* Search Field */}
            <div style={{ position: "relative", minWidth: "220px" }}>
              <input
                type="text"
                placeholder="SEARCH IN CATALOG..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="nav-search-input"
                style={{
                  width: "100%",
                  background: "#f8fafc",
                  border: "2px solid #0f172a",
                  borderRadius: "6px",
                  boxShadow: "0 2px 0 #0f172a",
                  color: "#0f172a",
                  fontSize: "0.82rem",
                  fontWeight: 700,
                  outline: "none",
                  textTransform: "uppercase",
                  padding: "0.55rem 2rem 0.55rem 2.2rem",
                }}
              />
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
                    color: "#0f172a",
                    zIndex: 10,
                  }}
                  title="Clear search"
                >
                  <X size={15} strokeWidth={3} />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  background: "#ffffff",
                  border: "2px solid #0f172a",
                  borderRadius: "6px",
                  boxShadow: "0 2px 0 #0f172a",
                  padding: "0 0.5rem",
                }}
              >
                <ArrowUpDown size={15} color="#0f172a" />
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  style={{
                    padding: "0.5rem 0.6rem 0.5rem 0.2rem",
                    border: "none",
                    background: "transparent",
                    color: "#0f172a",
                    fontSize: "0.82rem",
                    fontWeight: 800,
                    outline: "none",
                    cursor: "pointer",
                    textTransform: "uppercase",
                  }}
                >
                  <option value="popular">MOST POPULAR</option>
                  <option value="price-low">PRICE: LOW TO HIGH</option>
                  <option value="price-high">PRICE: HIGH TO LOW</option>
                  <option value="rating">HIGHEST RATED</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Subcategories Horizontal Bar (Displayed when active category has subcategories) */}
        {currentSubCategories.length > 0 && (
          <div
            style={{
              paddingTop: "1rem",
              borderTop: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              gap: "0.6rem",
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 900,
                color: "#64748b",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
                marginRight: "4px",
              }}
            >
              SUB-CATEGORIES:
            </span>

            {/* "All" button within subcategory */}
            <button
              type="button"
              onClick={() => handleSubCategoryClick("all")}
              style={{
                padding: "0.35rem 0.85rem",
                fontSize: "0.8rem",
                fontWeight: 800,
                borderRadius: "6px",
                border: "1.5px solid #0f172a",
                cursor: "pointer",
                transition: "all 0.12s ease",
                background:
                  activeSubCategory === "all"
                    ? "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)"
                    : "#f8fafc",
                color: activeSubCategory === "all" ? "#ffffff" : "#1e293b",
                boxShadow: activeSubCategory === "all" ? "0 2px 0 #0f172a" : "none",
              }}
            >
              All {currentCategoryObj.name}
            </button>

            {currentSubCategories.map((sub) => {
              const isSubSelected = activeSubCategory === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => handleSubCategoryClick(sub.id)}
                  style={{
                    padding: "0.35rem 0.85rem",
                    fontSize: "0.8rem",
                    fontWeight: 800,
                    borderRadius: "6px",
                    border: "1.5px solid #0f172a",
                    cursor: "pointer",
                    transition: "all 0.12s ease",
                    background: isSubSelected
                      ? "linear-gradient(180deg, #1e293b 0%, #0f172a 100%)"
                      : "#ffffff",
                    color: isSubSelected ? "#ffffff" : "#1e293b",
                    boxShadow: isSubSelected ? "0 2px 0 #0f172a" : "none",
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
          style={{
            textAlign: "center",
            padding: "4rem 2rem",
            background: "#ffffff",
            border: "2px solid #0f172a",
            borderRadius: "10px",
            boxShadow: "0 6px 0 #0f172a, 0 10px 20px rgba(15, 23, 42, 0.08)",
          }}
        >
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>🔍</div>
          <h3
            style={{
              color: "#0f172a",
              fontSize: "1.4rem",
              fontWeight: 900,
              textTransform: "uppercase",
              marginBottom: "0.5rem",
            }}
          >
            No matching products found
          </h3>
          <p style={{ color: "#64748b", fontSize: "0.95rem", fontWeight: 700, marginBottom: "1.5rem" }}>
            Try resetting your filters or modifying your search query.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setSearchQuery("");
              handleCategoryClick("all");
            }}
          >
            <RefreshCw size={16} />
            <span>Reset Filters</span>
          </button>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: "2rem",
          }}
        >
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
