// src/pages/OrdersPage.jsx
import React, { useState, useEffect } from "react";
import { wrapTooltip } from "../utils/wrapTooltip";
import { createPortal } from "react-dom";
import { useSearchParams, Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Package, Truck, CheckCircle2, Clock, ChevronRight, ChevronDown, ShieldCheck, ArrowRight } from "lucide-react";
import { jsPDF } from "jspdf";
import { formatINR } from "../utils/currency";
import { formatDateTimeDDMMYYYY } from "../utils/dateFormat";
import Pagination, { usePagination } from "../components/Pagination";

export default function OrdersPage() {
  const { orders, products, refreshOrders, cancelOrder, requestOrderAction, submitOrderRating, showToast } = useStore();
  const [cancellingId, setCancellingId] = useState(null);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [actionModal, setActionModal] = useState(null); // { orderId, type: "return" | "replace", label }
  const [actionNote, setActionNote] = useState("");
  const [actionAttachments, setActionAttachments] = useState([]);
  const [actionError, setActionError] = useState("");
  const [ratingModalOrderId, setRatingModalOrderId] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [ratingComment, setRatingComment] = useState("");
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingAttachments, setRatingAttachments] = useState([]);
  const [ratingError, setRatingError] = useState("");
  const [mediaPreview, setMediaPreview] = useState(null); // { list, idx }
  const [showTrackingHistory, setShowTrackingHistory] = useState(false);
  const ordersPagination = usePagination(orders, 10);

  const formatPdfINR = (val) => {
    const num = Number(val) || 0;
    return `Rs. ${num.toLocaleString("en-IN")}`;
  };

  const handleDownloadInvoice = (order) => {
    if (!order) return;
    const cleanId = String(order.id || "ORDER").replace(/^#+/, "");
    const addr = order.shippingAddress || {};
    const customerName = addr.name || addr.recipientName || order.customer || "Customer";
    const fullAddress = [addr.address, addr.city, addr.state, addr.pincode].filter(Boolean).join(", ");
    const items = Array.isArray(order.items) ? order.items : [];
    const subtotal = Number(order.subtotal ?? order.total ?? order.numericAmount ?? 0);
    const discount = Number(order.discount || 0);
    const shipping = Number(order.shipping || 0);
    const total = Number(order.total ?? order.numericAmount ?? 0);

    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 44;
    let y = 50;

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    doc.setTextColor(79, 70, 229);
    doc.text("SB Store", margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text("Official GST Tax Invoice", margin, y + 16);

    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text(`Order ID: ${order.id || ""}`, pageW - margin, y, { align: "right" });
    doc.text(`Order Date: ${order.orderDateTime || order.displayDate || order.date || ""}`, pageW - margin, y + 15, { align: "right" });
    doc.text(`Status: ${order.status || ""}`, pageW - margin, y + 30, { align: "right" });

    y += 48;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageW - margin, y);
    y += 22;

    // Billing & Fulfillment columns
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text("BILLED & SHIPPED TO", margin, y);
    doc.text("PAYMENT & FULFILLMENT", pageW / 2 + 10, y);
    y += 15;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(String(customerName), margin, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    let leftY = y + 14;
    if (fullAddress) {
      const addrLines = doc.splitTextToSize(fullAddress, pageW / 2 - margin - 16);
      doc.text(addrLines, margin, leftY);
      leftY += addrLines.length * 13;
    }
    const phone = addr.phone || order.phone;
    if (phone) {
      doc.text(`Phone: ${phone}`, margin, leftY);
      leftY += 14;
    }

    let rightY = y;
    doc.text(`Payment Mode: ${order.paymentMode || "N/A"}`, pageW / 2 + 10, rightY);
    rightY += 14;
    if (order.carrier && order.showShippingToCustomer !== false) {
      doc.text(`Carrier: ${order.carrier}`, pageW / 2 + 10, rightY);
      rightY += 14;
    }
    if (order.trackingNumber && order.showTrackingToCustomer !== false) {
      doc.text(`Tracking Number: ${order.trackingNumber}`, pageW / 2 + 10, rightY);
      rightY += 14;
    }
    if (order.estimatedDelivery) {
      doc.text(`Estimated Delivery: ${order.estimatedDelivery}`, pageW / 2 + 10, rightY);
      rightY += 14;
    }

    y = Math.max(leftY, rightY) + 18;

    // Items Table Header
    doc.setFillColor(241, 245, 249);
    doc.rect(margin, y, pageW - margin * 2, 24, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    doc.text("#", margin + 8, y + 16);
    doc.text("PRODUCT", margin + 32, y + 16);
    doc.text("QTY", pageW - margin - 170, y + 16, { align: "right" });
    doc.text("UNIT PRICE", pageW - margin - 90, y + 16, { align: "right" });
    doc.text("TOTAL", pageW - margin - 8, y + 16, { align: "right" });
    y += 32;

    // Items Rows
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    items.forEach((item, idx) => {
      const qty = Number(item.quantity || 1);
      const price = Number(item.price || 0);
      const variantLabel = String(item.variant || item.color || item.selectedVariant || "").trim();
      const displayName = variantLabel ? `${String(item.name || "Item")}\nColor: ${variantLabel}` : String(item.name || "Item");
      const nameLines = doc.splitTextToSize(displayName, pageW - margin * 2 - 230);
      if (y + nameLines.length * 13 > 740) {
        doc.addPage();
        y = 50;
      }
      doc.setTextColor(15, 23, 42);
      doc.text(String(idx + 1), margin + 8, y);
      doc.text(nameLines, margin + 32, y);
      doc.text(String(qty), pageW - margin - 170, y, { align: "right" });
      doc.text(formatPdfINR(price), pageW - margin - 90, y, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.text(formatPdfINR(price * qty), pageW - margin - 8, y, { align: "right" });
      doc.setFont("helvetica", "normal");

      const rowHeight = Math.max(18, nameLines.length * 13 + 6);
      y += rowHeight;
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y - 4, pageW - margin, y - 4);
      y += 6;
    });

    y += 10;
    const summaryX = pageW - margin - 210;
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    doc.text("Subtotal:", summaryX, y);
    doc.text(formatPdfINR(subtotal), pageW - margin - 8, y, { align: "right" });
    y += 18;

    if (order.couponCode || discount > 0) {
      doc.setTextColor(5, 150, 105);
      doc.text(`Coupon${order.couponCode ? ` (${order.couponCode})` : ""}:`, summaryX, y);
      doc.text(`-${formatPdfINR(discount)}`, pageW - margin - 8, y, { align: "right" });
      y += 18;
    }

    doc.setTextColor(71, 85, 105);
    doc.text("Shipping:", summaryX, y);
    doc.text(shipping > 0 ? formatPdfINR(shipping) : "FREE", pageW - margin - 8, y, { align: "right" });
    y += 14;

    doc.setDrawColor(203, 213, 225);
    doc.line(summaryX, y, pageW - margin, y);
    y += 18;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text("Grand Total:", summaryX, y);
    doc.text(formatPdfINR(total), pageW - margin - 8, y, { align: "right" });

    doc.save(`Invoice-${cleanId}.pdf`);
    showToast?.(`PDF Invoice downloaded for ${order.id}`);
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const [bannerOrderId, setBannerOrderId] = useState(null);

  useEffect(() => {
    const incoming = searchParams.get("success");
    if (!incoming) return;
    setBannerOrderId(incoming);
    // Strip ?success=... from URL immediately so refresh / back never re-shows the banner
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("success");
    setSearchParams(nextParams, { replace: true });
    // Auto-hide after 5 seconds
    const hideTimer = setTimeout(() => setBannerOrderId(null), 5000);
    return () => clearTimeout(hideTimer);
  }, [searchParams, setSearchParams]);

  const [selectedOrderId, setSelectedOrderId] = useState(null);

  useEffect(() => {
    refreshOrders?.();
    const timer = setInterval(() => {
      refreshOrders?.();
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const selectedOrder = selectedOrderId
    ? orders.find((o) => o.id === selectedOrderId) || null
    : null;

  return (
    <div className="animate-fade-in" style={{ maxWidth: "1280px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Success Notification (auto-hides after 5s and clears URL param so refresh/back won't re-show) */}
      {bannerOrderId && (
        <div
          style={{
            padding: "1.2rem 1.75rem",
            borderRadius: "16px",
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.2) 0%, rgba(6, 182, 212, 0.15) 100%)",
            border: "1px solid rgba(16, 185, 129, 0.4)",
            marginBottom: "2.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                minWidth: "42px",
                borderRadius: "50%",
                background: "rgba(16, 185, 129, 0.2)",
                border: "1.5px solid rgba(16, 185, 129, 0.5)",
                color: "#10b981",
                display: "grid",
                placeItems: "center",
                boxShadow: "0 0 16px rgba(16, 185, 129, 0.25)"
              }}
            >
              <CheckCircle2 size={24} color="#10b981" />
            </div>
            <div>
              <h3 style={{ color: "#fff", fontSize: "1.15rem", marginBottom: "2px" }}>
                Order #{String(bannerOrderId).replace(/^#+/, "")} Confirmed!
              </h3>
              <p style={{ color: "#cbd5e1", fontSize: "0.85rem" }}>
                Tracking updates have been dispatched to your registered email &amp; phone.
              </p>
            </div>
          </div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
            <span className="badge badge-emerald" style={{ padding: "0.4rem 0.8rem", fontSize: "0.8rem" }}>
              Instant Fulfillment Queued
            </span>
            <button
              type="button"
              aria-label="Close notification"
              onClick={() => setBannerOrderId(null)}
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "50%",
                background: "rgba(255, 255, 255, 0.08)",
                color: "#f5f5f7",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                fontSize: "1rem",
                lineHeight: 1,
              }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h1 style={{ fontSize: "2.3rem", color: "#fff", marginBottom: "0.3rem" }}>My Order History</h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.92rem" }}>
          Track real-time shipment status, carrier tracking ID, and download GST invoices.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="glass-panel" style={{ padding: "4rem 2rem", textAlign: "center", borderRadius: "20px" }}>
          <Package size={48} color="#a78bfa" style={{ margin: "0 auto 1rem" }} />
          <h3 style={{ color: "#fff", fontSize: "1.4rem", marginBottom: "0.5rem" }}>No orders placed yet</h3>
          <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>Discover our new arrivals and place your first order.</p>
          <Link to="/shop" className="btn-primary">Browse Catalog</Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))",
            gap: "2.5rem",
            alignItems: "flex-start"
          }}
        >
          {/* Left Column: Order Cards List */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {ordersPagination.paginatedItems.map((order) => {
              const isSelected = selectedOrder?.id === order.id;
              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId((prev) => (prev === order.id ? null : order.id))}
                  className="glass-card"
                  style={{
                    padding: "1.5rem",
                    borderRadius: "18px",
                    cursor: "pointer",
                    border: isSelected ? "2px solid var(--accent-purple-light)" : "1px solid var(--border)",
                    background: isSelected ? "rgba(139, 92, 246, 0.12)" : "var(--bg-card)"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.85rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                        <strong style={{ color: "#fff", fontSize: "1.05rem" }}>{order.id}</strong>
                        <span
                          className={`badge ${order.status === "Delivered" || order.status === "Return Accepted" || order.status === "Replacement Accepted" || order.status === "Replacement Completed"
                            ? "badge-emerald"
                            : order.status === "Shipped" || order.status === "Out of Delivery"
                              ? "badge-cyan"
                              : "badge-purple"
                            }`}
                          style={
                            order.status === "Cancelled" ||
                              order.status === "Replacement Requested" ||
                              order.status === "Replacement Started" ||
                              order.status === "Replacement Rejected" ||
                              order.status === "Return Requested" ||
                              order.status === "Return Started" ||
                              order.status === "Return Rejected" ||
                              order.status === "Return Completed" ||
                              order.status === "Returned"
                              ? { background: "rgba(248, 113, 113, 0.16)", color: "#f87171", borderColor: "rgba(248, 113, 113, 0.35)" }
                              : undefined
                          }
                        >
                          {order.status}
                        </span>
                        {order.couponCode && (
                          <span
                            style={{
                              fontSize: "0.7rem",
                              fontWeight: 700,
                              color: "#c084fc",
                              background: "rgba(139, 92, 246, 0.16)",
                              border: "1px solid rgba(139, 92, 246, 0.35)",
                              padding: "1px 6px",
                              borderRadius: "6px",
                            }}
                          >
                            {order.couponCode}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>Placed on {order.orderDateTime || order.displayDate || order.date}</div>
                    </div>
                    <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "#fff" }}>
                      {formatINR(order.total)}
                    </div>
                  </div>

                  {/* Thumbnail snippet */}
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "1rem", paddingTop: "0.85rem", borderTop: "1px solid rgba(255, 255, 255, 0.05)" }}>
                    {order.items.slice(0, 3).map((item, i) => (
                      <img
                        key={i}
                        src={item.img}
                        alt={item.name}
                        style={{ width: "42px", height: "42px", borderRadius: "8px", objectFit: "cover" }}
                      />
                    ))}
                    <div
                      title={
                        (order.items || [])
                          .map((it, idx) => {
                            const prefix = order.items.length > 1 ? `${idx + 1}. ` : "";
                            const wrappedName = wrapTooltip(`${prefix}${it.name || ""}`, 44);
                            const variant = String(it.variant || it.color || it.selectedVariant || "").trim();
                            const qty = it.quantity ? `Qty: ${it.quantity}` : "";
                            const meta = [variant ? `Color: ${variant}` : "", qty].filter(Boolean).join(" | ");
                            return meta ? `${wrappedName}\n${meta}` : wrappedName;
                          })
                          .join("\n\n")
                      }
                      style={{
                        flex: 1,
                        minWidth: 0,
                        fontSize: "0.85rem",
                        color: "var(--text-secondary)",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        overflowWrap: "anywhere",
                        lineHeight: 1.35
                      }}
                    >
                      {order.items[0]?.name}
                      {order.items.length > 1 && ` +${order.items.length - 1} more`}
                    </div>
                    <ChevronRight size={18} color="var(--text-muted)" />
                  </div>
                </div>
              );
            })}
            <Pagination
              page={ordersPagination.page}
              totalItems={ordersPagination.totalItems}
              pageSize={ordersPagination.pageSize}
              onPageChange={ordersPagination.setPage}
              onPageSizeChange={ordersPagination.setPageSize}
            />
          </div>

          {/* Right Column: Active Order Tracking Timeline & Details */}
          {selectedOrder && (
            <div className="glass-panel responsive-sticky-panel" style={{ borderRadius: "24px", padding: "2rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.5rem" }}>
                <div>
                  <span style={{ fontSize: "0.8rem", color: "var(--accent-purple-light)", fontWeight: 700 }}>
                    SHIPMENT TRACKING DETAILS
                  </span>
                  <h3 style={{ fontSize: "1.4rem", color: "#fff" }}>{selectedOrder.id}</h3>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(null)}
                    aria-label="Close order details"
                    title="Close details"
                    style={{
                      width: "32px",
                      height: "32px",
                      borderRadius: "8px",
                      border: "1px solid rgba(255,255,255,0.16)",
                      background: "rgba(255,255,255,0.06)",
                      color: "#e2e8f0",
                      fontSize: "0.95rem",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-grid",
                      placeItems: "center",
                      flexShrink: 0,
                      order: 99,
                    }}
                  >
                    ✕
                  </button>
                  {(() => {
                    const st = String(selectedOrder.status || "").toLowerCase();
                    const isShippedOrAfter =
                      (selectedOrder.statusStep || 1) >= 2 ||
                      ["shipped", "out of delivery", "delivered", "cancelled", "cancel", "returned", "replacement requested", "replacement started", "replacement accepted", "replacement rejected", "replacement completed", "replace", "return requested", "return started", "return accepted", "return rejected", "return completed", "return", "refund"].includes(st);
                    const isDelivered = st === "delivered";

                    const orderHighlights = (selectedOrder.items || []).flatMap((it) => {
                      const live = products.find((p) => String(p.id) === String(it.productId || it.id));
                      return live && Array.isArray(live.highlights)
                        ? live.highlights
                        : Array.isArray(it.highlights)
                          ? it.highlights
                          : [];
                    });
                    const replacementLabel = orderHighlights.find((h) => /replacement/i.test(String(h)));
                    const returnLabel = orderHighlights.find((h) => /return/i.test(String(h)) && !/replacement/i.test(String(h)));

                    // Parse delivery date from statusHistory ('delivered' entry) with fallbacks
                    const getDeliveredTimestamp = (ord) => {
                      const hist = Array.isArray(ord?.statusHistory) ? ord.statusHistory : [];
                      const delivEntry = [...hist].reverse().find(
                        (h) => String(h?.status || "").toLowerCase() === "delivered"
                      );
                      const candidates = [
                        delivEntry?.timestamp,
                        ord?.deliveredAt,
                        ord?.date,
                        ord?.rawDate,
                        ord?.createdAt,
                      ];
                      for (const c of candidates) {
                        if (!c) continue;
                        const dt = new Date(c);
                        if (!Number.isNaN(dt.getTime())) return dt.getTime();
                      }
                      return null;
                    };
                    const getWindowDays = (label) => {
                      const m = String(label || "").match(/(\d+)\s*day/i);
                      return m ? Math.max(1, Number(m[1])) : 10;
                    };
                    // One-time policy: once a replacement or return has ever been requested/handled on this order, hide both buttons permanently
                    const hasUsedReturnOrReplace = (() => {
                      const hist = Array.isArray(selectedOrder?.statusHistory) ? selectedOrder.statusHistory : [];
                      if (
                        hist.some((h) => /replace|return|refund/i.test(String(h?.status || ""))) ||
                        /replace|return|refund/i.test(st) ||
                        Boolean(selectedOrder?.replacementUsed || selectedOrder?.returnUsed || selectedOrder?.returnReason || selectedOrder?.replacementReason)
                      ) {
                        return true;
                      }
                      return false;
                    })();

                    const deliveredMs = getDeliveredTimestamp(selectedOrder);
                    const DAY_MS = 24 * 60 * 60 * 1000;
                    const replaceWindowDays = getWindowDays(replacementLabel);
                    const returnWindowDays = getWindowDays(returnLabel);
                    const isReplaceExpired = deliveredMs !== null && Date.now() - deliveredMs > replaceWindowDays * DAY_MS;
                    const isReturnExpired = deliveredMs !== null && Date.now() - deliveredMs > returnWindowDays * DAY_MS;

                    return (
                      <>
                        {!isShippedOrAfter && (
                          <button
                            type="button"
                            disabled={cancellingId === selectedOrder.id}
                            title="Cancel this order"
                            onClick={async () => {
                              if (cancellingId === selectedOrder.id) return;
                              setCancellingId(selectedOrder.id);
                              try {
                                await cancelOrder(selectedOrder.id);
                              } finally {
                                setCancellingId(null);
                              }
                            }}
                            style={{
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              background: "rgba(248, 113, 113, 0.14)",
                              border: "1px solid rgba(248, 113, 113, 0.4)",
                              color: "#f87171",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: cancellingId === selectedOrder.id ? "wait" : "pointer",
                              opacity: cancellingId === selectedOrder.id ? 0.6 : 1,
                            }}
                          >
                            {cancellingId === selectedOrder.id ? "Cancelling..." : "Cancel Order"}
                          </button>
                        )}
                        {isDelivered && !hasUsedReturnOrReplace && replacementLabel && (
                          <button
                            type="button"
                            disabled={actionLoadingId === selectedOrder.id || isReplaceExpired}
                            title={
                              isReplaceExpired
                                ? `${replaceWindowDays}-day replacement window expired`
                                : replacementLabel
                            }
                            onClick={() => {
                              if (isReplaceExpired) return;
                              setActionNote("");
                              setActionAttachments([]);
                              setActionError("");
                              setActionModal({ orderId: selectedOrder.id, type: "replace", label: replacementLabel });
                            }}
                            style={{
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              background: isReplaceExpired ? "#f4f5f8" : "#111827",
                              border: isReplaceExpired ? "1px solid #d1d5db" : "1px solid #111827",
                              color: isReplaceExpired ? "#9ca3af" : "#ffffff",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: isReplaceExpired ? "not-allowed" : "pointer",
                              opacity: isReplaceExpired ? 0.6 : 1,
                            }}
                          >
                            {isReplaceExpired
                              ? `Replacement Expired (${replaceWindowDays} Days)`
                              : `Replace (${replacementLabel})`}
                          </button>
                        )}
                        {isDelivered && !hasUsedReturnOrReplace && returnLabel && (
                          <button
                            type="button"
                            disabled={actionLoadingId === selectedOrder.id || isReturnExpired}
                            title={
                              isReturnExpired
                                ? `${returnWindowDays}-day return window expired`
                                : returnLabel
                            }
                            onClick={() => {
                              if (isReturnExpired) return;
                              setActionNote("");
                              setActionAttachments([]);
                              setActionError("");
                              setActionModal({ orderId: selectedOrder.id, type: "return", label: returnLabel });
                            }}
                            style={{
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              background: isReturnExpired ? "#f4f5f8" : "#111827",
                              border: isReturnExpired ? "1px solid #d1d5db" : "1px solid #111827",
                              color: isReturnExpired ? "#9ca3af" : "#ffffff",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: isReturnExpired ? "not-allowed" : "pointer",
                              opacity: isReturnExpired ? 0.6 : 1,
                            }}
                          >
                            {isReturnExpired
                              ? `Return Expired (${returnWindowDays} Days)`
                              : `Return (${returnLabel})`}
                          </button>
                        )}
                        {isDelivered && (
                          <button
                            type="button"
                            onClick={() => {
                              setRatingValue(selectedOrder.rating || 5);
                              setRatingComment(selectedOrder.ratingComment || "");
                              setRatingModalOrderId(selectedOrder.id);
                            }}
                            style={{
                              padding: "0.45rem 0.85rem",
                              borderRadius: "8px",
                              background: selectedOrder.rating ? "rgba(245, 158, 11, 0.16)" : "rgba(251, 191, 36, 0.14)",
                              border: "1px solid rgba(251, 191, 36, 0.45)",
                              color: "#fbbf24",
                              fontSize: "0.8rem",
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            {selectedOrder.rating ? `★ ${selectedOrder.rating}.0 (Edit Review)` : "⭐ Rate & Review"}
                          </button>
                        )}
                      </>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => handleDownloadInvoice(selectedOrder)}
                    style={{
                      padding: "0.45rem 0.85rem",
                      borderRadius: "8px",
                      background: "rgba(255, 255, 255, 0.05)",
                      border: "1px solid var(--border)",
                      color: "var(--text-secondary)",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      cursor: "pointer"
                    }}
                  >
                    📄 Download Invoice
                  </button>
                </div>
              </div>

              {/* Progress Stepper Animation */}
              {(() => {
                const stLower = String(selectedOrder.status || "").toLowerCase();
                if (stLower === "cancelled" || stLower === "cancel") {
                  return (
                    <div
                      style={{
                        padding: "0.9rem 1.1rem",
                        borderRadius: "12px",
                        background: "rgba(248, 113, 113, 0.12)",
                        border: "1px solid rgba(248, 113, 113, 0.35)",
                        color: "#fca5a5",
                        fontSize: "0.86rem",
                        fontWeight: 600,
                        marginBottom: "1.5rem",
                      }}
                    >
                      Order Cancelled — This order will not be dispatched.
                    </div>
                  );
                }
                if (stLower.includes("replace") || stLower.includes("return") || stLower === "refund") {
                  const isAccepted = stLower === "return accepted" || stLower === "replacement accepted" || stLower === "replacement completed";
                  const isRejected = stLower === "return rejected" || stLower === "replacement rejected";
                  const isReplace = stLower.includes("replace");
                  return (
                    <div
                      style={{
                        padding: "0.9rem 1.1rem",
                        borderRadius: "12px",
                        background: isAccepted
                          ? "rgba(52, 211, 153, 0.12)"
                          : isRejected
                            ? "rgba(248, 113, 113, 0.12)"
                            : isReplace
                              ? "rgba(192, 132, 252, 0.14)"
                              : "rgba(251, 146, 60, 0.12)",
                        border: isAccepted
                          ? "1px solid rgba(52, 211, 153, 0.38)"
                          : isRejected
                            ? "1px solid rgba(248, 113, 113, 0.38)"
                            : isReplace
                              ? "1px solid rgba(192, 132, 252, 0.4)"
                              : "1px solid rgba(251, 146, 60, 0.35)",
                        color: isAccepted ? "#6ee7b7" : isRejected ? "#fca5a5" : isReplace ? "#e9d5ff" : "#fdba74",
                        fontSize: "0.86rem",
                        fontWeight: 600,
                        marginBottom: "1.5rem",
                      }}
                    >
                      {selectedOrder.status} —{" "}
                      {isAccepted
                        ? isReplace
                          ? "Your replacement request has been approved."
                          : "Your return request has been accepted."
                        : isRejected
                          ? isReplace
                            ? "Your replacement request was rejected."
                            : "Your return request was rejected."
                          : isReplace
                            ? "Replacement processing is active for this order."
                            : "Return/refund processing is active for this order."}
                    </div>
                  );
                }
                return (
                  <div style={{ padding: "1.5rem 0", marginBottom: "1.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", position: "relative", marginBottom: "0.75rem" }}>
                      {/* Background line */}
                      <div
                        style={{
                          position: "absolute",
                          top: "14px",
                          left: "5%",
                          right: "5%",
                          height: "3px",
                          background: "rgba(255, 255, 255, 0.1)",
                          zIndex: 1
                        }}
                      />
                      {/* Filled progress line */}
                      <div
                        style={{
                          position: "absolute",
                          top: "14px",
                          left: "5%",
                          width: `${((selectedOrder.statusStep - 1) / 3) * 90}%`,
                          height: "3px",
                          background: "linear-gradient(90deg, #8b5cf6, #34d399)",
                          zIndex: 2,
                          transition: "width 0.4s ease"
                        }}
                      />

                      {["Order Placed", "Shipped", "Out of Delivery", "Delivered"].map((step, idx) => {
                        const stepNum = idx + 1;
                        const isDone = selectedOrder.statusStep >= stepNum;
                        return (
                          <div key={step} style={{ zIndex: 3, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <div
                              style={{
                                width: "30px",
                                height: "30px",
                                borderRadius: "50%",
                                background: isDone ? "#10b981" : "var(--bg-secondary)",
                                border: isDone ? "2px solid #34d399" : "2px solid var(--border)",
                                color: "#fff",
                                fontSize: "0.75rem",
                                fontWeight: 800,
                                display: "grid",
                                placeItems: "center",
                                boxShadow: isDone ? "0 0 12px rgba(16, 185, 129, 0.5)" : "none"
                              }}
                            >
                              {isDone ? "✓" : stepNum}
                            </div>
                            <span className="order-timeline-step-label" style={{ fontSize: "0.75rem", color: isDone ? "#fff" : "var(--text-muted)", marginTop: "6px", fontWeight: isDone ? 700 : 500 }}>
                              {step}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Carrier & Tracking Meta */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                  padding: "1rem 1.25rem",
                  background: "rgba(255, 255, 255, 0.03)",
                  borderRadius: "12px",
                  border: "1px solid var(--border)",
                  gap: "1rem 1.25rem",
                  alignItems: "start",
                  marginBottom: "1.5rem",
                  fontSize: "0.85rem"
                }}
              >
                {selectedOrder.carrier && selectedOrder.showShippingToCustomer !== false && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Carrier Partner</span>
                    <strong style={{ color: "#fff", lineHeight: 1.35 }}>{selectedOrder.carrier}</strong>
                  </div>
                )}
                {selectedOrder.trackingNumber && selectedOrder.showTrackingToCustomer !== false && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Tracking Number</span>
                    <strong style={{ color: "#a78bfa", fontFamily: "monospace", lineHeight: 1.35 }}>{selectedOrder.trackingNumber}</strong>
                  </div>
                )}
                {selectedOrder.estimatedDelivery && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Estimated Delivery</span>
                    <strong style={{ color: "#34d399", lineHeight: 1.35 }}>{selectedOrder.estimatedDelivery}</strong>
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Payment Mode</span>
                  <strong style={{ color: "#fff", lineHeight: 1.35 }}>{selectedOrder.paymentMode}</strong>
                </div>
                {selectedOrder.trackingUrl && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px", alignItems: "flex-start" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Track Order</span>
                    <a
                      href={/^https?:\/\//i.test(selectedOrder.trackingUrl) ? selectedOrder.trackingUrl : `https://${selectedOrder.trackingUrl}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "3px 10px",
                        borderRadius: "6px",
                        background: "rgba(56, 189, 248, 0.14)",
                        border: "1px solid rgba(56, 189, 248, 0.35)",
                        color: "#38bdf8",
                        fontSize: "0.78rem",
                        fontWeight: 700,
                        textDecoration: "none",
                        lineHeight: 1.35,
                        whiteSpace: "nowrap",
                      }}
                    >
                      Track Shipment ↗
                    </a>
                  </div>
                )}
              </div>

              {/* Tracking History (Collapsible Dropdown) */}
              {Array.isArray(selectedOrder.statusHistory) && selectedOrder.statusHistory.length > 0 && (
                <div
                  style={{
                    marginBottom: "24px",
                    borderTop: "1px solid var(--border)",
                    borderBottom: "1px solid var(--border)",
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={showTrackingHistory}
                    onClick={() => setShowTrackingHistory((prev) => !prev)}
                    style={{
                      width: "100%",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      padding: "12px 0",
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "var(--text-primary)",
                      textAlign: "left",
                    }}
                  >
                    <span style={{ fontSize: "0.9rem", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "8px" }}>
                      <span>Tracking History</span>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          color: "var(--text-muted)",
                        }}
                      >
                        ({selectedOrder.statusHistory.length})
                      </span>
                    </span>
                    <ChevronDown
                      size={18}
                      strokeWidth={1.75}
                      color="var(--text-secondary)"
                      style={{
                        transform: showTrackingHistory ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 180ms ease-out",
                        flexShrink: 0,
                      }}
                    />
                  </button>
                  {showTrackingHistory && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", paddingBottom: "16px" }}>
                    {selectedOrder.statusHistory.map((entry, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "3px",
                          fontSize: "0.82rem",
                          paddingLeft: "10px",
                          borderLeft: idx === selectedOrder.statusHistory.length - 1 ? "2px solid #34d399" : "2px solid rgba(139, 92, 246, 0.45)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                          <span style={{ color: "#fff", fontWeight: 600 }}>
                            {entry.label || entry.status}
                          </span>
                          <span style={{ color: "var(--text-muted)", fontSize: "0.76rem", whiteSpace: "nowrap" }}>
                            {entry.dateTime || (entry.timestamp ? formatDateTimeDDMMYYYY(entry.timestamp) : "")}
                          </span>
                        </div>
                        {entry.note && (
                          <div style={{ fontSize: "0.76rem", color: "#cbd5e1", lineHeight: 1.4 }}>
                            Note: {entry.note}
                          </div>
                        )}
                        {Array.isArray(entry.attachments) && entry.attachments.length > 0 && (
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
                            {entry.attachments.map((att, aIdx) =>
                              att.type === "video" ? (
                                <button
                                  key={aIdx}
                                  type="button"
                                  onClick={() => setMediaPreview({ list: entry.attachments, idx: aIdx })}
                                  title="Click to preview video"
                                  style={{ position: "relative", padding: 0, border: "none", background: "transparent", cursor: "pointer", borderRadius: "8px", overflow: "hidden" }}
                                >
                                  <video
                                    src={att.dataUrl}
                                    muted
                                    style={{ width: "110px", height: "72px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)", display: "block" }}
                                  />
                                  <span style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "rgba(0,0,0,0.35)", color: "#fff", fontSize: "1.1rem" }}>▶</span>
                                </button>
                              ) : (
                                <button
                                  key={aIdx}
                                  type="button"
                                  onClick={() => setMediaPreview({ list: entry.attachments, idx: aIdx })}
                                  title="Click to preview image"
                                  style={{ padding: 0, border: "none", background: "transparent", cursor: "pointer", borderRadius: "8px", overflow: "hidden" }}
                                >
                                  <img
                                    src={att.dataUrl}
                                    alt={att.name || "Attachment"}
                                    style={{ width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)", display: "block" }}
                                  />
                                </button>
                              )
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  )}
                </div>
              )}

              {/* Delivery Address */}
              <div style={{ marginBottom: "1.5rem" }}>
                <h4 style={{ color: "#fff", fontSize: "0.95rem", marginBottom: "0.4rem" }}>Shipping Destination:</h4>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.5 }}>
                  <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "4px" }}>
                    <strong>
                      {selectedOrder.shippingAddress?.name || selectedOrder.shippingAddress?.recipientName || "Customer"}
                    </strong>
                    {(selectedOrder.shippingAddress?.title || selectedOrder.shippingAddress?.label) && (
                      <span className="badge badge-purple" style={{ fontSize: "0.7rem", lineHeight: 1, display: "inline-flex", alignItems: "center" }}>
                        {selectedOrder.shippingAddress.title || selectedOrder.shippingAddress.label}
                      </span>
                    )}
                    {selectedOrder.shippingAddress?.phone && (
                      <span>• {selectedOrder.shippingAddress.phone}</span>
                    )}
                  </div>
                  <div>
                    {[
                      selectedOrder.shippingAddress?.address,
                      selectedOrder.shippingAddress?.city,
                      selectedOrder.shippingAddress?.state,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                    {selectedOrder.shippingAddress?.pincode ? ` - ${selectedOrder.shippingAddress.pincode}` : ""}
                  </div>
                </div>
              </div>

              {/* Ordered Items Breakdown */}
              <div>
                <h4 style={{ color: "#fff", fontSize: "0.95rem", marginBottom: "0.75rem" }}>Items in this parcel:</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                  {selectedOrder.items.map((item, idx) => {
                    const targetProductId = item.productId || item.id;
                    const rowContent = (
                      <>
                        <img src={item.img} alt={item.name} style={{ width: "36px", height: "36px", borderRadius: "8px", objectFit: "cover", flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            title={wrapTooltip(item.name)}
                            style={{
                              color: "#fff",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              overflowWrap: "anywhere",
                              lineHeight: 1.35
                            }}
                          >
                            {item.name}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                            <span>Qty: {item.quantity}</span>
                            {(item.variant || item.color || item.selectedVariant) && (
                              <span
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  padding: "1px 8px",
                                  borderRadius: "9999px",
                                  background: "rgba(10, 132, 255, 0.14)",
                                  color: "#64d2ff",
                                  fontSize: "0.72rem",
                                  fontWeight: 600,
                                  lineHeight: 1.4,
                                }}
                              >
                                Color: {item.variant || item.color || item.selectedVariant}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, color: "#a78bfa", flexShrink: 0 }}>{formatINR(item.price * item.quantity)}</div>
                      </>
                    );

                    return targetProductId ? (
                      <Link
                        key={idx}
                        to={`/product/${encodeURIComponent(targetProductId)}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          fontSize: "0.85rem",
                          textDecoration: "none",
                          padding: "6px 8px",
                          margin: "0 -8px",
                          borderRadius: "10px",
                          transition: "background 0.2s ease",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = "rgba(139, 92, 246, 0.12)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = "transparent";
                        }}
                      >
                        {rowContent}
                      </Link>
                    ) : (
                      <div key={idx} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "0.85rem", padding: "6px 0" }}>
                        {rowContent}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Price & Coupon Summary */}
              <div style={{ marginTop: "1.25rem", paddingTop: "1rem", borderTop: "1px solid var(--border)", display: "flex", flexDirection: "column", gap: "0.45rem", fontSize: "0.85rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)" }}>
                  <span>Subtotal</span>
                  <span style={{ color: "#fff", fontWeight: 600 }}>
                    {formatINR(selectedOrder.subtotal ?? selectedOrder.total ?? selectedOrder.numericAmount ?? 0)}
                  </span>
                </div>
                {(selectedOrder.couponCode || Number(selectedOrder.discount || 0) > 0) && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                    <span style={{ color: "var(--text-secondary)", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                      <span>Coupon Applied:</span>
                      {selectedOrder.couponCode && (
                        <span
                          style={{
                            fontSize: "0.72rem",
                            fontWeight: 700,
                            color: "#c084fc",
                            background: "rgba(139, 92, 246, 0.16)",
                            border: "1px solid rgba(139, 92, 246, 0.35)",
                            padding: "1px 6px",
                            borderRadius: "6px",
                          }}
                        >
                          {selectedOrder.couponCode}
                        </span>
                      )}
                    </span>
                    <span style={{ color: "#34d399", fontWeight: 700 }}>
                      -{formatINR(selectedOrder.discount || 0)}
                    </span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", color: "var(--text-secondary)" }}>
                  <span>Shipping</span>
                  <span style={{ color: Number(selectedOrder.shipping || 0) > 0 ? "#fff" : "#34d399", fontWeight: 600 }}>
                    {Number(selectedOrder.shipping || 0) > 0 ? formatINR(selectedOrder.shipping) : "FREE"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "0.45rem", marginTop: "0.25rem", borderTop: "1px dashed var(--border)", fontWeight: 800, fontSize: "0.98rem" }}>
                  <span style={{ color: "#fff" }}>Total</span>
                  <span style={{ color: "#a78bfa" }}>
                    {formatINR(selectedOrder.total ?? selectedOrder.numericAmount ?? 0)}
                  </span>
                </div>
              </div>

              {/* Customer Rating & Review Summary */}
              {selectedOrder.rating && (
                <div
                  style={{
                    marginTop: "1.25rem",
                    padding: "0.95rem 1.1rem",
                    borderRadius: "12px",
                    background: "rgba(245, 158, 11, 0.08)",
                    border: "1px solid rgba(245, 158, 11, 0.3)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: selectedOrder.ratingComment ? "0.4rem" : 0 }}>
                    <span style={{ color: "#fff", fontSize: "0.85rem", fontWeight: 700 }}>Your Rating &amp; Review</span>
                    <span style={{ color: "#fbbf24", fontWeight: 700, fontSize: "0.9rem" }}>
                      {"★".repeat(selectedOrder.rating)}{"☆".repeat(5 - selectedOrder.rating)} ({selectedOrder.rating}.0)
                    </span>
                  </div>
                  {selectedOrder.ratingComment && (
                    <p style={{ color: "#cbd5e1", fontSize: "0.82rem", margin: 0, lineHeight: 1.45 }}>
                      “{selectedOrder.ratingComment}”
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Return / Replace Reason Note Modal */}
      {actionModal && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionModal(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            zIndex: 9999,
            padding: "1.5rem",
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "480px",
              maxHeight: "90vh",
              overflowY: "auto",
              borderRadius: "18px",
              padding: "1.5rem",
              background: "#131b2e",
              border: "1px solid rgba(139, 92, 246, 0.4)",
            }}
          >
            <h3 style={{ color: "#fff", fontSize: "1.15rem", marginBottom: "0.35rem" }}>
              {actionModal.type === "replace" ? "Request Replacement" : "Request Return"}
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>
              {actionModal.label} • Order {actionModal.orderId}
            </p>
            {actionError && (
              <div
                style={{
                  padding: "0.6rem 0.85rem",
                  borderRadius: "8px",
                  background: "rgba(239, 68, 68, 0.14)",
                  border: "1px solid rgba(239, 68, 68, 0.4)",
                  color: "#fca5a5",
                  fontSize: "0.8rem",
                  marginBottom: "0.85rem",
                }}
              >
                ⚠️ {actionError}
              </div>
            )}
            <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px" }}>
              Reason / Note <span style={{ color: "#ef4444" }}>*</span>
            </label>
            <textarea
              rows={3}
              value={actionNote}
              onChange={(e) => {
                setActionNote(e.target.value);
                if (actionError) setActionError("");
              }}
              placeholder="e.g., Damaged item received, wrong variant, size issue..."
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.05)",
                border: actionError && !actionNote.trim() ? "1px solid #ef4444" : "1px solid var(--border)",
                color: "#fff",
                fontSize: "0.85rem",
                resize: "vertical",
                marginBottom: "1rem",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600 }}>
                Photo / Video Attachments <span style={{ color: "#ef4444" }}>*</span>
              </label>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                {actionAttachments.length}/5 (Min 1, Max 5)
              </span>
            </div>
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              disabled={actionAttachments.length >= 5}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = "";
                if (files.length === 0) return;
                const invalid = files.find(
                  (f) => !String(f.type || "").startsWith("image/") && !String(f.type || "").startsWith("video/")
                );
                if (invalid) {
                  setActionError("Only photo and video files are allowed.");
                  return;
                }
                if (actionAttachments.length + files.length > 5) {
                  setActionError("Maximum 5 attachments allowed.");
                  return;
                }
                setActionError("");
                files.forEach((file) => {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const dataUrl = ev.target?.result;
                    if (!dataUrl) return;
                    setActionAttachments((prev) => {
                      if (prev.length >= 5) return prev;
                      return [
                        ...prev,
                        {
                          name: file.name,
                          type: String(file.type || "").startsWith("video/") ? "video" : "image",
                          dataUrl,
                        },
                      ];
                    });
                  };
                  reader.readAsDataURL(file);
                });
              }}
              style={{
                width: "100%",
                padding: "0.55rem 0.75rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.04)",
                border: actionError && actionAttachments.length === 0 ? "1px solid #ef4444" : "1px dashed rgba(139, 92, 246, 0.45)",
                color: "#cbd5e1",
                fontSize: "0.8rem",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
              }}
            />

            {actionAttachments.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "1rem" }}>
                {actionAttachments.map((att, idx) => (
                  <div key={idx} style={{ position: "relative", width: "72px", height: "72px" }}>
                    {att.type === "video" ? (
                      <video
                        src={att.dataUrl}
                        style={{ width: "72px", height: "72px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    ) : (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        style={{ width: "72px", height: "72px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setActionAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove attachment"
                      style={{
                        position: "absolute",
                        top: "-6px",
                        right: "-6px",
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background: "#ef4444",
                        color: "#fff",
                        border: "none",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={actionLoadingId === actionModal.orderId}
                onClick={async () => {
                  if (!actionNote.trim()) {
                    setActionError("Please enter a reason / note.");
                    return;
                  }
                  if (actionAttachments.length < 1) {
                    setActionError("Please attach at least 1 photo or video (max 5).");
                    return;
                  }
                  const { orderId, type } = actionModal;
                  setActionLoadingId(orderId);
                  setActionError("");
                  try {
                    await requestOrderAction(orderId, type, actionNote, actionAttachments);
                    setActionModal(null);
                    setActionNote("");
                    setActionAttachments([]);
                  } catch (err) {
                    setActionError(err?.message || "Failed to submit request. Please try again.");
                  } finally {
                    setActionLoadingId(null);
                  }
                }}
                style={{ padding: "0.5rem 1.15rem", fontSize: "0.84rem" }}
              >
                {actionLoadingId === actionModal.orderId ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Attachment Media Lightbox Modal */}
      {mediaPreview && mediaPreview.list?.[mediaPreview.idx] && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaPreview(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "1.5rem",
          }}
        >
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "88vh", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => setMediaPreview(null)}
              style={{
                position: "absolute",
                top: "-14px",
                right: "-14px",
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "#ef4444",
                color: "#fff",
                border: "none",
                fontSize: "1rem",
                fontWeight: 700,
                cursor: "pointer",
                zIndex: 2,
              }}
            >
              ✕
            </button>
            {mediaPreview.list[mediaPreview.idx].type === "video" ? (
              <video
                src={mediaPreview.list[mediaPreview.idx].dataUrl}
                controls
                autoPlay
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", background: "#000" }}
              />
            ) : (
              <img
                src={mediaPreview.list[mediaPreview.idx].dataUrl}
                alt={mediaPreview.list[mediaPreview.idx].name || "Attachment"}
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", objectFit: "contain" }}
              />
            )}
            {mediaPreview.list.length > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", color: "#fff", fontSize: "0.85rem" }}>
                <button
                  type="button"
                  onClick={() => setMediaPreview((p) => ({ ...p, idx: (p.idx - 1 + p.list.length) % p.list.length }))}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  ← Prev
                </button>
                <span>{mediaPreview.idx + 1} / {mediaPreview.list.length}</span>
                <button
                  type="button"
                  onClick={() => setMediaPreview((p) => ({ ...p, idx: (p.idx + 1) % p.list.length }))}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
      {/* Rate & Review Modal */}
      {ratingModalOrderId && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setRatingModalOrderId(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            zIndex: 9999,
            padding: "1.5rem",
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "440px",
              borderRadius: "18px",
              padding: "1.5rem",
              background: "#131b2e",
              border: "1px solid rgba(251, 191, 36, 0.4)",
            }}
          >
            <h3 style={{ color: "#fff", fontSize: "1.15rem", marginBottom: "0.35rem" }}>
              Rate &amp; Review Order
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>
              Order {ratingModalOrderId}
            </p>
            <div style={{ display: "flex", gap: "8px", marginBottom: "1rem" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingValue(star)}
                  style={{
                    fontSize: "1.6rem",
                    lineHeight: 1,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: star <= ratingValue ? "#fbbf24" : "rgba(255, 255, 255, 0.2)",
                    padding: "2px 4px",
                  }}
                >
                  ★
                </button>
              ))}
            </div>
            <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px" }}>
              Your Review (Optional)
            </label>
            <textarea
              rows={3}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Share your experience with the product and delivery..."
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--border)",
                color: "#fff",
                fontSize: "0.85rem",
                resize: "vertical",
                marginBottom: "1rem",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600 }}>
                Photo / Video Attachments (Optional)
              </label>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                {ratingAttachments.length}/5 (Max 5)
              </span>
            </div>
            {ratingError && (
              <div style={{ color: "#fca5a5", fontSize: "0.78rem", marginBottom: "0.5rem" }}>
                ⚠️ {ratingError}
              </div>
            )}
            <input
              type="file"
              accept="image/*,video/*,.heic,.heif,.avif,.mkv,.avi,.mov,.wmv,.flv,.3gp,.m4v"
              multiple
              disabled={ratingAttachments.length >= 5}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = "";
                if (files.length === 0) return;
                const isVideoFile = (f) =>
                  String(f.type || "").startsWith("video/") ||
                  /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v|3gp|mpeg|mpg|ogv)$/i.test(f.name || "");
                const isImageFile = (f) =>
                  String(f.type || "").startsWith("image/") ||
                  /\.(jpg|jpeg|png|gif|webp|bmp|svg|heic|heif|avif|tiff|tif|ico)$/i.test(f.name || "");
                const invalid = files.find((f) => !isImageFile(f) && !isVideoFile(f));
                if (invalid) {
                  setRatingError("Only photo and video files are allowed.");
                  return;
                }
                if (ratingAttachments.length + files.length > 5) {
                  setRatingError("Maximum 5 attachments allowed.");
                  return;
                }
                setRatingError("");
                files.forEach((file) => {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const dataUrl = ev.target?.result;
                    if (!dataUrl) return;
                    setRatingAttachments((prev) => {
                      if (prev.length >= 5) return prev;
                      return [
                        ...prev,
                        {
                          name: file.name,
                          type: isVideoFile(file) ? "video" : "image",
                          dataUrl,
                        },
                      ];
                    });
                  };
                  reader.readAsDataURL(file);
                });
              }}
              style={{
                width: "100%",
                padding: "0.55rem 0.75rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px dashed rgba(139, 92, 246, 0.45)",
                color: "#cbd5e1",
                fontSize: "0.8rem",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
              }}
            />
            {ratingAttachments.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "1rem" }}>
                {ratingAttachments.map((att, idx) => (
                  <div key={idx} style={{ position: "relative", width: "64px", height: "64px" }}>
                    {att.type === "video" ? (
                      <video
                        src={att.dataUrl}
                        style={{ width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    ) : (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        style={{ width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setRatingAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove attachment"
                      style={{
                        position: "absolute",
                        top: "-6px",
                        right: "-6px",
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background: "#ef4444",
                        color: "#fff",
                        border: "none",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                onClick={() => setRatingModalOrderId(null)}
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={ratingSubmitting}
                onClick={async () => {
                  setRatingSubmitting(true);
                  try {
                    await submitOrderRating(ratingModalOrderId, ratingValue, ratingComment, ratingAttachments);
                    setRatingModalOrderId(null);
                    setRatingAttachments([]);
                    setRatingError("");
                  } finally {
                    setRatingSubmitting(false);
                  }
                }}
                style={{ padding: "0.5rem 1.15rem", fontSize: "0.84rem" }}
              >
                {ratingSubmitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Attachment Media Lightbox Modal */}
      {mediaPreview && mediaPreview.list?.[mediaPreview.idx] && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaPreview(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 10000,
            padding: "1.5rem",
          }}
        >
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "88vh", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.75rem" }}>
            <button
              type="button"
              onClick={() => setMediaPreview(null)}
              style={{
                position: "absolute",
                top: "-14px",
                right: "-14px",
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                background: "#ef4444",
                color: "#fff",
                border: "none",
                fontSize: "1rem",
                fontWeight: 700,
                cursor: "pointer",
                zIndex: 2,
              }}
            >
              ✕
            </button>
            {mediaPreview.list[mediaPreview.idx].type === "video" ? (
              <video
                src={mediaPreview.list[mediaPreview.idx].dataUrl}
                controls
                autoPlay
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", background: "#000" }}
              />
            ) : (
              <img
                src={mediaPreview.list[mediaPreview.idx].dataUrl}
                alt={mediaPreview.list[mediaPreview.idx].name || "Attachment"}
                style={{ maxWidth: "85vw", maxHeight: "78vh", borderRadius: "12px", objectFit: "contain" }}
              />
            )}
            {mediaPreview.list.length > 1 && (
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", color: "#fff", fontSize: "0.85rem" }}>
                <button
                  type="button"
                  onClick={() => setMediaPreview((p) => ({ ...p, idx: (p.idx - 1 + p.list.length) % p.list.length }))}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  ← Prev
                </button>
                <span>{mediaPreview.idx + 1} / {mediaPreview.list.length}</span>
                <button
                  type="button"
                  onClick={() => setMediaPreview((p) => ({ ...p, idx: (p.idx + 1) % p.list.length }))}
                  style={{ padding: "0.35rem 0.85rem", borderRadius: "8px", background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.2)", cursor: "pointer" }}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
      {/* Rate & Review Modal */}
      {ratingModalOrderId && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setRatingModalOrderId(null);
          }}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(10, 14, 26, 0.72)",
            backdropFilter: "blur(6px)",
            display: "grid",
            placeItems: "center",
            zIndex: 9999,
            padding: "1.5rem",
          }}
        >
          <div
            className="glass-panel"
            style={{
              width: "100%",
              maxWidth: "440px",
              borderRadius: "18px",
              padding: "1.5rem",
              background: "#131b2e",
              border: "1px solid rgba(251, 191, 36, 0.4)",
            }}
          >
            <h3 style={{ color: "#fff", fontSize: "1.15rem", marginBottom: "0.35rem" }}>
              Rate &amp; Review Order
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "1rem" }}>
              Order {ratingModalOrderId}
            </p>
            <div style={{ display: "flex", gap: "8px", marginBottom: "1rem" }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingValue(star)}
                  style={{
                    fontSize: "1.6rem",
                    lineHeight: 1,
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    color: star <= ratingValue ? "#fbbf24" : "rgba(255, 255, 255, 0.2)",
                    padding: "2px 4px",
                  }}
                >
                  ★
                </button>
              ))}
            </div>
            <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600, marginBottom: "6px" }}>
              Your Review (Optional)
            </label>
            <textarea
              rows={3}
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Share your experience with the product and delivery..."
              style={{
                width: "100%",
                padding: "0.7rem 0.85rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.05)",
                border: "1px solid var(--border)",
                color: "#fff",
                fontSize: "0.85rem",
                resize: "vertical",
                marginBottom: "1rem",
                boxSizing: "border-box",
              }}
            />

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label style={{ color: "var(--text-secondary)", fontSize: "0.82rem", fontWeight: 600 }}>
                Photo / Video Attachments (Optional)
              </label>
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                {ratingAttachments.length}/5 (Max 5)
              </span>
            </div>
            {ratingError && (
              <div style={{ color: "#fca5a5", fontSize: "0.78rem", marginBottom: "0.5rem" }}>
                ⚠️ {ratingError}
              </div>
            )}
            <input
              type="file"
              accept="image/*,video/*,.heic,.heif,.avif,.mkv,.avi,.mov,.wmv,.flv,.3gp,.m4v"
              multiple
              disabled={ratingAttachments.length >= 5}
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                e.target.value = "";
                if (files.length === 0) return;
                const isVideoFile = (f) =>
                  String(f.type || "").startsWith("video/") ||
                  /\.(mp4|mov|avi|mkv|webm|flv|wmv|m4v|3gp|mpeg|mpg|ogv)$/i.test(f.name || "");
                const isImageFile = (f) =>
                  String(f.type || "").startsWith("image/") ||
                  /\.(jpg|jpeg|png|gif|webp|bmp|svg|heic|heif|avif|tiff|tif|ico)$/i.test(f.name || "");
                const invalid = files.find((f) => !isImageFile(f) && !isVideoFile(f));
                if (invalid) {
                  setRatingError("Only photo and video files are allowed.");
                  return;
                }
                if (ratingAttachments.length + files.length > 5) {
                  setRatingError("Maximum 5 attachments allowed.");
                  return;
                }
                setRatingError("");
                files.forEach((file) => {
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    const dataUrl = ev.target?.result;
                    if (!dataUrl) return;
                    setRatingAttachments((prev) => {
                      if (prev.length >= 5) return prev;
                      return [
                        ...prev,
                        {
                          name: file.name,
                          type: isVideoFile(file) ? "video" : "image",
                          dataUrl,
                        },
                      ];
                    });
                  };
                  reader.readAsDataURL(file);
                });
              }}
              style={{
                width: "100%",
                padding: "0.55rem 0.75rem",
                borderRadius: "10px",
                background: "rgba(255, 255, 255, 0.04)",
                border: "1px dashed rgba(139, 92, 246, 0.45)",
                color: "#cbd5e1",
                fontSize: "0.8rem",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
              }}
            />
            {ratingAttachments.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "1rem" }}>
                {ratingAttachments.map((att, idx) => (
                  <div key={idx} style={{ position: "relative", width: "64px", height: "64px" }}>
                    {att.type === "video" ? (
                      <video
                        src={att.dataUrl}
                        style={{ width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    ) : (
                      <img
                        src={att.dataUrl}
                        alt={att.name}
                        style={{ width: "64px", height: "64px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => setRatingAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      title="Remove attachment"
                      style={{
                        position: "absolute",
                        top: "-6px",
                        right: "-6px",
                        width: "20px",
                        height: "20px",
                        borderRadius: "50%",
                        background: "#ef4444",
                        color: "#fff",
                        border: "none",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        cursor: "pointer",
                        display: "grid",
                        placeItems: "center",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.6rem" }}>
              <button
                type="button"
                onClick={() => setRatingModalOrderId(null)}
                style={{
                  padding: "0.5rem 1rem",
                  borderRadius: "8px",
                  background: "rgba(255, 255, 255, 0.06)",
                  border: "1px solid var(--border)",
                  color: "var(--text-secondary)",
                  fontSize: "0.84rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={ratingSubmitting}
                onClick={async () => {
                  setRatingSubmitting(true);
                  try {
                    await submitOrderRating(ratingModalOrderId, ratingValue, ratingComment, ratingAttachments);
                    setRatingModalOrderId(null);
                    setRatingAttachments([]);
                    setRatingError("");
                  } finally {
                    setRatingSubmitting(false);
                  }
                }}
                style={{ padding: "0.5rem 1.15rem", fontSize: "0.84rem" }}
              >
                {ratingSubmitting ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
