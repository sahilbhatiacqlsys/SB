// src/components/BackToTopButton.jsx
import React, { useState, useEffect } from "react";
import { ArrowUp } from "lucide-react";

export default function BackToTopButton() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show button once scrolled past 300px
      if (window.scrollY > 300) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initial check

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  };

  if (!isVisible) return null;

  return (
    <button
      type="button"
      onClick={scrollToTop}
      aria-label="Scroll to top of page"
      title="Back to Top"
      style={{
        position: "fixed",
        bottom: "28px",
        right: "28px",
        zIndex: 999,
        width: "44px",
        height: "44px",
        borderRadius: "50%",
        background: "linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)",
        color: "#ffffff",
        border: "1.5px solid rgba(255, 255, 255, 0.25)",
        boxShadow: "0 8px 25px rgba(139, 92, 246, 0.55), 0 0 15px rgba(139, 92, 246, 0.35)",
        cursor: "pointer",
        display: "grid",
        placeItems: "center",
        transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        outline: "none",
        animation: "fadeIn 0.25s ease"
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-4px) scale(1.08)";
        e.currentTarget.style.boxShadow = "0 12px 30px rgba(139, 92, 246, 0.75), 0 0 22px rgba(167, 139, 250, 0.5)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0) scale(1)";
        e.currentTarget.style.boxShadow = "0 8px 25px rgba(139, 92, 246, 0.55), 0 0 15px rgba(139, 92, 246, 0.35)";
      }}
    >
      <ArrowUp size={20} strokeWidth={2.5} />
    </button>
  );
}
