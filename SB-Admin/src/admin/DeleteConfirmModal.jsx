import React from "react";

export default function DeleteConfirmModal({
  isOpen,
  title = "Confirm Delete?",
  itemLabel = "",
  description = "This action cannot be undone.",
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="order-modal-backdrop"
      onClick={() => !isDeleting && onCancel?.()}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(6, 8, 16, 0.78)",
        backdropFilter: "blur(6px)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
    >
      <div
        className="order-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "430px",
          background: "#121625",
          border: "1px solid rgba(239, 68, 68, 0.35)",
          borderRadius: "16px",
          padding: "1.75rem",
          textAlign: "center",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.65)",
        }}
      >
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "50%",
            background: "rgba(239, 68, 68, 0.14)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 1.15rem",
            fontSize: "1.65rem",
          }}
        >
          ⚠️
        </div>

        <h3 style={{ fontSize: "1.22rem", fontWeight: 700, color: "#fff", marginBottom: "0.5rem" }}>
          {title}
        </h3>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: 1.55, marginBottom: "1.5rem" }}>
          Are you sure you want to permanently delete{" "}
          {itemLabel ? (
            <strong
              style={{
                color: "#ef4444",
                background: "rgba(239, 68, 68, 0.12)",
                padding: "2px 8px",
                borderRadius: "4px",
              }}
            >
              {itemLabel}
            </strong>
          ) : (
            "this item"
          )}
          ? {description}
        </p>

        <div
          style={{
            display: "flex",
            gap: "0.85rem",
            justifyContent: "center",
            alignItems: "center",
            maxWidth: "320px",
            margin: "0 auto",
          }}
        >
          <button
            type="button"
            className="btn btn-outline"
            disabled={isDeleting}
            onClick={onCancel}
            style={{
              flex: 1,
              padding: "0.65rem 1.25rem",
              borderRadius: "8px",
              fontWeight: 600,
              cursor: isDeleting ? "not-allowed" : "pointer",
              textAlign: "center",
              justifyContent: "center",
            }}
          >
            No
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={isDeleting}
            onClick={onConfirm}
            style={{
              flex: 1,
              padding: "0.65rem 1.25rem",
              borderRadius: "8px",
              background: "#ef4444",
              color: "#fff",
              border: "none",
              fontWeight: 600,
              cursor: isDeleting ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              boxShadow: "0 4px 14px rgba(239, 68, 68, 0.4)",
              textAlign: "center",
              opacity: isDeleting ? 0.7 : 1,
            }}
          >
            <span>🗑️</span> {isDeleting ? "Deleting..." : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
