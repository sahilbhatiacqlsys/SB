import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { INITIAL_QUERIES } from "./QueriesPage";
import { apiFetch } from "../api/client";
import {
  readFilesAsAttachments,
  isImageAttachment,
  isVideoAttachment,
  isPdfAttachment,
} from "../utils/attachments";

export default function QueryReplySubpage({ queriesList = INITIAL_QUERIES, onSaveQueryReply }) {
  const { queryId } = useParams();
  const navigate = useNavigate();
  const [liveQueries, setLiveQueries] = useState(queriesList);

  const decodedId = decodeURIComponent(queryId || "");
  const cleanId = decodedId.replace(/^#/, "").toLowerCase();
  const query = liveQueries.find(
    (q) => q.id === decodedId || q.id.toLowerCase() === decodedId.toLowerCase() || q.id.replace(/^#/, "").toLowerCase() === cleanId
  );

  const [currentQuery, setCurrentQuery] = useState(query);
  const [loading, setLoading] = useState(!query);
  const [replyText, setReplyText] = useState("");
  const [replyAttachments, setReplyAttachments] = useState([]);
  const [status, setStatus] = useState(query ? (query.status === "resolved" ? "resolved" : "in_progress") : "in_progress");
  const [formError, setFormError] = useState("");
  const [successMsg, setSuccessMsg] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const chatContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const hasInitializedStatus = useRef(Boolean(query));

  const handleFileChange = async (e) => {
    const newFiles = await readFilesAsAttachments(e.target.files);
    if (newFiles.length > 0) {
      setReplyAttachments((prev) => [...prev, ...newFiles]);
      if (formError) setFormError("");
    }
    e.target.value = "";
  };

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [currentQuery?.messages?.length]);

  useEffect(() => {
    const fetchLatest = () => {
      apiFetch("/queries")
        .then((data) => {
          if (Array.isArray(data) && data.length > 0) {
            setLiveQueries(data);
            const found = data.find(
              (q) => q.id === decodedId || q.id.toLowerCase() === decodedId.toLowerCase() || q.id.replace(/^#/, "").toLowerCase() === cleanId
            );
            if (found) {
              setCurrentQuery(found);
              if (!hasInitializedStatus.current) {
                setStatus(found.status === "resolved" ? "resolved" : "in_progress");
                hasInitializedStatus.current = true;
              }
            }
          }
        })
        .catch(() => { })
        .finally(() => setLoading(false));
    };
    fetchLatest();
    const timer = setInterval(fetchLatest, 3000);
    return () => clearInterval(timer);
  }, [decodedId, cleanId]);

  if (loading && !currentQuery) {
    return (
      <div className="category-form-subpage" style={{ padding: "3rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading ticket details...
      </div>
    );
  }

  if (!query && !currentQuery) {
    return (
      <div style={{ padding: "3rem 1.5rem", textAlign: "center" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📩</div>
        <h2 style={{ color: "#fff", marginBottom: "0.5rem" }}>Query Ticket Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "1.5rem" }}>
          The requested query ticket <code>{decodedId}</code> does not exist or has been deleted.
        </p>
        <button className="btn btn-primary" onClick={() => navigate("/queries")}>
          ← Back to Queries
        </button>
      </div>
    );
  }

  const q = currentQuery || query;
  const isResolved = q.status === "resolved";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (isResolved) {
      return;
    }

    if (!replyText.trim() && replyAttachments.length === 0) {
      setFormError("Admin Response / Resolution Note or attachment is compulsory before submit");
      return;
    }

    const msgText = replyText.trim();
    try {
      const updatedFromApi = await apiFetch(`/queries/${encodeURIComponent(q.id)}/reply`, {
        method: "POST",
        body: JSON.stringify({ sender: "admin", text: msgText, status, attachments: replyAttachments }),
      });
      setCurrentQuery(updatedFromApi);
      setReplyAttachments([]);
      if (onSaveQueryReply) {
        onSaveQueryReply(updatedFromApi);
      }
    } catch {
      const updated = {
        ...q,
        status: status,
        reply: msgText,
        messages: [...(q.messages || []), { sender: "admin", text: msgText, time: "Just now" }],
      };
      setCurrentQuery(updated);
      if (onSaveQueryReply) {
        onSaveQueryReply(updated);
      }
    }

    setReplyText("");
    setSuccessMsg(true);
    setTimeout(() => setSuccessMsg(false), 3000);
  };

  return (
    <div className="category-form-subpage" style={{ paddingBottom: "3rem", width: "100%", maxWidth: "100%" }}>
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
            onClick={() => navigate("/queries")}
          >
            ← Back to Queries
          </button>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
              <h1 className="page-title" style={{ margin: 0 }}>
                Ticket {q.id && q.id.startsWith("#") ? q.id : "#" + q.id}
              </h1>
              <span
                className={`status-badge status-${q.status === "resolved" ? "active" : q.status === "in_progress" ? "inactive" : "outstock"}`}
              >
                <span className="status-dot" />
                {q.status === "in_progress" ? "IN PROGRESS" : q.status.toUpperCase()}
              </span>
            </div>
            <p className="page-subtitle" style={{ margin: "0.25rem 0 0" }}>
              {q.subject}
            </p>
          </div>
        </div>
      </div>

      {/* Main Card */}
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
        {successMsg && (
          <div
            style={{
              padding: "0.85rem 1.15rem",
              background: "rgba(52, 211, 153, 0.12)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#6ee7b7",
              fontSize: "0.88rem",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>✓</span>
            <span>Response saved and ticket updated successfully! Redirecting...</span>
          </div>
        )}

        {/* Resolved Lock Notice */}
        {isResolved && (
          <div
            style={{
              padding: "0.85rem 1.15rem",
              background: "rgba(52, 211, 153, 0.12)",
              border: "1px solid rgba(52, 211, 153, 0.35)",
              borderRadius: "8px",
              color: "#6ee7b7",
              fontSize: "0.88rem",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <span>🔒</span>
            <span>This ticket has been marked <b>Resolved</b>. The resolution note is locked and cannot be edited.</span>
          </div>
        )}

        {/* Customer Information Block */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            padding: "1.1rem 1.25rem",
            borderRadius: "10px",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            marginBottom: "1.5rem",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
            <span style={{ fontWeight: 700, color: "#fff", fontSize: "1rem" }}>{q.customerName}</span>
            <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{q.date}</span>
          </div>
          <div style={{ fontSize: "0.86rem", color: "var(--purple-light)" }}>
            {q.customerEmail} • {q.customerPhone}
          </div>
          {q.orderId && (
            <div style={{ fontSize: "0.82rem", color: "var(--text-secondary)", marginTop: "6px" }}>
              Linked Order Ref: <strong style={{ color: "#fff", background: "rgba(139, 92, 246, 0.15)", padding: "2px 6px", borderRadius: "4px" }}>{q.orderId}</strong>
            </div>
          )}
        </div>

        {/* Conversation History */}
        <div className="form-field-group" style={{ marginBottom: "1.5rem" }}>
          <label style={{ color: "var(--text-muted)", fontSize: "0.84rem", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.5px", marginBottom: "0.5rem", display: "block" }}>
            Conversation History
          </label>
          <div
            ref={chatContainerRef}
            style={{
              background: "rgba(0, 0, 0, 0.35)",
              padding: "1rem",
              borderRadius: "12px",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              display: "flex",
              flexDirection: "column",
              gap: "0.75rem",
              maxHeight: "320px",
              overflowY: "auto",
            }}
          >
            {(q.messages && q.messages.length > 0
              ? q.messages
              : [{ sender: "user", text: q.message, time: q.date }]
            ).map((msg, idx) => {
              const isAdmin = msg.sender === "admin";
              return (
                <div
                  key={idx}
                  style={{
                    alignSelf: isAdmin ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                    background: isAdmin ? "rgba(139, 92, 246, 0.18)" : "rgba(255, 255, 255, 0.05)",
                    border: isAdmin ? "1px solid rgba(139, 92, 246, 0.4)" : "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: "10px",
                    padding: "0.75rem 1rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", marginBottom: "0.3rem", fontSize: "0.75rem" }}>
                    <span style={{ fontWeight: 700, color: isAdmin ? "#c4b5fd" : "#38bdf8" }}>
                      {isAdmin ? "🛡️ Admin Support" : `👤 ${q.customerName}`}
                    </span>
                    <span style={{ color: "var(--text-muted)" }}>{msg.time || ""}</span>
                  </div>
                  {msg.text && (
                    <div style={{ color: "#f8fafc", fontSize: "0.9rem", lineHeight: 1.5, whiteSpace: "pre-wrap" }}>
                      {msg.text}
                    </div>
                  )}
                  {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem", marginTop: msg.text ? "0.65rem" : 0 }}>
                      {msg.attachments.map((att, idx) => {
                        if (isImageAttachment(att)) {
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setPreviewImage(att)}
                              title={att.name}
                              style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}
                            >
                              <img
                                src={att.dataUrl}
                                alt={att.name}
                                style={{
                                  maxWidth: "200px",
                                  maxHeight: "140px",
                                  borderRadius: "8px",
                                  border: "1px solid rgba(255,255,255,0.15)",
                                  objectFit: "cover",
                                  display: "block",
                                }}
                              />
                            </button>
                          );
                        }
                        if (isVideoAttachment(att)) {
                          return (
                            <video
                              key={idx}
                              src={att.dataUrl}
                              controls
                              style={{
                                width: "100%",
                                maxWidth: "480px",
                                maxHeight: "320px",
                                borderRadius: "10px",
                                border: "1px solid rgba(255,255,255,0.15)",
                              }}
                            />
                          );
                        }
                        if (isPdfAttachment(att)) {
                          return (
                            <a
                              key={idx}
                              href={att.dataUrl}
                              download={att.name}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                padding: "0.45rem 0.75rem",
                                borderRadius: "8px",
                                background: "rgba(139, 92, 246, 0.18)",
                                border: "1px solid rgba(139, 92, 246, 0.35)",
                                color: "#c4b5fd",
                                fontSize: "0.8rem",
                                textDecoration: "none",
                              }}
                            >
                              📄 {att.name}
                            </a>
                          );
                        }
                        return (
                          <a
                            key={idx}
                            href={att.dataUrl}
                            download={att.name}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              padding: "0.45rem 0.75rem",
                              borderRadius: "8px",
                              background: "rgba(255,255,255,0.08)",
                              color: "#e2e8f0",
                              fontSize: "0.8rem",
                              textDecoration: "none",
                            }}
                          >
                            📎 {att.name}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Status Dropdown */}
          <div className="form-field-group" style={{ marginBottom: "1.5rem" }}>
            <label>Update Ticket Status *</label>
            <select
              value={status}
              disabled={isResolved}
              onChange={(e) => setStatus(e.target.value)}
              style={{
                width: "100%",
                padding: "0.65rem 0.95rem",
                background: isResolved ? "rgba(255, 255, 255, 0.05)" : "#181b2a",
                border: "1px solid rgba(139, 92, 246, 0.3)",
                borderRadius: "8px",
                color: isResolved ? "var(--text-muted)" : "#fff",
                fontSize: "0.9rem",
                cursor: isResolved ? "not-allowed" : "pointer",
              }}
            >
              <option value="in_progress">🟡 In Progress</option>
              <option value="resolved">🟢 Resolved</option>
            </select>
          </div>

          {/* Admin Response / Resolution Note */}
          <div className="form-field-group" style={{ marginBottom: "1.75rem" }}>
            <label>
              Admin Response / Resolution Note {!isResolved && <span style={{ color: "#ef4444" }}>* (Compulsory)</span>}
            </label>
            <textarea
              rows={5}
              disabled={isResolved}
              placeholder={
                isResolved
                  ? "Resolution note is locked."
                  : "Type official response to customer or internal resolution note (compulsory before submit)..."
              }
              value={replyText}
              onChange={(e) => {
                setReplyText(e.target.value);
                if (formError) setFormError("");
              }}
              className={formError ? "input-error" : ""}
              style={{
                background: isResolved ? "rgba(255, 255, 255, 0.04)" : "var(--bg-input)",
                color: isResolved ? "var(--text-secondary)" : "#fff",
                cursor: isResolved ? "not-allowed" : "text",
                lineHeight: 1.5,
              }}
            />
            <div className="field-error-slot">
              {formError && <span className="field-error-text">⚠️ {formError}</span>}
            </div>

            {!isResolved && (
              <div style={{ marginTop: "0.75rem" }}>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,video/*,application/pdf,.pdf"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(139, 92, 246, 0.3)",
                    color: "#cbd5e1",
                    padding: "0.5rem 0.9rem",
                    borderRadius: "8px",
                    fontSize: "0.82rem",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  📎 Attach Image, Video or PDF
                </button>
                {replyAttachments.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.6rem" }}>
                    {replyAttachments.map((att, idx) => (
                      <span
                        key={idx}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "4px 9px",
                          borderRadius: "6px",
                          background: "rgba(139, 92, 246, 0.18)",
                          border: "1px solid rgba(139, 92, 246, 0.35)",
                          color: "#e2e8f0",
                          fontSize: "0.76rem",
                        }}
                      >
                        {att.name}
                        <button
                          type="button"
                          onClick={() => setReplyAttachments((prev) => prev.filter((_, i) => i !== idx))}
                          style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", padding: 0, display: "flex" }}
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div style={{ display: "flex", gap: "1rem", justifyContent: "flex-end" }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => navigate("/queries")}
            >
              {isResolved ? "Back to Queries" : "Cancel"}
            </button>
            {!isResolved && (
              <button type="submit" className="btn btn-primary" style={{ minWidth: "140px" }}>
                <span>✓</span> Submit Response
              </button>
            )}
          </div>
        </form>
      </div>

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0, 0, 0, 0.85)",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "1.5rem",
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ position: "relative", maxWidth: "92vw", maxHeight: "88vh", textAlign: "center" }}
          >
            <img
              src={previewImage.dataUrl}
              alt={previewImage.name}
              style={{ maxWidth: "90vw", maxHeight: "80vh", borderRadius: "12px", objectFit: "contain" }}
            />
            <div style={{ marginTop: "0.75rem", display: "flex", justifyContent: "center", alignItems: "center", gap: "1rem" }}>
              <span style={{ color: "#e2e8f0", fontSize: "0.85rem" }}>{previewImage.name}</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                style={{
                  background: "rgba(255,255,255,0.12)",
                  border: "1px solid rgba(255,255,255,0.25)",
                  color: "#fff",
                  padding: "0.35rem 0.9rem",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "0.82rem",
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
