import React, { useState, useEffect } from "react";
import { apiFetch } from "../api/client";
import Pagination, { usePagination } from "./Pagination";

export default function PageSettingsPage({ onSettingsChange, embedded = false }) {
  const [trackingPageEnabled, setTrackingPageEnabled] = useState(true);
  const [lowStockAlerts, setLowStockAlerts] = useState({
    enabled: true,
    warningThreshold: "10",
    criticalThreshold: "5",
  });
  const [defaultDeliveryCharge, setDefaultDeliveryCharge] = useState({
    enabled: true,
    amount: "99",
  });
  const [categories, setCategories] = useState([]);
  const categoriesPagination = usePagination(categories, 10);
  const [chargesMap, setChargesMap] = useState({});
  const [rowErrors, setRowErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");
  const [openSections, setOpenSections] = useState({
    tracking: false,
    lowStock: false,
    delivery: false,
  });

  const toggleSection = (key) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const enabledDeliveryCount = Object.values(chargesMap).filter((c) => c.enabled).length;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2800);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      apiFetch("/settings").catch(() => ({ trackingPageEnabled: true, deliveryCharges: [] })),
      apiFetch("/categories").catch(() => []),
    ])
      .then(([settings, cats]) => {
        if (!active) return;
        const enabled = settings?.trackingPageEnabled !== false;
        setTrackingPageEnabled(enabled);
        if (settings?.lowStockAlerts) {
          setLowStockAlerts({
            enabled: settings.lowStockAlerts.enabled !== false,
            warningThreshold: String(settings.lowStockAlerts.warningThreshold ?? 10),
            criticalThreshold: String(settings.lowStockAlerts.criticalThreshold ?? 5),
          });
        }
        if (settings?.defaultDeliveryCharge) {
          setDefaultDeliveryCharge({
            enabled: settings.defaultDeliveryCharge.enabled !== false,
            amount: String(settings.defaultDeliveryCharge.amount ?? 99),
          });
        }

        const list = Array.isArray(cats) ? cats : [];
        setCategories(list);

        const map = {};
        const saved = Array.isArray(settings?.deliveryCharges) ? settings.deliveryCharges : [];
        for (const c of list) {
          const cid = String(c.id ?? c.name);
          const match = saved.find(
            (s) => String(s.categoryId) === cid || (s.categoryName && s.categoryName === c.name)
          );
          const chargeType = match?.chargeType === "amount" ? "amount" : "percent";
          map[cid] = {
            categoryId: cid,
            categoryName: c.name,
            enabled: Boolean(match?.enabled),
            chargeType,
            percent: match?.percent ? String(match.percent) : "",
            amount: match?.amount ? String(match.amount) : "",
          };
        }
        setChargesMap(map);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const persistSettings = async (
    nextTracking,
    nextMap,
    message,
    nextLowStock = lowStockAlerts,
    nextDefaultCharge = defaultDeliveryCharge
  ) => {
    setSaving(true);
    const deliveryCharges = Object.values(nextMap).map((item) => ({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      enabled: Boolean(item.enabled),
      chargeType: item.chargeType === "amount" ? "amount" : "percent",
      percent: item.chargeType === "percent" ? Math.max(0, Math.min(100, Number(item.percent) || 0)) : 0,
      amount: item.chargeType === "amount" ? Math.max(0, Number(item.amount) || 0) : 0,
    }));
    const lowStockPayload = {
      enabled: nextLowStock.enabled !== false,
      warningThreshold: Math.max(1, Number(nextLowStock.warningThreshold) || 10),
      criticalThreshold: Math.max(1, Number(nextLowStock.criticalThreshold) || 5),
    };
    const defaultChargePayload = {
      enabled: nextDefaultCharge.enabled !== false,
      amount: Math.max(0, Number(nextDefaultCharge.amount) || 0),
    };
    try {
      const updated = await apiFetch("/settings", {
        method: "PUT",
        body: JSON.stringify({
          trackingPageEnabled: nextTracking,
          deliveryCharges,
          lowStockAlerts: lowStockPayload,
          defaultDeliveryCharge: defaultChargePayload,
        }),
      });
      if (onSettingsChange) onSettingsChange(updated);
      if (message) showToast(message);
    } catch {
      showToast("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTracking = async () => {
    const next = !trackingPageEnabled;
    setTrackingPageEnabled(next);
    await persistSettings(
      next,
      chargesMap,
      next ? "Website Tracking page is now visible" : "Website Tracking page is now hidden"
    );
  };

  const handleCategoryToggle = (cid) => {
    setChargesMap((prev) => ({
      ...prev,
      [cid]: { ...prev[cid], enabled: !prev[cid]?.enabled },
    }));
    setRowErrors((prev) => ({ ...prev, [cid]: "" }));
  };

  const handleChargeTypeChange = (cid, nextType) => {
    setChargesMap((prev) => ({
      ...prev,
      [cid]: {
        ...prev[cid],
        chargeType: nextType,
        percent: nextType === "percent" ? prev[cid]?.percent || "" : "",
        amount: nextType === "amount" ? prev[cid]?.amount || "" : "",
      },
    }));
    setRowErrors((prev) => ({ ...prev, [cid]: "" }));
  };

  const handleValueChange = (cid, field, val) => {
    const sanitized = val.replace(/[^0-9.]/g, "");
    // Prevent entering more than 100% in percentage mode
    if (field === "percent" && sanitized !== "" && Number(sanitized) > 100) {
      setRowErrors((prev) => ({ ...prev, [cid]: "Percentage cannot exceed 100%" }));
      return;
    }
    setChargesMap((prev) => ({
      ...prev,
      [cid]: {
        ...prev[cid],
        [field]: sanitized,
        // Mutually exclusive: typing in one clears the other
        ...(field === "percent" ? { amount: "", chargeType: "percent" } : { percent: "", chargeType: "amount" }),
      },
    }));
    if (rowErrors[cid]) setRowErrors((prev) => ({ ...prev, [cid]: "" }));
  };

  const handleSaveDelivery = async () => {
    const errs = {};
    for (const item of Object.values(chargesMap)) {
      if (!item.enabled) continue;
      const pct = Number(item.percent);
      const amt = Number(item.amount);
      const hasPct = item.chargeType === "percent" && item.percent !== "" && pct > 0;
      const hasAmt = item.chargeType === "amount" && item.amount !== "" && amt > 0;
      if (!hasPct && !hasAmt) {
        errs[item.categoryId] =
          item.chargeType === "amount"
            ? "Amount (₹) is required"
            : "Percentage (%) is required";
      } else if (hasPct && pct > 100) {
        errs[item.categoryId] = "Percentage cannot exceed 100%";
      }
    }
    if (Object.keys(errs).length > 0) {
      setRowErrors(errs);
      return;
    }
    setRowErrors({});
    await persistSettings(
      trackingPageEnabled,
      chargesMap,
      "Category delivery charges saved!"
    );
  };

  return (
    <div className={embedded ? "" : "page-container"} style={embedded ? undefined : { maxWidth: "980px" }}>
      {/* Header */}
      {!embedded && (
        <div className="page-header">
          <div className="page-header-left">
            <h1 className="page-title">Admin Settings</h1>
            <p className="page-subtitle">
              Control Admin page visibility and configure category-wise delivery charges (% or ₹)
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div
          style={{
            marginBottom: "1.25rem",
            padding: "0.75rem 1.1rem",
            borderRadius: "10px",
            background: "rgba(16, 185, 129, 0.14)",
            border: "1px solid rgba(16, 185, 129, 0.35)",
            color: "#34d399",
            fontWeight: 600,
            fontSize: "0.88rem",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <span>✓</span>
          <span>{toast}</span>
        </div>
      )}

      {loading ? (
        <div className="stat-card" style={{ padding: "2.5rem", textAlign: "center", color: "var(--text-muted)" }}>
          Loading admin settings...
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* 1. Website Tracking Page Toggle (Direct switch — no collapse needed) */}
          <div className="stat-card" style={{ padding: "1.25rem 1.5rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
              }}
            >
              <div>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>📈</span> Website Tracking
                </h3>
                <p style={{ margin: "0.3rem 0 0", color: "var(--text-muted)", fontSize: "0.82rem" }}>
                  Turn off to pause all website tracking, stop storing any event data, and hide the tracking cards from the Dashboard.
                </p>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span className={`status-badge status-${trackingPageEnabled ? "active" : "draft"}`}>
                  <span className="status-dot" />
                  {trackingPageEnabled ? "VISIBLE" : "HIDDEN"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trackingPageEnabled}
                  disabled={saving}
                  onClick={handleToggleTracking}
                  title={trackingPageEnabled ? "Turn off Website Tracking" : "Turn on Website Tracking"}
                  style={{
                    width: "46px",
                    height: "24px",
                    borderRadius: "999px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: trackingPageEnabled
                      ? "linear-gradient(135deg, #10b981, #059669)"
                      : "rgba(255,255,255,0.12)",
                    position: "relative",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: trackingPageEnabled ? "24px" : "2px",
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: "#fff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
                      transition: "left 0.2s ease",
                    }}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* 2. Low Stock Alert Notifications (Collapsible) */}
          <div className="stat-card" style={{ padding: "1.25rem 1.5rem" }}>
            <div
              onClick={() => toggleSection("lowStock")}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
                cursor: "pointer",
                userSelect: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    background: openSections.lowStock ? "rgba(139, 92, 246, 0.2)" : "rgba(255,255,255,0.06)",
                    border: openSections.lowStock ? "1px solid rgba(139, 92, 246, 0.45)" : "1px solid rgba(255,255,255,0.12)",
                    color: openSections.lowStock ? "#c4b5fd" : "#cbd5e1",
                    display: "inline-grid",
                    placeItems: "center",
                    flexShrink: 0,
                    transition: "all 0.2s ease",
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: openSections.lowStock ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>⚠️</span> Low Stock Alert Notifications
                </h3>
              </div>
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}
              >
                <span className={`status-badge status-${lowStockAlerts.enabled ? "active" : "draft"}`}>
                  <span className="status-dot" />
                  {lowStockAlerts.enabled ? "ON" : "OFF"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lowStockAlerts.enabled}
                  onClick={() => {
                    const next = { ...lowStockAlerts, enabled: !lowStockAlerts.enabled };
                    setLowStockAlerts(next);
                    persistSettings(trackingPageEnabled, chargesMap, next.enabled ? "Low stock alerts enabled" : "Low stock alerts disabled", next);
                  }}
                  style={{
                    width: "46px",
                    height: "24px",
                    borderRadius: "999px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: lowStockAlerts.enabled
                      ? "linear-gradient(135deg, #f59e0b, #d97706)"
                      : "rgba(255,255,255,0.12)",
                    position: "relative",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: lowStockAlerts.enabled ? "24px" : "2px",
                      width: "18px",
                      height: "18px",
                      borderRadius: "50%",
                      background: "#fff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
                      transition: "left 0.2s ease",
                    }}
                  />
                </button>
              </div>
            </div>

            {openSections.lowStock && (
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", marginTop: "0.9rem", paddingTop: "1rem" }}>
            <p style={{ margin: "0 0 1rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>
              Get automatic Admin Bell notifications when product stock hits your low stock or urgent limits (plus Out of Stock at 0).
            </p>
            <div style={{ display: "flex", alignItems: "flex-end", gap: "1.25rem", flexWrap: "wrap", opacity: lowStockAlerts.enabled ? 1 : 0.5 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <label style={{ fontSize: "0.82rem", color: "#fbbf24", fontWeight: 700 }}>
                  Low Stock Alert
                </label>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  Notify when stock reaches
                </span>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!lowStockAlerts.enabled}
                    value={lowStockAlerts.warningThreshold}
                    onChange={(e) => setLowStockAlerts((prev) => ({ ...prev, warningThreshold: e.target.value.replace(/[^0-9]/g, "") }))}
                    style={{
                      width: "90px",
                      textAlign: "center",
                      background: "rgba(255,255,255,0.06)",
                      color: "#fff",
                      border: "1px solid rgba(251, 191, 36, 0.45)",
                      borderRadius: "8px",
                      padding: "0.48rem 0.6rem",
                      fontSize: "0.92rem",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  />
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 600 }}>
                    units
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                <label style={{ fontSize: "0.82rem", color: "#f87171", fontWeight: 700 }}>
                  Urgent Alert
                </label>
                <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                  Notify when stock reaches
                </span>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={!lowStockAlerts.enabled}
                    value={lowStockAlerts.criticalThreshold}
                    onChange={(e) => setLowStockAlerts((prev) => ({ ...prev, criticalThreshold: e.target.value.replace(/[^0-9]/g, "") }))}
                    style={{
                      width: "90px",
                      textAlign: "center",
                      background: "rgba(255,255,255,0.06)",
                      color: "#fff",
                      border: "1px solid rgba(248, 113, 113, 0.45)",
                      borderRadius: "8px",
                      padding: "0.48rem 0.6rem",
                      fontSize: "0.92rem",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  />
                  <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontWeight: 600 }}>
                    units
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                disabled={saving || !lowStockAlerts.enabled}
                onClick={() => persistSettings(trackingPageEnabled, chargesMap, "Low stock thresholds saved!", lowStockAlerts)}
              >
                💾 Save Limits
              </button>
            </div>
            </div>
            )}
          </div>

          {/* 3. Category-wise Delivery Charges (% OR ₹) (Collapsible) */}
          <div className="stat-card" style={{ padding: "1.25rem 1.5rem" }}>
            <div
              onClick={() => toggleSection("delivery")}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
                cursor: "pointer",
                userSelect: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    background: openSections.delivery ? "rgba(139, 92, 246, 0.2)" : "rgba(255,255,255,0.06)",
                    border: openSections.delivery ? "1px solid rgba(139, 92, 246, 0.45)" : "1px solid rgba(255,255,255,0.12)",
                    color: openSections.delivery ? "#c4b5fd" : "#cbd5e1",
                    display: "inline-grid",
                    placeItems: "center",
                    flexShrink: 0,
                    transition: "all 0.2s ease",
                  }}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{
                      transform: openSections.delivery ? "rotate(180deg)" : "rotate(0deg)",
                      transition: "transform 0.2s ease",
                    }}
                  >
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </span>
                <h3 style={{ margin: 0, color: "#fff", fontSize: "1.05rem", fontWeight: 700, display: "flex", alignItems: "center", gap: "8px" }}>
                  <span>🚚</span> Category Delivery Charges
                </h3>
              </div>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  color: enabledDeliveryCount > 0 ? "#c4b5fd" : "var(--text-muted)",
                  background: enabledDeliveryCount > 0 ? "rgba(139, 92, 246, 0.18)" : "rgba(255,255,255,0.06)",
                  border: enabledDeliveryCount > 0 ? "1px solid rgba(139, 92, 246, 0.35)" : "1px solid rgba(255,255,255,0.1)",
                  padding: "3px 10px",
                  borderRadius: "999px",
                }}
              >
                {enabledDeliveryCount} enabled
              </span>
            </div>

            {openSections.delivery && (
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", marginTop: "0.9rem", paddingTop: "1rem" }}>
            {/* Default Delivery Charge fallback */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "1rem",
                flexWrap: "wrap",
                padding: "0.9rem 1rem",
                marginBottom: "1rem",
                borderRadius: "10px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.92rem" }}>
                  Default Delivery Charge (Fallback)
                </div>
                <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "2px" }}>
                  Applied when no category charge is set and the product is not Free Delivery.
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={defaultDeliveryCharge.enabled}
                  onClick={() => {
                    const next = { ...defaultDeliveryCharge, enabled: !defaultDeliveryCharge.enabled };
                    setDefaultDeliveryCharge(next);
                    persistSettings(
                      trackingPageEnabled,
                      chargesMap,
                      next.enabled ? "Default delivery charge enabled" : "Default delivery charge disabled",
                      lowStockAlerts,
                      next
                    );
                  }}
                  style={{
                    width: "44px",
                    height: "22px",
                    borderRadius: "999px",
                    border: "1px solid rgba(255,255,255,0.12)",
                    background: defaultDeliveryCharge.enabled
                      ? "linear-gradient(135deg, #10b981, #059669)"
                      : "rgba(255,255,255,0.12)",
                    position: "relative",
                    cursor: "pointer",
                    transition: "background 0.2s ease",
                    padding: 0,
                  }}
                >
                  <span
                    style={{
                      position: "absolute",
                      top: "2px",
                      left: defaultDeliveryCharge.enabled ? "22px" : "2px",
                      width: "16px",
                      height: "16px",
                      borderRadius: "50%",
                      background: "#fff",
                      boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
                      transition: "left 0.2s ease",
                    }}
                  />
                </button>
                <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", opacity: defaultDeliveryCharge.enabled ? 1 : 0.45 }}>
                  <span style={{ color: "var(--text-secondary)", fontWeight: 700, fontSize: "0.88rem" }}>₹</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    disabled={!defaultDeliveryCharge.enabled}
                    value={defaultDeliveryCharge.amount}
                    onChange={(e) =>
                      setDefaultDeliveryCharge((prev) => ({
                        ...prev,
                        amount: e.target.value.replace(/[^0-9.]/g, ""),
                      }))
                    }
                    style={{
                      width: "80px",
                      textAlign: "center",
                      background: "rgba(255,255,255,0.06)",
                      color: "#fff",
                      border: "1px solid rgba(16, 185, 129, 0.45)",
                      borderRadius: "6px",
                      padding: "0.4rem 0.5rem",
                      fontSize: "0.88rem",
                      fontWeight: 700,
                      outline: "none",
                    }}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1rem" }}>
              <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.85rem" }}>
                Enable delivery charge for any category and set <strong>either</strong> Percentage (%) <strong>or</strong> Fixed Amount (₹) — one is required.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                disabled={saving}
                onClick={handleSaveDelivery}
              >
                {saving ? "Saving..." : "💾 Save Delivery Charges"}
              </button>
            </div>

            {categories.length === 0 ? (
              <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
                No categories found.
              </div>
            ) : (
              <>
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ textAlign: "left" }}>Category</th>
                      <th style={{ textAlign: "center", width: "120px" }}>Enable</th>
                      <th style={{ textAlign: "center", width: "150px" }}>Charge Type</th>
                      <th style={{ textAlign: "center", width: "190px" }}>Value <span style={{ color: "#ef4444" }}>*</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoriesPagination.paginatedItems.map((c) => {
                      const cid = String(c.id ?? c.name);
                      const row = chargesMap[cid] || { enabled: false, chargeType: "percent", percent: "", amount: "" };
                      const isPercent = row.chargeType !== "amount";
                      const err = rowErrors[cid];
                      return (
                        <tr key={cid}>
                          <td style={{ textAlign: "left" }}>
                            <div style={{ fontWeight: 600, color: "#fff", fontSize: "0.92rem" }}>
                              {c.icon ? `${c.icon} ` : ""}{c.name}
                            </div>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={row.enabled}
                              onClick={() => handleCategoryToggle(cid)}
                              style={{
                                width: "44px",
                                height: "22px",
                                borderRadius: "999px",
                                border: "1px solid rgba(255,255,255,0.12)",
                                background: row.enabled
                                  ? "linear-gradient(135deg, #8b5cf6, #6d28d9)"
                                  : "rgba(255,255,255,0.12)",
                                position: "relative",
                                cursor: "pointer",
                                transition: "background 0.2s ease",
                                padding: 0,
                              }}
                            >
                              <span
                                style={{
                                  position: "absolute",
                                  top: "2px",
                                  left: row.enabled ? "22px" : "2px",
                                  width: "16px",
                                  height: "16px",
                                  borderRadius: "50%",
                                  background: "#fff",
                                  boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
                                  transition: "left 0.2s ease",
                                }}
                              />
                            </button>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div
                              style={{
                                display: "inline-flex",
                                background: "rgba(255,255,255,0.04)",
                                border: "1px solid var(--border-color)",
                                borderRadius: "8px",
                                padding: "2px",
                                opacity: row.enabled ? 1 : 0.45,
                              }}
                            >
                              <button
                                type="button"
                                disabled={!row.enabled}
                                onClick={() => handleChargeTypeChange(cid, "percent")}
                                style={{
                                  padding: "3px 10px",
                                  borderRadius: "6px",
                                  border: "none",
                                  fontSize: "0.78rem",
                                  fontWeight: 700,
                                  cursor: row.enabled ? "pointer" : "default",
                                  background: isPercent ? "rgba(139, 92, 246, 0.35)" : "transparent",
                                  color: isPercent ? "#fff" : "var(--text-muted)",
                                }}
                              >
                                %
                              </button>
                              <button
                                type="button"
                                disabled={!row.enabled}
                                onClick={() => handleChargeTypeChange(cid, "amount")}
                                style={{
                                  padding: "3px 10px",
                                  borderRadius: "6px",
                                  border: "none",
                                  fontSize: "0.78rem",
                                  fontWeight: 700,
                                  cursor: row.enabled ? "pointer" : "default",
                                  background: !isPercent ? "rgba(16, 185, 129, 0.3)" : "transparent",
                                  color: !isPercent ? "#fff" : "var(--text-muted)",
                                }}
                              >
                                ₹
                              </button>
                            </div>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "3px" }}>
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                                {!isPercent && (
                                  <span style={{ color: "var(--text-secondary)", fontWeight: 700, fontSize: "0.88rem" }}>
                                    ₹
                                  </span>
                                )}
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder={isPercent ? "e.g. 10" : "e.g. 99"}
                                  disabled={!row.enabled}
                                  value={isPercent ? row.percent : row.amount}
                                  onChange={(e) =>
                                    handleValueChange(cid, isPercent ? "percent" : "amount", e.target.value)
                                  }
                                  style={{
                                    width: "90px",
                                    textAlign: "center",
                                    background: row.enabled ? "#111422" : "rgba(255,255,255,0.03)",
                                    color: row.enabled ? "#fff" : "var(--text-muted)",
                                    border: err ? "1px solid #ef4444" : "1px solid var(--border-color)",
                                    borderRadius: "6px",
                                    padding: "0.4rem 0.5rem",
                                    fontSize: "0.88rem",
                                    opacity: row.enabled ? 1 : 0.5,
                                  }}
                                />
                                {isPercent && (
                                  <span style={{ color: "var(--text-secondary)", fontWeight: 700, fontSize: "0.88rem" }}>
                                    %
                                  </span>
                                )}
                              </div>
                              {err && (
                                <span style={{ color: "#ef4444", fontSize: "0.7rem", fontWeight: 600 }}>
                                  {err}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination
                page={categoriesPagination.page}
                totalItems={categoriesPagination.totalItems}
                pageSize={categoriesPagination.pageSize}
                onPageChange={categoriesPagination.setPage}
                onPageSizeChange={categoriesPagination.setPageSize}
              />
              </>
            )}
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
