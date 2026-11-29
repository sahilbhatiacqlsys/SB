// src/components/CuteLoader.jsx
import React from "react";

/**
 * Cute, relatable loader with micro-bouncing dots and soft glow.
 * Can be inline for buttons or full block for page/card loading.
 */
export default function CuteLoader({ text = "Loading...", size = "normal", inline = false }) {
  if (inline) {
    return (
      <span
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          verticalAlign: "middle"
        }}
      >
        <span className="cute-bounce-dots" aria-hidden="true">
          <span className="dot dot-1" />
          <span className="dot dot-2" />
          <span className="dot dot-3" />
        </span>
        {text && <span style={{ fontSize: size === "small" ? "0.85rem" : "0.92rem" }}>{text}</span>}
      </span>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        gap: "14px"
      }}
    >
      <div className="cute-floating-orb">
        <span className="cute-orb-icon">✨</span>
      </div>
      <div className="cute-bounce-dots">
        <span className="dot dot-1" />
        <span className="dot dot-2" />
        <span className="dot dot-3" />
      </div>
      {text && (
        <span
          style={{
            fontSize: "0.9rem",
            color: "var(--text-secondary)",
            fontWeight: 600,
            letterSpacing: "0.2px"
          }}
        >
          {text}
        </span>
      )}
    </div>
  );
}
