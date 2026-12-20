import React from "react";
import { createPortal } from "react-dom";
import { LogOut } from "lucide-react";

export default function LogoutConfirmModal({ isOpen, onCancel, onConfirm }) {
  if (!isOpen) return null;

  return createPortal(
    <div
      onClick={onCancel}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        background: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "390px",
          background: "#1c1c1e",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: "18px",
          padding: "1.6rem",
          textAlign: "center",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
        }}
      >
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "50%",
            background: "rgba(255, 69, 58, 0.14)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 1rem",
            color: "#ff453a",
          }}
        >
          <LogOut size={22} />
        </div>
        <h3 style={{ fontSize: "1.18rem", fontWeight: 600, color: "#f5f5f7", marginBottom: "0.4rem" }}>
          Confirm Logout?
        </h3>
        <p style={{ color: "#a1a1a6", fontSize: "0.88rem", lineHeight: 1.5, marginBottom: "1.35rem" }}>
          Are you sure you want to log out of your account?
        </p>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button
            type="button"
            onClick={onCancel}
            style={{
              flex: 1,
              padding: "0.65rem 1rem",
              borderRadius: "9999px",
              background: "rgba(255, 255, 255, 0.08)",
              color: "#f5f5f7",
              fontSize: "0.88rem",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            No
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              flex: 1,
              padding: "0.65rem 1rem",
              borderRadius: "9999px",
              background: "#ff453a",
              color: "#fff",
              fontSize: "0.88rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Yes, Logout
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
