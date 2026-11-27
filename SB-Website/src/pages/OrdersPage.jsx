// src/pages/OrdersPage.jsx
import React, { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { Package, Truck, CheckCircle2, Clock, ChevronRight, ShieldCheck, ArrowRight, FileText } from "lucide-react";

export default function OrdersPage() {
  const { orders } = useStore();
  const [searchParams] = useSearchParams();
  const successOrderId = searchParams.get("success");

  const [selectedOrder, setSelectedOrder] = useState(() => {
    if (successOrderId) {
      return orders.find((o) => o.id === successOrderId) || orders[0];
    }
    return orders[0];
  });

  return (
    <div style={{ maxWidth: "1320px", margin: "0 auto", padding: "2.5rem 1.5rem 5rem" }}>
      {/* Success Notification if redirected from checkout */}
      {successOrderId && (
        <div
          style={{
            padding: "1.25rem 1.75rem",
            background: "var(--brutal-green)",
            border: "3px solid #000000",
            boxShadow: "6px 6px 0px #000000",
            marginBottom: "2.5rem",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ width: "42px", height: "42px", background: "#000", color: "#fff", border: "2px solid #000", display: "grid", placeItems: "center" }}>
              <CheckCircle2 size={24} color="var(--brutal-green)" />
            </div>
            <div>
              <h3 style={{ color: "#000", fontSize: "1.2rem", fontWeight: 900, textTransform: "uppercase" }}>
                ORDER #{successOrderId} CONFIRMED!
              </h3>
              <p style={{ color: "#000", fontSize: "0.85rem", fontWeight: 700 }}>
                TRACKING UPDATES HAVE BEEN DISPATCHED TO YOUR REGISTERED CONTACT.
              </p>
            </div>
          </div>
          <span
            style={{
              background: "#000000",
              color: "#ffffff",
              padding: "4px 10px",
              fontSize: "0.78rem",
              fontWeight: 900,
              textTransform: "uppercase",
            }}
          >
            INSTANT FULFILLMENT QUEUED
          </span>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <div
          style={{
            display: "inline-block",
            background: "var(--brutal-yellow)",
            border: "2px solid #000",
            boxShadow: "3px 3px 0px #000",
            padding: "2px 8px",
            fontSize: "0.75rem",
            fontWeight: 900,
            textTransform: "uppercase",
            marginBottom: "0.6rem",
          }}
        >
          LOGISTICS // REAL-TIME DISPATCH
        </div>
        <h1 style={{ fontSize: "2.4rem", color: "#000", fontWeight: 900, textTransform: "uppercase" }}>
          MY ORDER HISTORY
        </h1>
        <p style={{ color: "#404040", fontSize: "0.95rem", fontWeight: 700 }}>
          TRACK REAL-TIME SHIPMENT STATUS, CARRIER TRACKING ID, AND DOWNLOAD GST INVOICES.
        </p>
      </div>

      {orders.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            border: "3px solid #000000",
            boxShadow: "6px 6px 0px #000000",
            padding: "4rem 2rem",
            textAlign: "center",
          }}
        >
          <Package size={52} color="#000" style={{ margin: "0 auto 1rem" }} />
          <h3 style={{ color: "#000", fontSize: "1.4rem", fontWeight: 900, textTransform: "uppercase", marginBottom: "0.5rem" }}>
            NO ORDERS PLACED YET
          </h3>
          <p style={{ color: "#525252", fontWeight: 700, marginBottom: "1.5rem" }}>
            DISCOVER OUR NEW ARRIVALS AND PLACE YOUR FIRST ORDER.
          </p>
          <Link to="/shop" className="btn-primary">
            BROWSE CATALOG
          </Link>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
            gap: "2.5rem",
            alignItems: "flex-start",
          }}
        >
          {/* Left Column: Order Cards List */}
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {orders.map((order) => {
              const isSelected = selectedOrder?.id === order.id;
              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  style={{
                    padding: "1.35rem",
                    background: isSelected ? "var(--brutal-yellow)" : "#ffffff",
                    border: "3px solid #000000",
                    boxShadow: isSelected ? "7px 7px 0px #000000" : "4px 4px 0px #000000",
                    transform: isSelected ? "translate(-2px, -2px)" : "none",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.85rem" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <strong style={{ color: "#000", fontSize: "1.1rem", fontWeight: 900 }}>{order.id}</strong>
                        <span
                          style={{
                            background:
                              order.status === "Delivered"
                                ? "var(--brutal-green)"
                                : order.status === "Shipped"
                                ? "var(--brutal-cyan)"
                                : "var(--brutal-yellow)",
                            color: "#000",
                            border: "1.5px solid #000",
                            boxShadow: "2px 2px 0px #000",
                            padding: "2px 8px",
                            fontSize: "0.72rem",
                            fontWeight: 900,
                            textTransform: "uppercase",
                          }}
                        >
                          {order.status}
                        </span>
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#404040", fontWeight: 800 }}>
                        PLACED ON {order.date}
                      </div>
                    </div>
                    <div style={{ fontSize: "1.25rem", fontWeight: 900, color: "#000" }}>
                      ₹{order.total.toLocaleString("en-IN")}
                    </div>
                  </div>

                  {/* Thumbnail snippet */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginTop: "1rem",
                      paddingTop: "0.85rem",
                      borderTop: "2px dashed #000",
                    }}
                  >
                    {order.items.slice(0, 3).map((item, i) => (
                      <img
                        key={i}
                        src={item.img}
                        alt={item.name}
                        style={{
                          width: "46px",
                          height: "46px",
                          border: "2px solid #000",
                          boxShadow: "2px 2px 0px #000",
                          objectFit: "cover",
                        }}
                      />
                    ))}
                    <div style={{ flex: 1, fontSize: "0.85rem", color: "#000", fontWeight: 800 }}>
                      {order.items[0]?.name}
                      {order.items.length > 1 && ` +${order.items.length - 1} MORE`}
                    </div>
                    <ChevronRight size={20} color="#000" strokeWidth={3} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Active Order Tracking Timeline & Details */}
          {selectedOrder && (
            <div
              style={{
                background: "#ffffff",
                border: "4px solid #000000",
                boxShadow: "8px 8px 0px #000000",
                padding: "2rem",
                position: "sticky",
                top: "100px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <span style={{ fontSize: "0.75rem", background: "var(--brutal-cyan)", border: "1.5px solid #000", padding: "2px 6px", fontWeight: 900 }}>
                    SHIPMENT TRACKING DETAILS
                  </span>
                  <h3 style={{ fontSize: "1.5rem", color: "#000", fontWeight: 900, marginTop: "4px" }}>
                    {selectedOrder.id}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => alert(`Downloading official GST invoice for ${selectedOrder.id}...`)}
                  style={{
                    padding: "0.5rem 1rem",
                    background: "#ffffff",
                    border: "2px solid #000000",
                    boxShadow: "3px 3px 0px #000000",
                    color: "#000000",
                    fontSize: "0.8rem",
                    fontWeight: 900,
                    textTransform: "uppercase",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    cursor: "pointer",
                  }}
                >
                  <FileText size={16} /> DOWNLOAD INVOICE
                </button>
              </div>

              {/* Neo-Brutalist Step Progress Bar */}
              <div style={{ padding: "1.5rem 0", marginBottom: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", position: "relative", marginBottom: "0.75rem" }}>
                  {/* Background Track */}
                  <div
                    style={{
                      position: "absolute",
                      top: "16px",
                      left: "5%",
                      right: "5%",
                      height: "4px",
                      background: "#000000",
                      zIndex: 1,
                    }}
                  />

                  {["Placed", "Confirmed", "Shipped", "Delivered"].map((step, idx) => {
                    const stepNum = idx + 1;
                    const isDone = selectedOrder.statusStep >= stepNum;
                    return (
                      <div
                        key={step}
                        style={{
                          zIndex: 3,
                          textAlign: "center",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            background: isDone ? "var(--brutal-green)" : "#ffffff",
                            border: "3px solid #000000",
                            boxShadow: isDone ? "2px 2px 0px #000" : "none",
                            color: "#000000",
                            fontSize: "0.85rem",
                            fontWeight: 900,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          {isDone ? "✓" : stepNum}
                        </div>
                        <span
                          style={{
                            fontSize: "0.78rem",
                            color: "#000",
                            marginTop: "8px",
                            fontWeight: 900,
                            textTransform: "uppercase",
                            background: isDone ? "var(--brutal-yellow)" : "transparent",
                            padding: isDone ? "1px 6px" : "0",
                            border: isDone ? "1px solid #000" : "none",
                          }}
                        >
                          {step}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Carrier & Tracking Meta Grid */}
              <div
                style={{
                  padding: "1.25rem",
                  background: "#f9f9f9",
                  border: "3px solid #000000",
                  boxShadow: "4px 4px 0px #000000",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "1.2rem",
                  marginBottom: "1.5rem",
                }}
              >
                <div>
                  <span style={{ color: "#525252", display: "block", fontSize: "0.75rem", fontWeight: 900, textTransform: "uppercase" }}>
                    CARRIER PARTNER
                  </span>
                  <strong style={{ color: "#000", fontSize: "0.95rem", fontWeight: 900 }}>
                    {selectedOrder.carrier}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#525252", display: "block", fontSize: "0.75rem", fontWeight: 900, textTransform: "uppercase" }}>
                    TRACKING AIRWAY BILL
                  </span>
                  <strong style={{ color: "#000", fontFamily: "var(--font-mono)", fontSize: "0.95rem", fontWeight: 900 }}>
                    {selectedOrder.trackingNumber}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#525252", display: "block", fontSize: "0.75rem", fontWeight: 900, textTransform: "uppercase" }}>
                    ESTIMATED DELIVERY
                  </span>
                  <strong style={{ color: "var(--brutal-green)", background: "#000", padding: "1px 6px", fontSize: "0.85rem", fontWeight: 900 }}>
                    {selectedOrder.estimatedDelivery}
                  </strong>
                </div>
                <div>
                  <span style={{ color: "#525252", display: "block", fontSize: "0.75rem", fontWeight: 900, textTransform: "uppercase" }}>
                    PAYMENT MODE
                  </span>
                  <strong style={{ color: "#000", fontSize: "0.95rem", fontWeight: 900 }}>
                    {selectedOrder.paymentMode}
                  </strong>
                </div>
              </div>

              {/* Shipping Address */}
              <div style={{ marginBottom: "1.5rem", borderTop: "2px dashed #000", paddingTop: "1rem" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 900, textTransform: "uppercase", color: "#525252", display: "block", marginBottom: "4px" }}>
                  SHIPPING DESTINATION:
                </span>
                <div style={{ color: "#000", fontWeight: 900, fontSize: "0.9rem" }}>
                  {selectedOrder.shippingAddress.name} • {selectedOrder.shippingAddress.phone}
                </div>
                <div style={{ color: "#262626", fontSize: "0.85rem", fontWeight: 700 }}>
                  {selectedOrder.shippingAddress.address}, {selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state} - {selectedOrder.shippingAddress.pincode}
                </div>
              </div>

              {/* Items Breakdown in Parcel */}
              <div style={{ borderTop: "2px dashed #000", paddingTop: "1rem" }}>
                <span style={{ fontSize: "0.78rem", fontWeight: 900, textTransform: "uppercase", color: "#525252", display: "block", marginBottom: "8px" }}>
                  ITEMS IN THIS PARCEL:
                </span>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {selectedOrder.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "8px",
                        background: "#f4f4f4",
                        border: "1.5px solid #000",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <img
                          src={item.img}
                          alt={item.name}
                          style={{ width: "36px", height: "36px", border: "1.5px solid #000", objectFit: "cover" }}
                        />
                        <div>
                          <div style={{ color: "#000", fontWeight: 900, fontSize: "0.85rem" }}>{item.name}</div>
                          <div style={{ color: "#525252", fontSize: "0.75rem", fontWeight: 700 }}>QTY: {item.quantity}</div>
                        </div>
                      </div>
                      <div style={{ fontWeight: 900, color: "#000", fontSize: "0.95rem" }}>
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
