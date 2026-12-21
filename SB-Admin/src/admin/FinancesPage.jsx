import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api/client";
import { formatINR, formatCurrencyString } from "../utils/currency";
import Pagination, { usePagination } from "./Pagination";
import ExportMenu from "./ExportMenu";

const getRelativeDate = (daysAgo) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return {
    rawDate: `${yyyy}-${mm}-${dd}`,
    date: `${dd} ${months[date.getMonth()]}, ${yyyy}`,
  };
};

const INITIAL_TRANSACTIONS = [
  {
    id: "TXN-9025",
    ...getRelativeDate(0),
    type: "Sale",
    title: "Order #1006 - Wireless Gaming Headset",
    amount: "+₹8,450",
    fee: "-₹169",
    net: "₹8,281",
    status: "completed",
    channel: "UPI / PhonePe",
  },
  {
    id: "TXN-9024",
    ...getRelativeDate(1),
    type: "Sale",
    title: "Order #1005 - Ultra Slim Keyboard",
    amount: "+₹4,200",
    fee: "-₹84",
    net: "₹4,116",
    status: "completed",
    channel: "Cash on Delivery (COD)",
  },
  {
    id: "TXN-9023",
    ...getRelativeDate(2),
    type: "Expense",
    title: "Server Infrastructure Cloud Invoice",
    amount: "-₹12,200",
    fee: "₹0.00",
    net: "-₹12,200",
    status: "completed",
    channel: "Net Banking",
  },
  {
    id: "TXN-9022",
    ...getRelativeDate(3),
    type: "Payout",
    title: "Stripe Automated Bank Settlement",
    amount: "+₹1,45,200",
    fee: "₹0.00",
    net: "₹1,45,200",
    status: "completed",
    channel: "Bank Transfer",
  },
  {
    id: "TXN-9021",
    ...getRelativeDate(4),
    type: "Sale",
    title: "Order #1002 - Airpods Pro Max",
    amount: "+₹10,600",
    fee: "-₹212",
    net: "₹10,388",
    status: "completed",
    channel: "UPI / PhonePe",
  },
  {
    id: "TXN-9020",
    ...getRelativeDate(5),
    type: "Refund",
    title: "Order #998 - Partial return",
    amount: "-₹2,499",
    fee: "₹0",
    net: "-₹2,499",
    status: "completed",
    channel: "Credit Card",
  },
  {
    id: "TXN-9019",
    ...getRelativeDate(6),
    type: "Sale",
    title: "Order #1001 - Nike New Model Shoes",
    amount: "+₹10,600",
    fee: "-₹212",
    net: "₹10,388",
    status: "completed",
    channel: "Cash on Delivery (COD)",
  },
  {
    id: "TXN-9018",
    ...getRelativeDate(8),
    type: "Expense",
    title: "BlueDart Logistics Shipping Invoice",
    amount: "-₹14,800",
    fee: "-₹296",
    net: "-₹15,096",
    status: "pending",
    channel: "Net Banking",
  },
  {
    id: "TXN-9017",
    ...getRelativeDate(10),
    type: "Sale",
    title: "Order #995 - Apple Watch Ultra 2",
    amount: "+₹48,000",
    fee: "-₹960",
    net: "₹47,040",
    status: "completed",
    channel: "Credit Card",
  },
  {
    id: "TXN-9016",
    ...getRelativeDate(15),
    type: "Sale",
    title: "Order #990 - MacBook Air M3",
    amount: "+₹1,14,900",
    fee: "-₹2,298",
    net: "₹1,12,602",
    status: "completed",
    channel: "Net Banking",
  },
  {
    id: "TXN-9015",
    ...getRelativeDate(20),
    type: "Sale",
    title: "Order #985 - Sony WH-1000XM5",
    amount: "+₹29,990",
    fee: "-₹599",
    net: "₹29,391",
    status: "completed",
    channel: "Cash on Delivery (COD)",
  },
  {
    id: "TXN-9014",
    ...getRelativeDate(25),
    type: "Payout",
    title: "Monthly Gateway Automated Payout",
    amount: "+₹2,84,000",
    fee: "₹0.00",
    net: "₹2,84,000",
    status: "completed",
    channel: "Bank Transfer",
  },
  {
    id: "TXN-9013",
    ...getRelativeDate(45),
    type: "Sale",
    title: "Order #952 - iPad Air 256GB",
    amount: "+₹64,900",
    fee: "-₹1,298",
    net: "₹63,602",
    status: "completed",
    channel: "Razorpay Gateway",
  },
  {
    id: "TXN-9012",
    ...getRelativeDate(75),
    type: "Sale",
    title: "Order #910 - Herman Miller Chair",
    amount: "+₹85,000",
    fee: "-₹1,700",
    net: "₹83,300",
    status: "completed",
    channel: "Cash on Delivery (COD)",
  },
  {
    id: "TXN-9011",
    ...getRelativeDate(120),
    type: "Sale",
    title: "Order #845 - Canon EOS R6 Mark II",
    amount: "+₹2,15,000",
    fee: "-₹4,300",
    net: "₹2,10,700",
    status: "completed",
    channel: "Bank Transfer",
  },
  {
    id: "TXN-9010",
    ...getRelativeDate(200),
    type: "Sale",
    title: "Order #780 - LG C3 55-inch OLED TV",
    amount: "+₹1,24,990",
    fee: "-₹2,499",
    net: "₹1,22,491",
    status: "completed",
    channel: "Razorpay Gateway",
  },
  {
    id: "TXN-9009",
    ...getRelativeDate(380),
    type: "Payout",
    title: "Quarterly Consolidated Settlement",
    amount: "+₹4,50,000",
    fee: "₹0.00",
    net: "₹4,50,000",
    status: "completed",
    channel: "Bank Transfer",
  },
  {
    id: "TXN-9008",
    ...getRelativeDate(450),
    type: "Sale",
    title: "Order #640 - Dell XPS 15 9530",
    amount: "+₹1,89,900",
    fee: "-₹3,798",
    net: "₹1,86,102",
    status: "completed",
    channel: "Cash on Delivery (COD)",
  },
  {
    id: "TXN-9007",
    ...getRelativeDate(750),
    type: "Sale",
    title: "Order #480 - Sony A7 IV Full-frame Camera",
    amount: "+₹2,09,990",
    fee: "-₹4,199",
    net: "₹2,05,791",
    status: "completed",
    channel: "Razorpay Gateway",
  },
  {
    id: "TXN-9006",
    ...getRelativeDate(900),
    type: "Expense",
    title: "Annual Data Center Hosting & Compliance",
    amount: "-₹45,000",
    fee: "-₹900",
    net: "-₹45,900",
    status: "completed",
    channel: "Net Banking",
  },
];


const TIME_FILTER_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "7days", label: "7 Days" },
  { id: "14days", label: "14 Days" },
  { id: "1month", label: "1 Month" },
  { id: "3months", label: "3 Months" },
  { id: "6months", label: "6 Months" },
  { id: "1year", label: "1 Year" },
  { id: "2years", label: "2 Years" },
  { id: "3years", label: "3 Years" },
  { id: "custom", label: "Custom Range" },
];

const formatDisplayDate = (isoStr) => {
  if (!isoStr) return "";
  const [yyyy, mm, dd] = isoStr.split("-");
  if (!yyyy || !mm || !dd) return "";
  return `${dd}-${mm}-${yyyy}`;
};

const parseNum = (str) => {
  if (!str) return 0;
  const cleaned = String(str).replace(/[^0-9.-]/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};


export default function FinancesPage() {
  const navigate = useNavigate();
  const [transactions, setTransactions] = useState([]);
  const [gatewayFeeType, setGatewayFeeType] = useState("percent");
  const [gatewayFeeValue, setGatewayFeeValue] = useState("");
  const [savedGatewayFee, setSavedGatewayFee] = useState({ type: "percent", value: 0 });
  const [gatewayFeeLoaded, setGatewayFeeLoaded] = useState(false);
  const [gatewayFeeError, setGatewayFeeError] = useState("");
  const [gatewayFeeSaving, setGatewayFeeSaving] = useState(false);
  const [gatewayFeeSavedMsg, setGatewayFeeSavedMsg] = useState("");

  const loadFinances = () => {
    apiFetch("/finances")
      .then((data) => {
        if (Array.isArray(data)) setTransactions(data);
      })
      .catch(() => { });
  };

  useEffect(() => {
    loadFinances();
    apiFetch("/finances/gateway-fee")
      .then((gf) => {
        if (gf && (gf.type === "percent" || gf.type === "amount")) {
          const val = Number(gf.value ?? 0);
          setGatewayFeeType(gf.type);
          setGatewayFeeValue(String(val));
          setSavedGatewayFee({ type: gf.type, value: val });
        }
        setGatewayFeeLoaded(true);
      })
      .catch(() => {
        setGatewayFeeLoaded(true);
      });
  }, []);

  const handleApplyGatewayFee = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setGatewayFeeSavedMsg("");
    const trimmed = String(gatewayFeeValue ?? "").trim();
    if (trimmed === "") {
      setGatewayFeeError(
        `Please enter gateway fee in ${gatewayFeeType === "percent" ? "Percentage (%)" : "Rupees (₹)"}`
      );
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 0) {
      setGatewayFeeError("Enter a valid non-negative number");
      return;
    }
    if (gatewayFeeType === "percent" && num > 100) {
      setGatewayFeeError("Percentage fee cannot exceed 100%");
      return;
    }
    setGatewayFeeError("");
    setGatewayFeeSaving(true);
    try {
      const updated = await apiFetch("/finances/gateway-fee", {
        method: "PUT",
        body: JSON.stringify({ type: gatewayFeeType, value: num }),
      });
      setSavedGatewayFee({ type: updated.type, value: Number(updated.value) });
      setGatewayFeeValue(String(updated.value));
      setGatewayFeeSavedMsg("Applied to transactions!");
      loadFinances();
      setTimeout(() => setGatewayFeeSavedMsg(""), 2800);
    } catch (err) {
      setGatewayFeeError(err.message || "Failed to update gateway fee");
    } finally {
      setGatewayFeeSaving(false);
    }
  };
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  // Period filter & Custom Range state
  const [timeFilter, setTimeFilter] = useState("1month");
  const [customStartDate, setCustomStartDate] = useState("");
  const [customEndDate, setCustomEndDate] = useState("");
  const [dateRangeError, setDateRangeError] = useState("");

  const getTodayDateStr = () => {

    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const todayStr = getTodayDateStr();

  const handleCustomStartDateChange = (val) => {
    if (customEndDate && val && val > customEndDate) {
      setDateRangeError("Start Date cannot be selected after End Date");
      setCustomStartDate(val);
      return;
    }
    if (val && val > todayStr) {
      setDateRangeError("Dates cannot be in the future");
      setCustomStartDate(val);
      return;
    }
    setDateRangeError("");
    setCustomStartDate(val);
  };

  const handleCustomEndDateChange = (val) => {
    if (customStartDate && val && val < customStartDate) {
      setDateRangeError("End Date cannot be selected before Start Date");
      setCustomEndDate(val);
      return;
    }
    if (val && val > todayStr) {
      setDateRangeError("Dates cannot be in the future");
      setCustomEndDate(val);
      return;
    }
    setDateRangeError("");
    setCustomEndDate(val);
  };

  const isCustomRangeValid = !dateRangeError && Boolean(customStartDate && customEndDate);

  // 1. Transactions matching period filter (before search and type filtering)
  const periodTxns = transactions.filter(t => {
    const txnDate = t.rawDate || todayStr;
    if (timeFilter === "today") {
      return txnDate === todayStr;
    } else if (timeFilter === "7days") {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "14days") {
      const d = new Date();
      d.setDate(d.getDate() - 14);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "1month") {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "3months") {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "6months") {
      const d = new Date();
      d.setDate(d.getDate() - 180);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "1year") {
      const d = new Date();
      d.setDate(d.getDate() - 365);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "2years") {
      const d = new Date();
      d.setDate(d.getDate() - 730);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "3years") {
      const d = new Date();
      d.setDate(d.getDate() - 1095);
      return txnDate >= `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    } else if (timeFilter === "custom") {
      if (!isCustomRangeValid) return true; // Show all when range incomplete
      return txnDate >= customStartDate && txnDate <= customEndDate;
    }
    return true;
  });

  // Live dynamic gateway fee calculator (updates cards + table immediately as you type)
  const activeFeeConfig = (() => {
    const trimmed = String(gatewayFeeValue ?? "").trim();
    const num = Number(trimmed);
    const isValid =
      trimmed !== "" &&
      Number.isFinite(num) &&
      num >= 0 &&
      (gatewayFeeType !== "percent" || num <= 100);
    if (isValid) {
      return { type: gatewayFeeType, value: num };
    }
    return savedGatewayFee;
  })();

  const getTxnDynamicAmounts = (t) => {
    const grossVal = parseNum(t.amount);
    const storedFeeVal = Math.abs(parseNum(t.fee));
    const storedNetVal = parseNum(t.net);
    const st = String(t.status || "").toLowerCase();
    const isCodTxn = Boolean(t.channel && t.channel.toLowerCase().includes("cod"));

    if (t.type === "Sale" && !isCodTxn && st !== "cancelled" && st !== "cancel" && gatewayFeeLoaded) {
      const feeAbs =
        activeFeeConfig.type === "amount"
          ? Math.round(Math.min(Math.max(0, grossVal), activeFeeConfig.value))
          : Math.round(Math.max(0, grossVal) * (activeFeeConfig.value / 100));
      return {
        grossVal,
        feeVal: feeAbs,
        netVal: grossVal - feeAbs,
        feeLabel: feeAbs === 0 ? "₹0" : `-${formatINR(feeAbs)}`,
        netLabel: formatINR(grossVal - feeAbs),
      };
    }

    return {
      grossVal,
      feeVal: storedFeeVal,
      netVal: storedNetVal,
      feeLabel: formatCurrencyString(t.fee),
      netLabel: formatCurrencyString(t.net),
    };
  };

  // 2. Derive metrics dynamically from periodTxns (Preset or Custom Range)
  const currentFinancesData = (() => {
    // If no transactions exist for the selected period, display 0
    if (!periodTxns || periodTxns.length === 0) {
      return {
        netRevenue: "₹0",
        paidRevenue: "₹0",
        codRevenue: "₹0",
        totalRefunds: "₹0",
        refundRatio: "0.00%",
        fees: "₹0",
        withdrawalBalance: "₹0",
      };
    }

    let txnNetSum = 0;
    let txnPaidSum = 0;
    let txnCodSum = 0;
    let txnFeeSum = 0;
    let txnRefundSum = 0;

    periodTxns.forEach((t) => {
      const { grossVal, feeVal, netVal } = getTxnDynamicAmounts(t);

      if (t.type === "Sale") {
        const st = String(t.status || "").toLowerCase();
        // Exclude cancelled orders from Net Revenue, Paid, COD, and Fees
        if (st === "cancelled" || st === "cancel") return;
        const isCodTxn = t.channel && t.channel.toLowerCase().includes("cod");
        // Exclude pending (uncollected) COD orders from Net Revenue until delivered
        if (isCodTxn && st === "pending") return;

        if (isCodTxn) {
          txnCodSum += grossVal;
        } else {
          txnPaidSum += grossVal;
        }
        txnNetSum += netVal;
        txnFeeSum += feeVal;
      } else if (t.type === "Refund") {
        txnRefundSum += Math.abs(grossVal);
        txnNetSum -= Math.abs(grossVal);
      } else if (t.type === "Expense") {
        txnNetSum -= Math.abs(grossVal);
        txnFeeSum += feeVal;
      }
    });

    const totalGrossSales = txnPaidSum + txnCodSum;
    const refundRatioPercent =
      totalGrossSales > 0
        ? ((txnRefundSum / totalGrossSales) * 100).toFixed(2) + "%"
        : "0.00%";
    const calcWithdrawal = Math.max(0, txnNetSum * 0.12);

    return {
      netRevenue: formatINR(Math.max(0, txnNetSum)),
      paidRevenue: formatINR(Math.max(0, txnPaidSum)),
      codRevenue: formatINR(Math.max(0, txnCodSum)),
      totalRefunds: formatINR(Math.max(0, txnRefundSum)),
      refundRatio: refundRatioPercent,
      fees: formatINR(Math.max(0, txnFeeSum)),
      withdrawalBalance: formatINR(calcWithdrawal),
    };
  })();

  // 3. Transactions filtered by Period + Type + Search Query
  const filteredTxns = periodTxns.filter(t => {
    // Type filter (hide Refund rows from default "all" transactions list)
    if (typeFilter === "all" && String(t.type || "").toLowerCase() === "refund") return false;
    if (typeFilter !== "all" && t.type.toLowerCase() !== typeFilter.toLowerCase()) return false;

    // Search query
    if (search.trim()) {
      const q = search.toLowerCase();
      if (!t.title.toLowerCase().includes(q) && !t.id.toLowerCase().includes(q) && !t.channel.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const txnsPagination = usePagination(filteredTxns, 10);

  return (
    <div className="page-container">
      {/* Header */}
      <div className="page-header">
        <div className="page-header-left">
          <h1 className="page-title">Finances &amp; Payouts</h1>
          <p className="page-subtitle">Track revenue settlements, gateway transaction fees, refunds, and operating costs</p>
        </div>
        <div className="page-actions" style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{
              background: "linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)",
              border: "1px solid #ef4444",
              boxShadow: "0 4px 14px rgba(220, 38, 38, 0.35)",
              color: "#fff",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "7px",
              cursor: "pointer",
            }}
            onClick={() => navigate("/finances/khatabook")}
          >
            <span style={{ fontSize: "1.05rem" }}>📖</span> Khatabook
          </button>

          <ExportMenu
            title="Financial Transactions"
            filename="finances"
            rows={filteredTxns}
            columns={[
              { label: "ID", value: (r) => r.id || "" },
              { label: "Date", value: (r) => r.date || "" },
              { label: "Type", value: (r) => r.type || "" },
              { label: "Category", value: (r) => r.category || "" },
              { label: "Description", value: (r) => r.description || r.note || r.title || "" },
              { label: "Amount", value: (r) => r.amount ?? "" },
              { label: "Status", value: (r) => r.status || "" },
            ]}
          />
        </div>
      </div>



      {/* Time Range Filter Bar for Finances */}
      <div className="dashboard-filter-card">
        <div className="dashboard-filter-header">
          <span className="dashboard-filter-title">
            <span>📅</span> Filter By Period:
          </span>
          {timeFilter === "custom" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              <div className={`custom-date-inputs ${dateRangeError ? "date-input-error" : ""}`}>
                <div className="date-input-group">
                  <label>From:</label>
                  <div className="custom-date-field">
                    <span className={`date-display-text ${!customStartDate ? "placeholder" : ""}`}>
                      {customStartDate ? formatDisplayDate(customStartDate) : "DD-MM-YYYY"}
                    </span>
                    <input
                      type="date"
                      value={customStartDate}
                      max={customEndDate || todayStr}
                      onClick={(e) => {
                        if (typeof e.target.showPicker === "function") {
                          e.target.showPicker();
                        }
                      }}
                      onChange={(e) => handleCustomStartDateChange(e.target.value)}
                    />
                  </div>
                </div>
                <div className="date-input-group">
                  <label>To:</label>
                  <div className="custom-date-field">
                    <span className={`date-display-text ${!customEndDate ? "placeholder" : ""}`}>
                      {customEndDate ? formatDisplayDate(customEndDate) : "DD-MM-YYYY"}
                    </span>
                    <input
                      type="date"
                      value={customEndDate}
                      min={customStartDate || undefined}
                      max={todayStr}
                      onClick={(e) => {
                        if (typeof e.target.showPicker === "function") {
                          e.target.showPicker();
                        }
                      }}
                      onChange={(e) => handleCustomEndDateChange(e.target.value)}
                    />
                  </div>
                </div>
              </div>
              {Boolean(dateRangeError) && (
                <div style={{ fontSize: "0.75rem", color: "var(--text-red)", display: "flex", alignItems: "center", gap: "4px" }}>
                  <span>⚠️</span> {dateRangeError}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-filter-pills">
          {TIME_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              className={`filter-pill-btn ${timeFilter === opt.id ? "active" : ""}`}
              onClick={() => setTimeFilter(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Gateway Fee Config (% or ₹ — one required) */}
        <form
          onSubmit={handleApplyGatewayFee}
          style={{
            marginTop: "1rem",
            paddingTop: "1rem",
            borderTop: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
            <span className="dashboard-filter-title" style={{ margin: 0 }}>
              <span>⚡</span> Gateway Fee:
            </span>

            <div style={{ display: "inline-flex", gap: "0.45rem" }}>
              <button
                type="button"
                onClick={() => {
                  setGatewayFeeType("percent");
                  setGatewayFeeError("");
                }}
                style={{
                  height: "34px",
                  padding: "0 0.9rem",
                  borderRadius: "9999px",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  border:
                    gatewayFeeType === "percent"
                      ? "1px solid #bae6fd"
                      : "1px solid rgba(255,255,255,0.14)",
                  background:
                    gatewayFeeType === "percent"
                      ? "linear-gradient(135deg, #e0f2fe, #bae6fd)"
                      : "rgba(255,255,255,0.06)",
                  color: gatewayFeeType === "percent" ? "#0c4a6e" : "#e2e8f0",
                  boxShadow:
                    gatewayFeeType === "percent"
                      ? "0 0 12px rgba(186, 230, 253, 0.3)"
                      : "none",
                }}
              >
                % Percent
              </button>
              <button
                type="button"
                onClick={() => {
                  setGatewayFeeType("amount");
                  setGatewayFeeError("");
                }}
                style={{
                  height: "34px",
                  padding: "0 0.9rem",
                  borderRadius: "9999px",
                  fontSize: "0.82rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                  border:
                    gatewayFeeType === "amount"
                      ? "1px solid #bae6fd"
                      : "1px solid rgba(255,255,255,0.14)",
                  background:
                    gatewayFeeType === "amount"
                      ? "linear-gradient(135deg, #e0f2fe, #bae6fd)"
                      : "rgba(255,255,255,0.06)",
                  color: gatewayFeeType === "amount" ? "#0c4a6e" : "#e2e8f0",
                  boxShadow:
                    gatewayFeeType === "amount"
                      ? "0 0 12px rgba(186, 230, 253, 0.3)"
                      : "none",
                }}
              >
                ₹ Rupees
              </button>
            </div>

            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                background: "rgba(255,255,255,0.09)",
                border: gatewayFeeError ? "1px solid #f87171" : "1px solid rgba(186, 230, 253, 0.35)",
                borderRadius: "10px",
                padding: "0 0.7rem",
                height: "34px",
                gap: "0.35rem",
              }}
            >
              {gatewayFeeType === "amount" && (
                <span style={{ color: "#bae6fd", fontSize: "0.86rem", fontWeight: 700 }}>₹</span>
              )}
              <input
                type="number"
                step="any"
                min="0"
                max={gatewayFeeType === "percent" ? "100" : undefined}
                required
                placeholder={gatewayFeeType === "percent" ? "e.g. 2" : "e.g. 50"}
                value={gatewayFeeValue}
                onChange={(e) => {
                  setGatewayFeeValue(e.target.value);
                  if (gatewayFeeError) setGatewayFeeError("");
                }}
                style={{
                  width: "84px",
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: "#fff",
                  fontSize: "0.88rem",
                  fontWeight: 600,
                }}
              />
              {gatewayFeeType === "percent" && (
                <span style={{ color: "#bae6fd", fontSize: "0.86rem", fontWeight: 700 }}>%</span>
              )}
            </div>

            <button
              type="submit"
              disabled={gatewayFeeSaving}
              style={{
                height: "34px",
                padding: "0 1.15rem",
                fontSize: "0.83rem",
                fontWeight: 700,
                borderRadius: "10px",
                border: "1px solid #bbf7d0",
                background: "linear-gradient(135deg, #f0fdf4, #bbf7d0)",
                color: "#064e3b",
                cursor: gatewayFeeSaving ? "not-allowed" : "pointer",
                opacity: gatewayFeeSaving ? 0.7 : 1,
                boxShadow: "0 2px 12px rgba(187, 247, 208, 0.28)",
                transition: "all 0.2s ease",
              }}
            >
              {gatewayFeeSaving ? "Applying..." : "✓ Apply Fee"}
            </button>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", flexWrap: "wrap" }}>
            <span
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "#f87171",
                background: "rgba(248, 113, 113, 0.14)",
                padding: "4px 10px",
                borderRadius: "9999px",
              }}
            >
              Active: {activeFeeConfig.type === "amount" ? `₹${activeFeeConfig.value}` : `${activeFeeConfig.value}%`}
            </span>
            {gatewayFeeSavedMsg && (
              <span style={{ fontSize: "0.76rem", color: "#34d399", fontWeight: 600 }}>
                ✓ {gatewayFeeSavedMsg}
              </span>
            )}
            {gatewayFeeError && (
              <span style={{ fontSize: "0.76rem", color: "#f87171", fontWeight: 600 }}>
                ⚠️ {gatewayFeeError}
              </span>
            )}
          </div>
        </form>
      </div>

      {/* 5 Financial Metric Cards without subtext */}
      <div className="stats-row" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", marginBottom: "2rem" }}>
        {/* TOTAL NET REVENUE */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #34d399" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#34d399" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(52, 211, 153, 0.15)",
                  border: "1px solid rgba(52, 211, 153, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  💵
                </span>
              </span>
              <span>TOTAL NET REVENUE</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#34d399", margin: "0.5rem 0 0" }}>
            {currentFinancesData.netRevenue}
          </div>
        </div>

        {/* TOTAL PAID REVENUE */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #38bdf8" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#38bdf8" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(56, 189, 248, 0.15)",
                  border: "1px solid rgba(56, 189, 248, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  💳
                </span>
              </span>
              <span>TOTAL PAID REVENUE</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#38bdf8", margin: "0.5rem 0 0" }}>
            {currentFinancesData.paidRevenue}
          </div>
        </div>

        {/* TOTAL COD REVENUE */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #a78bfa" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#a78bfa" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(167, 139, 250, 0.15)",
                  border: "1px solid rgba(167, 139, 250, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  📦
                </span>
              </span>
              <span>TOTAL COD REVENUE</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#a78bfa", margin: "0.5rem 0 0" }}>
            {currentFinancesData.codRevenue}
          </div>
        </div>

        {/* TOTAL REFUNDS */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #f43f5e" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fb7185" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(244, 63, 94, 0.15)",
                  border: "1px solid rgba(244, 63, 94, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  ↩️
                </span>
              </span>
              <span>TOTAL REFUNDS</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#fb7185", margin: "0.5rem 0 0" }}>
            {currentFinancesData.totalRefunds}
          </div>
        </div>

        {/* REFUND RATIO */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #fbbf24" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#fbbf24" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(251, 191, 36, 0.15)",
                  border: "1px solid rgba(251, 191, 36, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  📉
                </span>
              </span>
              <span>REFUND RATIO</span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#fbbf24", margin: "0.5rem 0 0" }}>
            {currentFinancesData.refundRatio}
          </div>
        </div>

        {/* GATEWAY FEES */}
        <div className="stat-card metric-card" style={{ borderLeft: "3px solid #f87171" }}>
          <div className="stat-header">
            <span className="stat-label" style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#f87171" }}>
              <span
                style={{
                  display: "inline-grid",
                  placeItems: "center",
                  width: "26px",
                  height: "26px",
                  minWidth: "26px",
                  minHeight: "26px",
                  borderRadius: "6px",
                  background: "rgba(248, 113, 113, 0.15)",
                  border: "1px solid rgba(248, 113, 113, 0.3)",
                  fontSize: "0.85rem",
                  lineHeight: "1",
                  boxSizing: "border-box",
                  padding: 0,
                  margin: 0,
                }}
              >
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                  ⚡
                </span>
              </span>
              <span>
                GATEWAY FEES ({activeFeeConfig.type === "amount" ? `₹${activeFeeConfig.value}` : `${activeFeeConfig.value}%`})
              </span>
            </span>
          </div>
          <div className="stat-value" style={{ color: "#f87171", margin: "0.5rem 0 0" }}>

            {currentFinancesData.fees}
          </div>
        </div>
      </div>


      {/* Toolbar: Search on Left & Type Filter on Right */}
      <div className="toolbar" style={{ flexWrap: "wrap", gap: "1rem" }}>
        <div className="toolbar-left" style={{ flex: "1 1 300px" }}>
          <div className="toolbar-search" style={{ width: "100%", maxWidth: "380px" }}>
            <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>🔍</span>
            <input
              type="text"
              placeholder="Search reference, order, or gateway..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "0.85rem" }}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Right side filter dropdown */}
        <div className="toolbar-right" style={{ background: "transparent", border: "none", display: "flex", alignItems: "center", gap: "8px" }}>
          <label style={{ fontSize: "0.8rem", color: "var(--text-muted)", fontWeight: 600 }}>
            Type:
          </label>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            style={{
              background: "var(--bg-card)",
              color: typeFilter !== "all" ? "var(--purple-light)" : "var(--text-secondary)",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-md)",
              padding: "0.45rem 0.85rem",
              fontSize: "0.84rem",
              cursor: "pointer",
              outline: "none",
              fontWeight: typeFilter !== "all" ? 600 : 500,
            }}
          >
            <option value="all" style={{ background: "#161922", color: "#fff" }}>All Types</option>
            <option value="sale" style={{ background: "#161922", color: "#fff" }}>Sales</option>
            <option value="payout" style={{ background: "#161922", color: "#fff" }}>Payouts</option>
            <option value="refund" style={{ background: "#161922", color: "#fff" }}>Refunds</option>
            <option value="expense" style={{ background: "#161922", color: "#fff" }}>Expenses</option>
          </select>
        </div>
      </div>

      {/* Transactions Table: Data center aligned to match other admin tables */}
      <div className="data-table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ textAlign: "center" }}>Txn Reference</th>
              <th style={{ textAlign: "center" }}>Date</th>
              <th style={{ textAlign: "center" }}>Description / Source</th>
              <th style={{ textAlign: "center" }}>Payment Channel</th>
              <th style={{ textAlign: "center" }}>Gross Amount</th>
              <th style={{ textAlign: "center" }}>Gateway Fee</th>
              <th style={{ textAlign: "center" }}>Net Amount</th>
              <th style={{ textAlign: "center" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredTxns.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-muted)" }}>
                  <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>💰</div>
                  <div style={{ fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.25rem" }}>
                    No transactions found
                  </div>
                  <div style={{ fontSize: "0.82rem" }}>
                    {search || typeFilter !== "all"
                      ? "Try clearing your filters or search term to see all financial entries."
                      : "Record your first transaction using the button above."}
                  </div>
                </td>
              </tr>
            ) : (
              txnsPagination.paginatedItems.map(t => {
                const isPositive = t.amount.startsWith("+");
                const dyn = getTxnDynamicAmounts(t);
                return (
                  <tr key={t.id}>
                    <td style={{ textAlign: "center" }}>
                      <code
                        style={{
                          background: "rgba(255, 255, 255, 0.05)",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "0.82rem",
                          color: "var(--purple-light)",
                          fontFamily: "monospace",
                          border: "1px solid rgba(139, 92, 246, 0.2)",
                        }}
                      >
                        {t.id}
                      </code>
                    </td>
                    <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                      {t.date}
                    </td>
                    <td style={{ textAlign: "center", maxWidth: "280px" }}>
                      <div
                        title={t.title}
                        style={{
                          fontWeight: 600,
                          color: "#fff",
                          fontSize: "0.88rem",
                          maxWidth: "260px",
                          margin: "0 auto",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {t.title}
                      </div>
                      <span
                        style={{
                          fontSize: "0.7rem",
                          color:
                            t.type === "Sale"
                              ? "#34d399"
                              : t.type === "Payout"
                                ? "#38bdf8"
                                : t.type === "Refund"
                                  ? "#fbbf24"
                                  : "#f87171",
                          textTransform: "uppercase",
                          fontWeight: 600,
                          letterSpacing: "0.5px",
                        }}
                      >
                        {t.type}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                      {t.channel}
                    </td>
                    <td
                      style={{
                        textAlign: "center",
                        fontWeight: 700,
                        color: isPositive ? "#34d399" : "#f87171",
                        fontSize: "0.92rem",
                      }}
                    >
                      {formatCurrencyString(t.amount)}
                    </td>
                    <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                      {dyn.feeLabel}
                    </td>
                    <td style={{ textAlign: "center", fontWeight: 700, color: "#fff", fontSize: "0.92rem" }}>
                      {dyn.netLabel}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      <span
                        className={`status-badge status-${t.status === "completed"
                          ? "active"
                          : t.status === "cancelled" || t.status === "cancel"
                            ? "outstock"
                            : "inactive"
                          }`}
                      >
                        <span className="status-dot" />
                        {t.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <Pagination
        page={txnsPagination.page}
        totalItems={txnsPagination.totalItems}
        pageSize={txnsPagination.pageSize}
        onPageChange={txnsPagination.setPage}
        onPageSizeChange={txnsPagination.setPageSize}
      />
    </div>
  );
}




