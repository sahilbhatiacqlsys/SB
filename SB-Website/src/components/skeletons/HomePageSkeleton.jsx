import React from "react";

const barStyle = {
  background: "linear-gradient(90deg, rgba(255,255,255,0.04) 25%, rgba(255,255,255,0.09) 50%, rgba(255,255,255,0.04) 75%)",
  backgroundSize: "200% 100%",
  animation: "shimmer 1.6s ease-in-out infinite",
  borderRadius: "10px",
};

export default function HomePageSkeleton() {
  return (
    <div className="home-page-shell" aria-busy="true" aria-label="Loading homepage">
      {/* Hero Spotlight Skeleton */}
      <div className="home-hero-spotlight" style={{ minHeight: "340px" }}>
        <div className="home-hero-grid">
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ ...barStyle, width: "120px", height: "24px", borderRadius: "999px" }} />
            <div style={{ ...barStyle, width: "86%", height: "38px" }} />
            <div style={{ ...barStyle, width: "68%", height: "38px" }} />
            <div style={{ ...barStyle, width: "92%", height: "16px", marginTop: "0.25rem" }} />
            <div style={{ ...barStyle, width: "74%", height: "16px" }} />
            <div style={{ display: "flex", gap: "0.7rem", marginTop: "0.5rem" }}>
              <div style={{ ...barStyle, width: "130px", height: "40px", borderRadius: "999px" }} />
              <div style={{ ...barStyle, width: "130px", height: "40px", borderRadius: "999px" }} />
            </div>
          </div>
          <div style={{ ...barStyle, width: "100%", height: "290px", borderRadius: "18px" }} />
        </div>
      </div>

      {/* 3-Card Banner Strip Skeleton */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))",
          gap: "14px",
        }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ ...barStyle, width: "100%", height: "310px", borderRadius: "20px" }} />
        ))}
      </div>

      {/* Product Grid Skeleton */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        <div style={{ ...barStyle, width: "220px", height: "28px" }} />
        <div className="home-product-grid">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ ...barStyle, width: "100%", height: "320px", borderRadius: "16px" }} />
          ))}
        </div>
      </div>
    </div>
  );
}
