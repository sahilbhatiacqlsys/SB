import React, { useState, useEffect, useMemo } from "react";

export const PAGE_SIZE_OPTIONS = [10, 20, 50, 75, 100];

export function usePagination(items = [], defaultPageSize = 10) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalItems = Array.isArray(items) ? items.length : 0;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  const paginatedItems = useMemo(() => {
    if (!Array.isArray(items)) return [];
    const safePage = Math.min(Math.max(1, page), totalPages);
    const start = (safePage - 1) * pageSize;
    return items.slice(start, start + pageSize);
  }, [items, page, pageSize, totalPages]);

  const handlePageSizeChange = (nextSize) => {
    const size = Number(nextSize) || defaultPageSize;
    setPageSize(size);
    setPage(1);
  };

  return {
    page: Math.min(Math.max(1, page), totalPages),
    setPage,
    pageSize,
    setPageSize: handlePageSizeChange,
    totalItems,
    totalPages,
    paginatedItems,
  };
}

export default function Pagination({
  page,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
}) {
  if (!totalItems || totalItems <= 0) return null;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);

  // Show only when more than 10 items (or user already picked a page > 1)
  if (totalItems <= 10 && safePage === 1 && pageSize === 10) return null;

  const getPageNumbers = () => {
    const pages = [];
    const maxButtons = 5;
    let from = Math.max(1, safePage - 2);
    let to = Math.min(totalPages, from + maxButtons - 1);
    if (to - from + 1 < maxButtons) {
      from = Math.max(1, to - maxButtons + 1);
    }
    for (let i = from; i <= to; i++) pages.push(i);
    return pages;
  };

  const btnBase = {
    height: "32px",
    minWidth: "32px",
    padding: "0 10px",
    borderRadius: "8px",
    fontSize: "0.8rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "all 0.15s ease",
    border: "1px solid rgba(255,255,255,0.12)",
    background: "rgba(255,255,255,0.05)",
    color: "#e2e8f0",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "0.75rem",
        marginTop: "0.9rem",
        padding: "0.75rem 1rem",
        borderRadius: "12px",
        background: "rgba(255,255,255,0.03)",
        border: "1px solid rgba(255,255,255,0.07)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "0.9rem", flexWrap: "wrap" }}>
        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
          Showing <strong style={{ color: "#f8fafc" }}>{start}–{end}</strong> of{" "}
          <strong style={{ color: "#f8fafc" }}>{totalItems}</strong>
        </span>

        <label style={{ display: "inline-flex", alignItems: "center", gap: "0.45rem", fontSize: "0.8rem", color: "var(--text-muted)" }}>
          <span>Rows:</span>
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            style={{
              height: "30px",
              padding: "0 0.55rem",
              borderRadius: "8px",
              border: "1px solid rgba(255,255,255,0.14)",
              background: "#161922",
              color: "#f8fafc",
              fontSize: "0.8rem",
              fontWeight: 600,
              cursor: "pointer",
              outline: "none",
            }}
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt} style={{ background: "#161922", color: "#f8fafc" }}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      {totalPages > 1 && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            style={{
              ...btnBase,
              opacity: safePage <= 1 ? 0.4 : 1,
              cursor: safePage <= 1 ? "not-allowed" : "pointer",
            }}
          >
            ← Prev
          </button>

          {getPageNumbers().map((num) => {
            const active = num === safePage;
            return (
              <button
                key={num}
                type="button"
                onClick={() => onPageChange(num)}
                style={{
                  ...btnBase,
                  background: active ? "linear-gradient(135deg, #3b82f6, #2563eb)" : btnBase.background,
                  border: active ? "1px solid #60a5fa" : btnBase.border,
                  color: active ? "#fff" : btnBase.color,
                }}
              >
                {num}
              </button>
            );
          })}

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            style={{
              ...btnBase,
              opacity: safePage >= totalPages ? 0.4 : 1,
              cursor: safePage >= totalPages ? "not-allowed" : "pointer",
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
