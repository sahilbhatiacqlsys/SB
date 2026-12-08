import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api/client";
import { formatINR, sanitizeDecimalInput, formatDecimalOnBlur } from "../utils/currency";

const formatDisplayDate = (isoStr) => {
  if (!isoStr) return "";
  const [yyyy, mm, dd] = isoStr.split("-");
  if (!yyyy || !mm || !dd) return "";
  return `${dd}-${mm}-${yyyy}`;
};

const parseToIsoDate = (dateStr) => {
  if (!dateStr) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parsed = new Date(dateStr);
  if (!isNaN(parsed.getTime())) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, "0");
    const dd = String(parsed.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }
  return "";
};

export default function CreateDiscountSubpage({ onSaveDiscount }) {
  const navigate = useNavigate();
  const { discountId } = useParams();
  const isEditing = Boolean(discountId);

  // Nothing is selected by default
  const [code, setCode] = useState("");
  const [title, setTitle] = useState("");
  const [type, setType] = useState(""); // empty by default
  const [value, setValue] = useState("");
  const [minPurchase, setMinPurchase] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [status, setStatus] = useState(""); // empty by default
  const [showInCart, setShowInCart] = useState(true);

  useEffect(() => {
    if (!isEditing) return;
    apiFetch("/coupons")
      .then((list) => {
        if (!Array.isArray(list)) return;
        const found = list.find((c) => String(c.id) === String(discountId));
        if (!found) return;
        setCode(found.code || "");
        setTitle(found.title || found.label || "");
        setType(found.type || "percentage");
        const rawVal = found.discountValue !== undefined
          ? String(found.discountValue)
          : String(found.value || "").replace(/[^0-9.]/g, "");
        setValue(found.type === "shipping" ? "" : rawVal);
        const rawMin = found.numericMinPurchase !== undefined
          ? String(found.numericMinPurchase)
          : String(found.minPurchase || "").replace(/[^0-9.]/g, "");
        setMinPurchase(rawMin && Number(rawMin) > 0 ? rawMin : "");
        setUsageLimit(found.usageLimit !== undefined ? String(found.usageLimit) : "");
        setStartDate(parseToIsoDate(found.startDate));
        setEndDate(parseToIsoDate(found.endDate));
        setStatus(found.status || "active");
        setShowInCart(found.showInCart === undefined ? true : Boolean(found.showInCart));
      })
      .catch(() => {});
  }, [isEditing, discountId]);

  const [formError, setFormError] = useState("");
  const [errors, setErrors] = useState({});
  const [dateError, setDateError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Real-time validation when Start Date changes
  const handleStartDateChange = (val) => {
    // If user picks a start date after the already selected expiry date, reject it
    if (endDate && val && val > endDate) {
      setDateError("Start Date cannot be selected after Expiry Date");
      setStartDate(val);
      return;
    }
    setDateError("");
    setFormError("");
    setStartDate(val);
  };

  // Real-time validation when Expiry Date changes
  const handleEndDateChange = (val) => {
    // If user picks an expiry date before the already selected start date, reject it
    if (startDate && val && val < startDate) {
      setDateError("Expiry Date cannot be selected before Start Date");
      setEndDate(val);
      return;
    }
    setDateError("");
    setFormError("");
    setEndDate(val);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError("");
    setErrors({});
    setDateError("");
    setSaveSuccess(false);

    const newErrors = {};

    if (!code.trim()) {
      newErrors.code = "Coupon Code is required";
    }
    if (!type) {
      newErrors.type = "Please select a Discount Type";
    }
    if (!title.trim()) {
      newErrors.title = "Campaign Title is required";
    }
    if (type !== "shipping") {
      if (!value.trim()) {
        newErrors.value = type === "percentage" ? "Discount Percentage is required" : "Discount Amount is required";
      } else {
        const numVal = parseFloat(value);
        if (isNaN(numVal) || numVal <= 0) {
          newErrors.value = "Please enter a valid numeric value greater than 0";
        } else if (type === "percentage" && numVal > 100) {
          newErrors.value = "Percentage discount cannot exceed 100%";
        }
      }
    }
    if (minPurchase.trim()) {
      const minVal = parseFloat(minPurchase);
      if (isNaN(minVal) || minVal < 0) {
        newErrors.minPurchase = "Please enter a valid numeric value for Min. Cart Requirement";
      }
    }
    if (!status) {
      newErrors.status = "Please select a Campaign Status";
    }
    if (!startDate) {
      newErrors.startDate = "Start Date is required";
    }
    if (!endDate) {
      newErrors.endDate = "Expiration Date is required";
    }
    if (startDate && endDate && startDate > endDate) {
      newErrors.startDate = "Start Date cannot be after Expiry Date";
      newErrors.endDate = "Expiry Date cannot be before Start Date";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const formattedValue =
      type === "percentage"
        ? `${value.replace(/[^0-9.]/g, "")}%`
        : type === "fixed"
        ? formatINR(value)
        : "Free Ship";

    const formattedMinPurchase = minPurchase.trim()
      ? formatINR(minPurchase)
      : "₹0";

    const formatDisplayDate = (dStr, fallback) => {
      if (!dStr) return fallback;
      try {
        const parts = dStr.split("-");
        if (parts.length === 3) {
          const d = new Date(parts[0], parseInt(parts[1], 10) - 1, parts[2]);
          const months = [
            "Jan", "Feb", "Mar", "Apr", "May", "Jun",
            "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
          ];
          return `${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]}, ${d.getFullYear()}`;
        }
      } catch (err) {
        // fallback
      }
      return dStr;
    };

    const discountPayload = {
      id: isEditing ? discountId : `DISC-${Date.now()}`,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      type,
      value: formattedValue,
      minPurchase: formattedMinPurchase,
      usageCount: 0,
      usageLimit: parseInt(usageLimit, 10) || 500,
      startDate: formatDisplayDate(startDate, "Today"),
      endDate: formatDisplayDate(endDate, "Ongoing"),
      status,
      showInCart,
      redemptions: [],
    };

    apiFetch(isEditing ? `/coupons/${encodeURIComponent(discountId)}` : "/coupons", {
      method: isEditing ? "PUT" : "POST",
      body: JSON.stringify(discountPayload),
    }).catch(() => {});

    if (onSaveDiscount) {
      onSaveDiscount(discountPayload);
    }

    setSaveSuccess(true);
    setTimeout(() => {
      navigate("/discounts");
    }, 1000);
  };

  return (
    <div className="category-form-subpage" style={{ paddingBottom: "3rem", maxWidth: "860px", margin: "0 auto" }}>
      {/* Subpage Header with Back Navigation */}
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
            onClick={() => navigate("/discounts")}
          >
            ← Back to Discounts
          </button>
          <div>
            <h1 className="page-title" style={{ margin: 0, display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <span>🏷️</span>
              <span>{isEditing ? "Edit Promotional Discount" : "Create Promotional Discount"}</span>
            </h1>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              Configure promo voucher code, discount rate, minimum order threshold, and redemption limits
            </p>
          </div>
        </div>
      </div>

      {/* Main Form Card */}
      <div
        className="card"
        style={{
          background: "#111422",
          border: "1px solid rgba(139, 92, 246, 0.25)",
          borderRadius: "14px",
          padding: "1.75rem",
          boxShadow: "0 12px 35px rgba(0, 0, 0, 0.4)",
        }}
      >
        {saveSuccess && (
          <div
            style={{
              padding: "0.85rem 1.15rem",
              background: "rgba(52, 211, 153, 0.12)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#6ee7b7",
              fontSize: "0.88rem",
              marginBottom: "1.25rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>✓</span> Promotional discount {isEditing ? "updated" : "created"} successfully! Returning to discounts list...
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          {/* Row 1: Coupon Code & Discount Type */}
          <div className="form-row-2">
            <div className="form-field-group">
              <label>Coupon Code <span style={{ color: "#ef4444" }}>*</span></label>
              <div style={{ position: "relative" }}>
                <input
                  type="text"
                  placeholder="e.g. FESTIVE20"
                  value={code}
                  className={errors.code ? "input-error" : ""}
                  onChange={(e) => {
                    setCode(e.target.value.toUpperCase().replace(/\s+/g, ""));
                    if (errors.code) setErrors(prev => ({ ...prev, code: "" }));
                  }}
                  style={{
                    textTransform: "uppercase",
                    fontWeight: 700,
                    letterSpacing: "1px",
                    paddingLeft: "2.4rem",
                  }}
                />
                <span
                  style={{
                    position: "absolute",
                    left: "0.85rem",
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: "0.95rem",
                    color: "var(--purple-light)",
                  }}
                >
                  🎟️
                </span>
              </div>
              <div className="field-error-slot">
                {errors.code && <span className="field-error-text">⚠️ {errors.code}</span>}
              </div>
            </div>

            <div className="form-field-group">
              <label>Discount Type <span style={{ color: "#ef4444" }}>*</span></label>
              <select
                value={type}
                className={errors.type ? "input-error" : ""}
                onChange={(e) => {
                  setType(e.target.value);
                  if (errors.type) setErrors(prev => ({ ...prev, type: "" }));
                }}
              >
                <option value="" disabled>-- Select Discount Type --</option>
                <option value="percentage">Percentage Off (%)</option>
                <option value="fixed">Fixed Cash Amount (₹)</option>
                <option value="shipping">Free Express Shipping</option>
              </select>
              <div className="field-error-slot">
                {errors.type && <span className="field-error-text">⚠️ {errors.type}</span>}
              </div>
            </div>
          </div>

          {/* Campaign Title */}
          <div className="form-field-group" style={{ marginTop: "0.5rem" }}>
            <label>Campaign Title / Coupon Use (Shown to customer after applying) <span style={{ color: "#ef4444" }}>*</span></label>
            <input
              type="text"
              placeholder="e.g. 15% OFF Sitewide Festive Discount"
              value={title}
              className={errors.title ? "input-error" : ""}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errors.title) setErrors(prev => ({ ...prev, title: "" }));
              }}
            />
            <div className="field-error-slot">
              {errors.title && <span className="field-error-text">⚠️ {errors.title}</span>}
            </div>
          </div>

          {/* Row 2: Discount Value & Min Cart Requirement */}
          <div className="form-row-2" style={{ marginTop: "0.5rem" }}>
            <div className="form-field-group">
              <label>
                {type === "percentage" ? (
                  <>Discount Percentage (%) <span style={{ color: "#ef4444" }}>*</span></>
                ) : type === "fixed" ? (
                  <>Discount Amount (₹) <span style={{ color: "#ef4444" }}>*</span></>
                ) : type === "shipping" ? (
                  "Shipping Waiver"
                ) : (
                  <>Discount Amount / Value <span style={{ color: "#ef4444" }}>*</span></>
                )}
              </label>
              <input
                type="text"
                inputMode="decimal"
                disabled={type === "shipping" || !type}
                className={errors.value ? "input-error" : ""}
                placeholder={
                  !type
                    ? "Select discount type first"
                    : type === "percentage"
                    ? "e.g. 25 (0 - 100)"
                    : type === "fixed"
                    ? "e.g. 500"
                    : "Free Ship"
                }
                value={type === "shipping" ? "Free Ship" : value}
                onChange={(e) => {
                  const raw = e.target.value;
                  // If shipping waiver, do not edit
                  if (type === "shipping") return;

                  const validVal = sanitizeDecimalInput(raw);

                  // For percentage, cap numeric value at 100
                  if (type === "percentage" && validVal !== "") {
                    const num = parseFloat(validVal);
                    if (!isNaN(num) && num > 100) {
                      setValue("100");
                      setErrors(prev => ({ ...prev, value: "Percentage discount cannot exceed 100%" }));
                      return;
                    }
                  }

                  setValue(validVal);
                  if (errors.value) setErrors(prev => ({ ...prev, value: "" }));
                }}
                onBlur={() => {
                  if (type === "fixed" && value) setValue(formatDecimalOnBlur(value));
                }}
              />
              <div className="field-error-slot">
                {errors.value && <span className="field-error-text">⚠️ {errors.value}</span>}
              </div>
            </div>

            <div className="form-field-group">
              <label>Min. Cart Requirement (₹)</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder="e.g. 1499.00"
                value={minPurchase}
                onChange={(e) => {
                  setMinPurchase(sanitizeDecimalInput(e.target.value));
                  setFormError("");
                }}
                onBlur={() => {
                  if (minPurchase) setMinPurchase(formatDecimalOnBlur(minPurchase));
                }}
              />
            </div>
          </div>

          {/* Row 3: Total Redemption Limit & Campaign Status */}
          <div className="form-row-2" style={{ marginTop: "1rem" }}>
            <div className="form-field-group">
              <label>Total Redemption Limit</label>
              <input
                type="number"
                placeholder="e.g. 500"
                value={usageLimit}
                onChange={(e) => setUsageLimit(e.target.value)}
              />
            </div>

            <div className="form-field-group">
              <label>Campaign Status <span style={{ color: "#ef4444" }}>*</span></label>
              <select
                value={status}
                className={errors.status ? "input-error" : ""}
                onChange={(e) => {
                  setStatus(e.target.value);
                  if (errors.status) setErrors(prev => ({ ...prev, status: "" }));
                }}
              >
                <option value="" disabled>-- Select Campaign Status --</option>
                <option value="active">Active (Redeemable Now)</option>
                <option value="scheduled">Schedule (Upcoming)</option>
                <option value="expired">Expire (Inactive)</option>
              </select>
              <div className="field-error-slot">
                {errors.status && <span className="field-error-text">⚠️ {errors.status}</span>}
              </div>
            </div>
          </div>

          {/* Row 4: Start Date & Expiration Date with bidirectional restrictions */}
          <div className="form-row-2" style={{ marginTop: "0.5rem" }}>
            <div className="form-field-group">
              <label>Start Date <span style={{ color: "#ef4444" }}>*</span></label>
              <div className="custom-form-date-field">
                <span className={`date-field-display-text ${!startDate ? "placeholder" : ""}`}>
                  {startDate ? formatDisplayDate(startDate) : "dd-mm-yyyy"}
                </span>
                <input
                  type="date"
                  max={endDate || undefined}
                  value={startDate}
                  className={errors.startDate ? "input-error" : ""}
                  onClick={(e) => {
                    if (typeof e.target.showPicker === "function") {
                      e.target.showPicker();
                    }
                  }}
                  onChange={(e) => {
                    handleStartDateChange(e.target.value);
                    if (errors.startDate) setErrors(prev => ({ ...prev, startDate: "" }));
                  }}
                />
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                {endDate ? `Cannot be selected after ${formatDisplayDate(endDate)}` : "Campaign launch date"}
              </span>
              <div className="field-error-slot">
                {errors.startDate && <span className="field-error-text">⚠️ {errors.startDate}</span>}
              </div>
            </div>

            <div className="form-field-group">
              <label>Expiration Date / Validity <span style={{ color: "#ef4444" }}>*</span></label>
              <div className="custom-form-date-field">
                <span className={`date-field-display-text ${!endDate ? "placeholder" : ""}`}>
                  {endDate ? formatDisplayDate(endDate) : "dd-mm-yyyy"}
                </span>
                <input
                  type="date"
                  min={startDate || undefined}
                  value={endDate}
                  className={errors.endDate ? "input-error" : ""}
                  onClick={(e) => {
                    if (typeof e.target.showPicker === "function") {
                      e.target.showPicker();
                    }
                  }}
                  onChange={(e) => {
                    handleEndDateChange(e.target.value);
                    if (errors.endDate) setErrors(prev => ({ ...prev, endDate: "" }));
                  }}
                />
              </div>
              <span style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>
                {startDate ? `Cannot be selected before ${formatDisplayDate(startDate)}` : "Must be on or after start date"}
              </span>
              <div className="field-error-slot">
                {errors.endDate && <span className="field-error-text">⚠️ {errors.endDate}</span>}
              </div>
            </div>
          </div>

          {/* Visible on Cart Page Toggle */}
          <div
            style={{
              marginTop: "1rem",
              padding: "0.9rem 1.1rem",
              borderRadius: "10px",
              background: "rgba(255, 255, 255, 0.03)",
              border: "1px solid var(--border)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1rem",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.9rem" }}>
                Visible on Cart Page (Available Store Coupons)
              </div>
              <div style={{ fontSize: "0.76rem", color: "var(--text-muted)", marginTop: "2px" }}>
                When enabled, this coupon appears as a 1-click suggestion pill below the promo input on the Cart page.
              </div>
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", cursor: "pointer", position: "relative" }}>
              <input
                type="checkbox"
                checked={showInCart}
                onChange={(e) => setShowInCart(e.target.checked)}
                style={{ display: "none" }}
              />
              <span
                style={{
                  width: "46px",
                  height: "24px",
                  borderRadius: "999px",
                  background: showInCart ? "#8b5cf6" : "rgba(255,255,255,0.14)",
                  position: "relative",
                  transition: "background 0.2s ease",
                  display: "inline-block",
                }}
              >
                <span
                  style={{
                    position: "absolute",
                    top: "3px",
                    left: showInCart ? "25px" : "3px",
                    width: "18px",
                    height: "18px",
                    borderRadius: "50%",
                    background: "#fff",
                    transition: "left 0.2s ease",
                  }}
                />
              </span>
            </label>
          </div>

          {/* Live Coupon Preview (Only rendered when user enters details) */}
          {(code || title || type) && (
            <div
              style={{
                background: "rgba(139, 92, 246, 0.08)",
                border: "1px dashed rgba(139, 92, 246, 0.35)",
                borderRadius: "10px",
                padding: "1rem 1.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "1rem",
                marginTop: "1.5rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ fontSize: "1.5rem" }}>⚡</span>
                <div>
                  <div style={{ fontSize: "0.92rem", fontWeight: 700, color: "#fff" }}>
                    {title || "Campaign Headline Preview"}
                  </div>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "2px" }}>
                    Code:{" "}
                    <strong style={{ color: "var(--purple-light)" }}>
                      {code || "YOUR_CODE"}
                    </strong>{" "}
                    • Value:{" "}
                    {type === "percentage"
                      ? `${value || "0"}% OFF`
                      : type === "fixed"
                      ? `${formatINR(value || 0)} OFF`
                      : type === "shipping"
                      ? "Free Shipping"
                      : "Unset"}
                    {minPurchase ? ` • Min: ${formatINR(minPurchase)}` : ""}
                  </div>
                </div>
              </div>
              {status && (
                <span className={`status-badge status-${status === "active" ? "active" : "draft"}`}>
                  <span className="status-dot" />
                  {status.toUpperCase()}
                </span>
              )}
            </div>
          )}

          {/* Form Actions */}
          <div
            style={{
              marginTop: "2rem",
              paddingTop: "1.25rem",
              borderTop: "1px solid var(--border)",
              display: "flex",
              justifyContent: "flex-end",
              gap: "0.85rem",
            }}
          >
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate("/discounts")}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={Boolean(dateError)}
              style={{
                padding: "0.65rem 1.5rem",
                opacity: dateError ? 0.6 : 1,
                cursor: dateError ? "not-allowed" : "pointer",
              }}
            >
              {isEditing ? "💾 Save Changes" : "🚀 Launch Discount"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
