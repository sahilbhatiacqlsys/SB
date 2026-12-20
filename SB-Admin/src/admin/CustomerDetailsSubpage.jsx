import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { INITIAL_CUSTOMERS } from "./CustomersPage";
import { formatCurrencyString } from "../utils/currency";
import { formatDateTimeDDMMYYYY } from "../utils/dateFormat";
import { apiFetch } from "../api/client";
import DeleteConfirmModal from "./DeleteConfirmModal";
import { EyeIcon, TrashIcon } from "./ActionIcons";
import Pagination, { usePagination } from "./Pagination";

export default function CustomerDetailsSubpage({ customersList = INITIAL_CUSTOMERS, ordersList = [], onArchiveCustomer, onDeleteOrder, isLoading = false }) {
  const { customerId } = useParams();
  const navigate = useNavigate();

  const decodedId = decodeURIComponent(customerId || "");
  const cleanId = decodedId.replace(/^#/, "").toLowerCase();
  const customer = customersList.find(
    c => c.id === decodedId || c.id.toLowerCase() === decodedId.toLowerCase() || c.id.replace(/^#/, "").toLowerCase() === cleanId
  );

  const [currentCustomer, setCurrentCustomer] = useState(customer);
  const [showArchiveConfirm, setShowArchiveConfirm] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [isDeletingOrder, setIsDeletingOrder] = useState(false);
  const [deletedOrderIds, setDeletedOrderIds] = useState([]);

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    setIsDeletingOrder(true);
    try {
      if (onDeleteOrder) {
        await onDeleteOrder(orderToDelete.id);
      } else {
        await apiFetch(`/orders/${encodeURIComponent(orderToDelete.id)}`, { method: "DELETE" });
      }
      setDeletedOrderIds((prev) => [...prev, orderToDelete.id]);
      setOrderToDelete(null);
    } catch (err) {
      alert(err.message || "Failed to delete order");
    } finally {
      setIsDeletingOrder(false);
    }
  };

  const cust = currentCustomer || customer;

  // Retrieve customer's matching orders from global ordersList (no dummy fallback for new users)
  const customerOrders = React.useMemo(() => {
    if (!cust || !ordersList || ordersList.length === 0) return [];
    return ordersList.filter(o => {
      if (deletedOrderIds.includes(o.id)) return false;
      const matchId = o.customerId && cust.id && o.customerId === cust.id;
      const matchName = o.customer && cust.name && o.customer.toLowerCase().trim() === cust.name.toLowerCase().trim();
      const matchEmail = o.email && cust.email && o.email.toLowerCase().trim() === cust.email.toLowerCase().trim();
      return matchId || matchName || matchEmail;
    });
  }, [ordersList, cust, deletedOrderIds]);

  const customerOrdersPagination = usePagination(customerOrders, 10);

  const { lifetimeSpent, activeOrderCount, lastPurchase } = React.useMemo(() => {
    const excluded = new Set(["cancel", "cancelled", "canceled", "refund", "refunded", "return", "returned"]);
    let spent = 0;
    let validCount = 0;
    const parseAmount = (val) => {
      if (typeof val === "number") return val;
      const num = parseFloat(String(val || "0").replace(/[^\d.-]/g, ""));
      return Number.isFinite(num) ? num : 0;
    };
    const parseOrderDate = (o) => {
      if (o.orderDateTime) {
        const dt = new Date(o.orderDateTime);
        if (!Number.isNaN(dt.getTime())) return dt;
      }
      if (o.date) {
        const dt = new Date(o.date);
        if (!Number.isNaN(dt.getTime())) return dt;
      }
      return null;
    };

    for (const o of customerOrders) {
      const st = String(o.status || "").toLowerCase().trim();
      if (!excluded.has(st)) {
        spent += parseAmount(o.amount);
        validCount += 1;
      }
    }

    const sorted = [...customerOrders].sort((a, b) => {
      const da = parseOrderDate(a)?.getTime() || 0;
      const db = parseOrderDate(b)?.getTime() || 0;
      return db - da;
    });

    const latest = sorted[0] || null;
    let lastLabel = "No orders yet";
    let lastSub = "Customer has not placed any order";
    if (latest) {
      const dt = parseOrderDate(latest);
      if (dt) {
        lastLabel = formatDateTimeDDMMYYYY(dt);
      } else if (latest.date) {
        lastLabel = String(latest.date).split(",")[0].trim();
      } else {
        lastLabel = "Recently";
      }
      const stText = latest.status ? String(latest.status).toUpperCase() : "ORDER";
      lastSub = `${latest.id || ""} • ${formatCurrencyString(latest.amount)} (${stText})`.trim();
    }

    return {
      lifetimeSpent: spent,
      activeOrderCount: validCount,
      lastPurchase: { label: lastLabel, sub: lastSub },
    };
  }, [customerOrders]);

  if (isLoading && !cust) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading customer details...
      </div>
    );
  }

  if (!cust) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>👥</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Customer Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested customer ID <code>{decodedId}</code> does not exist or has been removed.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/customers")}>
          ← Back to Customers
        </button>
      </div>
    );
  }

  const handleToggleArchive = () => {
    const newStatus = cust.status === "archived" ? "active" : "archived";
    const updated = { ...cust, status: newStatus };
    setCurrentCustomer(updated);
    if (onArchiveCustomer) {
      onArchiveCustomer(updated);
    }
    setShowArchiveConfirm(false);
  };

  return (
    <div className="customer-details-subpage" style={{ paddingBottom: "3rem" }}>
      {/* Subpage Header with Back Navigation and Archive Button */}
      <div
        className="page-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "1rem",
          marginBottom: "1.75rem",
        }}
      >
        <div className="subpage-header-row">
          <button
            type="button"
            className="btn btn-outline subpage-back-btn"
            onClick={() => navigate("/customers")}
          >
            ← Back to Customers
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <h1 className="page-title" style={{ margin: 0 }}>Customer Profile</h1>
              <span
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  color: "var(--purple-light)",
                  background: "rgba(139, 92, 246, 0.12)",
                  padding: "2px 10px",
                  borderRadius: "6px",
                  border: "1px solid rgba(167, 139, 250, 0.3)",
                }}
              >
                {cust.id}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              Registered on {cust.joinedDate} • Reference ID: {cust.id}
            </p>
          </div>
        </div>

        {/* Header Right Actions: Status Badge & Archive/Unarchive Button */}
        <div className="page-actions" style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span
            className={`status-badge status-${cust.status === "archived" ? "draft" : cust.status}`}
            style={{ padding: "0.45rem 1rem", fontSize: "0.84rem" }}
          >
            <span className="status-dot" />
            {cust.status.toUpperCase()}
          </span>

          <button
            type="button"
            className="btn btn-outline"
            style={{
              color: cust.status === "inactive" ? "#34d399" : "#f87171",
              borderColor: cust.status === "inactive" ? "rgba(52, 211, 153, 0.3)" : "rgba(248, 113, 113, 0.3)",
              background: cust.status === "inactive" ? "rgba(52, 211, 153, 0.08)" : "rgba(248, 113, 113, 0.08)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
            onClick={() => {
              const nextStatus = cust.status === "inactive" ? "active" : "inactive";
              const updated = { ...cust, status: nextStatus };
              setCurrentCustomer(updated);
              if (onArchiveCustomer) onArchiveCustomer(updated);
            }}
          >
            <span>{cust.status === "inactive" ? "🟢" : "🟡"}</span>
            <span>{cust.status === "inactive" ? "Set Active" : "Set Inactive"}</span>
          </button>
        </div>
      </div>

      {/* Top Overview Cards Row: Clean Apple HIG Metric Highlights (100% Dynamic) */}
      <div className="stats-row stats-row-3" style={{ marginBottom: "1.75rem" }}>
        <div className="stat-card" style={{ borderLeft: "3px solid var(--purple)" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  borderRadius: "8px",
                  background: "rgba(10, 132, 255, 0.14)",
                  fontSize: "0.85rem",
                }}
              >
                📦
              </span>
              <span>TOTAL ORDERS</span>
            </span>
          </div>
          <div className="stat-value" style={{ margin: "0.5rem 0 0" }}>{customerOrders.length}</div>
          <div className="stat-period" style={{ marginTop: "0.25rem" }}>
            {activeOrderCount} active / completed
          </div>
        </div>

        <div className="stat-card" style={{ borderLeft: "3px solid #30d158" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#30d158" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  borderRadius: "8px",
                  background: "rgba(48, 209, 88, 0.14)",
                  fontSize: "0.85rem",
                }}
              >
                💰
              </span>
              <span>LIFETIME SPENT</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#30d158", margin: "0.5rem 0 0" }}>
            {formatCurrencyString(lifetimeSpent)}
          </div>
          <div className="stat-period" style={{ marginTop: "0.25rem" }}>Excludes cancelled &amp; refunded</div>
        </div>

        <div className="stat-card" style={{ borderLeft: "3px solid #64d2ff" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#64d2ff" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  borderRadius: "8px",
                  background: "rgba(100, 210, 255, 0.14)",
                  fontSize: "0.85rem",
                }}
              >
                🕒
              </span>
              <span>LAST PURCHASE</span>
            </span>
          </div>
          <div
            className="stat-value"
            style={{
              color: "#f5f5f7",
              margin: "0.5rem 0 0",
              fontSize: "1.4rem",
              letterSpacing: "-0.02em",
            }}
          >
            {lastPurchase.label}
          </div>
          <div
            className="stat-period"
            style={{
              marginTop: "0.25rem",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            title={lastPurchase.sub}
          >
            {lastPurchase.sub}
          </div>
        </div>
      </div>

      {/* Main Content Layout: Customer Details & Recent Orders */}
      <div className="customer-details-grid">
        {/* Customer Information Card */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            padding: "1.75rem",
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
          }}
        >
          {/* Identity header */}
          <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
            <img
              src={cust.avatar}
              alt={cust.name}
              style={{
                width: "68px",
                height: "68px",
                borderRadius: "50%",
                objectFit: "cover",
                border: "1px solid var(--border)",
              }}
            />
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.25rem" }}>
                <h2 style={{ color: "#fff", fontSize: "1.2rem", margin: 0 }}>{cust.name}</h2>
                {cust.isOnline && (
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                      padding: "2px 8px",
                      borderRadius: "9999px",
                      background: "rgba(48, 209, 88, 0.14)",
                      color: "#30d158",
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      lineHeight: 1,
                    }}
                  >
                    <span
                      style={{
                        width: "6px",
                        height: "6px",
                        borderRadius: "50%",
                        background: "#30d158",
                      }}
                    />
                    Online
                  </span>
                )}
              </div>
              <div style={{ color: "var(--purple-light)", fontSize: "0.82rem", fontFamily: "monospace" }}>
                {cust.id}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.76rem", marginTop: "2px" }}>
                Member since {cust.joinedDate}
              </div>
            </div>
          </div>

          <div style={{ width: "100%", height: "1px", background: "var(--border-light)" }} />

          {/* Contact Details List */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
              <span style={{ fontSize: "1.1rem" }}>✉️</span>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>
                  Email Address
                </span>
                <span style={{ color: "#fff", fontWeight: 500, fontSize: "0.9rem" }}>{cust.email}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
              <span style={{ fontSize: "1.1rem" }}>📞</span>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>
                  Phone Number
                </span>
                <span style={{ color: "#fff", fontWeight: 500, fontSize: "0.9rem" }}>{cust.phone}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
              <span style={{ fontSize: "1.1rem" }}>📍</span>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>
                  Primary Shipping Location
                </span>
                <span style={{ color: "var(--text-secondary)", fontWeight: 500, fontSize: "0.9rem" }}>{cust.city}</span>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
              <span style={{ fontSize: "1.1rem" }}>🏷️</span>
              <div>
                <span style={{ color: "var(--text-muted)", fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.5px", display: "block" }}>
                  Account Status
                </span>
                <span style={{ color: cust.status === "active" ? "#34d399" : "#fbbf24", fontWeight: 600, fontSize: "0.85rem" }}>
                  ● {cust.status.toUpperCase()}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Order History Table */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-lg)",
            padding: "1.75rem",
            minWidth: 0,
            overflow: "hidden"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", flexWrap: "wrap", gap: "0.5rem" }}>
            <h3 style={{ margin: 0, color: "#fff", fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span>📦</span> Order History
            </h3>
            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
              {cust.ordersCount} completed orders
            </span>
          </div>

          <div className="data-table-wrap" style={{ margin: 0, overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            <table className="data-table" style={{ minWidth: "620px" }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "center", minWidth: "90px" }}>Order Ref</th>
                  <th style={{ textAlign: "center", minWidth: "110px" }}>Date</th>
                  <th style={{ textAlign: "left", minWidth: "180px" }}>Purchased Items</th>
                  <th style={{ textAlign: "right", minWidth: "100px" }}>Amount</th>
                  <th style={{ textAlign: "center", minWidth: "110px" }}>Status</th>
                  <th style={{ textAlign: "center", minWidth: "80px" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {customerOrders.length === 0 ? (
                  <tr>
                    <td colSpan="6" style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
                      No order history found for this customer.
                    </td>
                  </tr>
                ) : (
                  customerOrdersPagination.paginatedItems.map((ord, idx) => {
                    const cleanId = ord.id ? ord.id.replace("#", "") : `ORD-${idx + 1001}`;
                    return (
                      <tr key={ord.id || idx}>
                        <td style={{ textAlign: "center" }}>
                          <code style={{ color: "var(--purple-light)", fontWeight: 700 }}>
                            {ord.id || `#${cleanId}`}
                          </code>
                        </td>
                        <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                          {ord.date || ord.time || "Recently"}
                        </td>
                        <td style={{ textAlign: "left", color: "#f5f5f7", maxWidth: "290px", minWidth: "200px" }}>
                          {(() => {
                            const rawItems = String(ord.items || "E-Commerce Purchased Item")
                              .split(/(?<=\(x\d+\)),\s*/)
                              .map((s) => s.trim())
                              .filter(Boolean);
                            return (
                              <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                                {rawItems.map((entry, eIdx) => {
                                  const match = entry.match(/^(.*?)\s*(?:\[([^\]]+)\])?\s*\(x(\d+)\)\s*$/i);
                                  const itemName = match ? match[1].trim() : entry;
                                  const itemColor = match && match[2] ? match[2].trim() : null;
                                  const itemQty = match ? match[3] : null;
                                  const wrapText = (str, max = 44) => {
                                    const words = String(str).split(/\s+/);
                                    const lines = [];
                                    let line = "";
                                    for (const w of words) {
                                      if ((line + " " + w).trim().length > max && line) {
                                        lines.push(line);
                                        line = w;
                                      } else {
                                        line = (line + " " + w).trim();
                                      }
                                    }
                                    if (line) lines.push(line);
                                    return lines.join("\n");
                                  };
                                  const tooltipText = [
                                    wrapText(itemName),
                                    itemColor ? `Color: ${itemColor}` : null,
                                    itemQty ? `Qty: ${itemQty}` : null,
                                  ]
                                    .filter(Boolean)
                                    .join("\n");
                                  return (
                                    <div
                                      key={eIdx}
                                      title={tooltipText}
                                      style={{
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "3px",
                                        minWidth: 0,
                                        padding: "2px 0",
                                      }}
                                    >
                                      <span
                                        style={{
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                          fontSize: "0.84rem",
                                          fontWeight: 500,
                                          lineHeight: 1.3,
                                          color: "#f5f5f7",
                                          minWidth: 0,
                                        }}
                                      >
                                        {itemName}
                                      </span>
                                      {(itemColor || itemQty) && (
                                        <div style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                                          {itemColor && (
                                            <span
                                              style={{
                                                fontSize: "0.68rem",
                                                fontWeight: 600,
                                                color: "#64d2ff",
                                                background: "rgba(10, 132, 255, 0.14)",
                                                padding: "2px 7px",
                                                borderRadius: "9999px",
                                                lineHeight: 1.2,
                                                whiteSpace: "nowrap",
                                              }}
                                            >
                                              {itemColor}
                                            </span>
                                          )}
                                          {itemQty && (
                                            <span
                                              style={{
                                                fontSize: "0.68rem",
                                                fontWeight: 600,
                                                color: "#f5f5f7",
                                                background: "rgba(255, 255, 255, 0.1)",
                                                padding: "2px 7px",
                                                borderRadius: "9999px",
                                                lineHeight: 1.2,
                                                whiteSpace: "nowrap",
                                              }}
                                            >
                                              Qty: {itemQty}
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            );
                          })()}
                        </td>
                        <td style={{ textAlign: "right", fontWeight: 700, color: "#fff" }}>
                          {formatCurrencyString(ord.amount)}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span
                            className={`status-badge status-${ord.status === "delivered" || ord.status === "active" ? "active" : ord.status === "cancel" ? "outstock" : "draft"}`}
                            style={{ margin: "0 auto", textTransform: "uppercase" }}
                          >
                            <span className="status-dot" />
                            {ord.status || "COMPLETED"}
                          </span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "0.4rem" }}>
                            <button
                              type="button"
                              className="order-view-details-btn"
                              title="View order"
                              aria-label="View order"
                              onClick={() => navigate(`/orders/${cleanId}`)}
                            >
                              <span><EyeIcon /></span>
                            </button>
                            <button
                              type="button"
                              className="order-view-details-btn"
                              title="Delete order"
                              aria-label="Delete order"
                              onClick={() => setOrderToDelete(ord)}
                              style={{
                                color: "#f87171",
                                borderColor: "rgba(248, 113, 113, 0.3)",
                                background: "rgba(248, 113, 113, 0.08)",
                              }}
                            >
                              <span><TrashIcon /></span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            page={customerOrdersPagination.page}
            totalItems={customerOrdersPagination.totalItems}
            pageSize={customerOrdersPagination.pageSize}
            onPageChange={customerOrdersPagination.setPage}
            onPageSizeChange={customerOrdersPagination.setPageSize}
          />
        </div>
      </div>

      {/* Archive / Unarchive Confirmation Modal */}
      {showArchiveConfirm && (
        <div
          className="order-modal-backdrop"
          onClick={() => setShowArchiveConfirm(false)}
          style={{ zIndex: 10000 }}
        >
          <div
            className="page-modal-card"
            onClick={e => e.stopPropagation()}
            style={{ maxWidth: "440px" }}
          >
            <div className="page-modal-header">
              <div className="page-modal-title">
                <span>{cust.status === "archived" ? "↺" : "📦"}</span>
                <span>{cust.status === "archived" ? "Unarchive Customer" : "Archive Customer"}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowArchiveConfirm(false)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: "1.2rem", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>
            <div className="page-modal-body" style={{ textAlign: "center", padding: "1.75rem 1.5rem" }}>
              <div style={{ fontSize: "2.75rem", marginBottom: "0.75rem" }}>
                {cust.status === "archived" ? "🟢" : "📦"}
              </div>
              <h3 style={{ margin: "0 0 0.5rem", color: "#fff", fontSize: "1.1rem" }}>
                {cust.status === "archived" ? "Unarchive" : "Archive"} "{cust.name}"?
              </h3>
              <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.5 }}>
                {cust.status === "archived"
                  ? "This customer account will be restored back to active state."
                  : "This customer record will be moved to archived state. You can restore it at any time."}
              </p>
            </div>
            <div className="page-modal-footer" style={{ display: "flex", gap: "0.75rem" }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => setShowArchiveConfirm(false)}
                style={{ flex: 1, justifyContent: "center" }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleToggleArchive}
                style={{
                  flex: 1,
                  background: cust.status === "archived"
                    ? "linear-gradient(135deg, #10b981, #059669)"
                    : "linear-gradient(135deg, #f59e0b, #d97706)",
                  border: "none",
                  borderRadius: "8px",
                  color: "#fff",
                  padding: "0.65rem 1rem",
                  fontWeight: 600,
                  fontSize: "0.88rem",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {cust.status === "archived" ? "Confirm Unarchive" : "Confirm Archive"}
              </button>
            </div>
          </div>
        </div>
      )}

      <DeleteConfirmModal
        isOpen={Boolean(orderToDelete)}
        title="Delete Order?"
        itemLabel={orderToDelete ? (orderToDelete.id || "") : ""}
        description="Warning: This will permanently delete this order, its items, coupon redemptions, linked support tickets, and related finance/refund entries. Stock will be restored if not cancelled."
        isDeleting={isDeletingOrder}
        onCancel={() => setOrderToDelete(null)}
        onConfirm={handleConfirmDeleteOrder}
      />
    </div>
  );
}
