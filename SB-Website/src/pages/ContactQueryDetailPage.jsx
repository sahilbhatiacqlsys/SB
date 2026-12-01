// src/pages/ContactQueryDetailPage.jsx
import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useStore } from "../context/StoreContext";
import { apiFetch } from "../api/client";
import {
  ArrowLeft,
  MessageSquare,
  Send,
  CheckCircle2,
  Paperclip,
  X,
  FileText,
} from "lucide-react";
import {
  readFilesAsAttachments,
  isImageAttachment,
  isVideoAttachment,
  isPdfAttachment,
} from "../utils/attachments";

function getStatusBadgeStyle(status) {
  if (status === "Resolved") {
    return {
      background: "rgba(16, 185, 129, 0.2)",
      color: "#6ee7b7",
      border: "1px solid rgba(16, 185, 129, 0.45)",
    };
  }
  if (status === "In Progress") {
    return {
      background: "rgba(250, 204, 21, 0.18)",
      color: "#fde047",
      border: "1px solid rgba(250, 204, 21, 0.4)",
    };
  }
  return {
    background: "rgba(248, 113, 113, 0.18)",
    color: "#fca5a5",
    border: "1px solid rgba(248, 113, 113, 0.4)",
  };
}

function formatQueryDisplayId(rawId) {
  if (!rawId) return "";
  const str = String(rawId);
  if (str.startsWith("#QRY-")) return str;
  const digits = str.replace(/\D/g, "");
  return `#QRY-${digits ? digits.slice(-3) : str.slice(-4)}`;
}

export default function ContactQueryDetailPage() {
  const { id } = useParams();
  const ticketId = decodeURIComponent(id || "");
  const navigate = useNavigate();
  const { user, guestId } = useStore();

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [followUpText, setFollowUpText] = useState("");
  const [attachments, setAttachments] = useState([]);
  const [sending, setSending] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);

  const chatContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  const loadTicket = async () => {
    try {
      const qs = new URLSearchParams();
      if (user?.id) qs.set("customerId", user.id);
      if (user?.email) qs.set("email", user.email);
      if (user?.phone) qs.set("phone", user.phone);
      const data = await apiFetch(`/queries${qs.toString() ? `?${qs.toString()}` : ""}`);
      if (Array.isArray(data)) {
        const mapped = data.map((q) => ({
          ...q,
          status: q.webStatus || (q.status === "resolved" ? "Resolved" : q.status === "in_progress" ? "In Progress" : "New"),
        }));
        const found = mapped.find((q) => q.id === ticketId) || null;
        setTicket(found);
      }
    } catch (err) {
      console.error("Failed to load ticket:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTicket();
    const timer = setInterval(loadTicket, 3000);
    return () => clearInterval(timer);
  }, [ticketId, user?.id, guestId]);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [ticket?.messages?.length]);

  const handleFileChange = async (e) => {
    const newFiles = await readFilesAsAttachments(e.target.files);
    if (newFiles.length > 0) {
      setAttachments((prev) => [...prev, ...newFiles]);
    }
    e.target.value = "";
  };

  const handleSendFollowUp = async (e) => {
    e.preventDefault();
    if ((!followUpText.trim() && attachments.length === 0) || !ticket || sending) return;
    setSending(true);
    try {
      const updated = await apiFetch(`/queries/${encodeURIComponent(ticket.id)}/reply`, {
        method: "POST",
        body: JSON.stringify({
          sender: "user",
          text: followUpText.trim(),
          attachments,
        }),
      });
      setTicket({
        ...updated,
        status: updated.webStatus || (updated.status === "resolved" ? "Resolved" : updated.status === "in_progress" ? "In Progress" : "New"),
      });
      setFollowUpText("");
      setAttachments([]);
    } catch (err) {
      console.error("Failed to send follow-up:", err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "4rem 1.5rem", textAlign: "center", color: "var(--text-muted)" }}>
        Loading ticket details...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="container" style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
        <h2 style={{ color: "#fff", marginBottom: "1rem" }}>Ticket not found</h2>
        <button className="btn-primary" onClick={() => navigate("/contact")} style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          <ArrowLeft size={16} /> Back to Contact & Support
        </button>
      </div>
    );
  }

  const lastMessage = ticket.messages?.[ticket.messages.length - 1];
  const isResolved = ticket.status === "Resolved";
  const canUserReply = !isResolved && lastMessage?.sender === "admin";
  const isWaitingForAdmin = !isResolved && lastMessage?.sender === "user";

  return (
    <div className="page-wrap" style={{ padding: "2rem 1.5rem 4rem", width: "100%", maxWidth: "1280px", margin: "0 auto" }}>
      {/* Back Button */}
      <button
        type="button"
        onClick={() => navigate("/contact")}
        style={{
          background: "rgba(255, 255, 255, 0.06)",
          border: "1px solid var(--border)",
          color: "#e2e8f0",
          padding: "0.55rem 1rem",
          borderRadius: "10px",
          fontSize: "0.86rem",
          fontWeight: 600,
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: "8px",
          marginBottom: "1.5rem",
        }}
      >
        <ArrowLeft size={16} /> Back to Contact & Support
      </button>

      <div
        style={{
          padding: "1.75rem",
          borderRadius: "16px",
          background: "rgba(255, 255, 255, 0.03)",
          border: "1px solid var(--border)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: "1rem",
            paddingBottom: "1.1rem",
            borderBottom: "1px solid var(--border)",
            marginBottom: "1.25rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "6px" }}>
              <code
                style={{
                  color: "var(--accent-purple-light)",
                  fontSize: "0.95rem",
                  fontWeight: 700,
                  background: "rgba(139, 92, 246, 0.15)",
                  padding: "4px 10px",
                  borderRadius: "6px",
                }}
              >
                {formatQueryDisplayId(ticket.id)}
              </code>
              <span
                className="badge"
                style={{
                  fontSize: "0.78rem",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  fontWeight: 600,
                  ...getStatusBadgeStyle(ticket.status),
                }}
              >
                {ticket.status}
              </span>
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.84rem", margin: 0 }}>
              Submitted on {ticket.date}
            </p>
          </div>
        </div>

        {/* User Info */}
        {(ticket.name || ticket.email || ticket.phone) && (
          <div
            style={{
              background: "rgba(255, 255, 255, 0.03)",
              padding: "0.85rem 1.1rem",
              borderRadius: "10px",
              border: "1px solid var(--border)",
              marginBottom: "1.5rem",
              fontSize: "0.84rem",
              color: "var(--text-muted)",
              display: "flex",
              flexWrap: "wrap",
              gap: "1rem",
            }}
          >
            {ticket.name && (
              <span>
                <strong style={{ color: "#e2e8f0" }}>User:</strong> {ticket.name}
              </span>
            )}
            {ticket.email && (
              <span>
                <strong style={{ color: "#e2e8f0" }}>Email:</strong> {ticket.email}
              </span>
            )}
            {ticket.phone && (
              <span>
                <strong style={{ color: "#e2e8f0" }}>Phone:</strong> {ticket.phone}
              </span>
            )}
          </div>
        )}

        {/* Conversation & Issue Updates */}
        <h4 style={{ color: "#fff", fontSize: "1rem", marginBottom: "0.9rem", display: "flex", alignItems: "center", gap: "8px" }}>
          <MessageSquare size={17} color="#a78bfa" />
          <span>Conversation &amp; Issue Updates</span>
        </h4>

        <div
          ref={chatContainerRef}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "1rem",
            width: "100%",
            boxSizing: "border-box",
            maxHeight: "min(480px, 55vh)",
            overflowY: "auto",
            paddingRight: "6px",
          }}
        >
          {ticket.messages?.map((msg, i) => {
            const isAdmin = msg.sender === "admin";
            return (
              <div
                key={i}
                style={{
                  padding: "1.1rem 1.25rem",
                  borderRadius: "14px",
                  background: isAdmin
                    ? "linear-gradient(135deg, rgba(6, 182, 212, 0.12) 0%, rgba(16, 185, 129, 0.12) 100%)"
                    : "rgba(255, 255, 255, 0.05)",
                  border: isAdmin
                    ? "1px solid rgba(6, 182, 212, 0.3)"
                    : "1px solid rgba(255, 255, 255, 0.1)",
                  fontSize: "0.9rem",
                  width: "100%",
                  boxSizing: "border-box",
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <strong style={{ color: isAdmin ? "#38bdf8" : "#c4b5fd", fontSize: "0.82rem" }}>
                    {isAdmin ? "🛡️ SB Store Support Team" : `👤 ${ticket.name || "You"}`}
                  </strong>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{msg.time}</span>
                </div>

                {msg.text && (
                  <p style={{ color: "#e2e8f0", lineHeight: 1.6, margin: 0, whiteSpace: "pre-wrap" }}>
                    {msg.text}
                  </p>
                )}

                {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: msg.text ? "0.75rem" : 0 }}>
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
                                maxWidth: "220px",
                                maxHeight: "160px",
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
                              gap: "8px",
                              padding: "0.55rem 0.9rem",
                              borderRadius: "8px",
                              background: "rgba(139, 92, 246, 0.15)",
                              border: "1px solid rgba(139, 92, 246, 0.35)",
                              color: "#c4b5fd",
                              fontSize: "0.82rem",
                              textDecoration: "none",
                            }}
                          >
                            <FileText size={16} />
                            <span>{att.name}</span>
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
                            padding: "0.5rem 0.8rem",
                            borderRadius: "8px",
                            background: "rgba(255,255,255,0.08)",
                            color: "#e2e8f0",
                            fontSize: "0.82rem",
                            textDecoration: "none",
                          }}
                        >
                          <Paperclip size={14} /> {att.name}
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Follow-up Reply Section */}
        {isResolved ? (
          <div
            style={{
              marginTop: "1.5rem",
              padding: "0.9rem 1.1rem",
              borderRadius: "12px",
              background: "rgba(16, 185, 129, 0.1)",
              border: "1px solid rgba(16, 185, 129, 0.25)",
              color: "#6ee7b7",
              fontSize: "0.88rem",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <CheckCircle2 size={17} />
            <span>This ticket has been marked as <strong>Resolved</strong>.</span>
          </div>
        ) : isWaitingForAdmin ? (
          <div
            style={{
              marginTop: "1.5rem",
              padding: "0.9rem 1.1rem",
              borderRadius: "12px",
              background: "rgba(139, 92, 246, 0.08)",
              border: "1px solid rgba(139, 92, 246, 0.2)",
              color: "var(--text-muted)",
              fontSize: "0.86rem",
            }}
          >
            ⏳ Waiting for SB Store Support Team to reply. You can send another follow-up once they respond.
          </div>
        ) : canUserReply ? (
          <form onSubmit={handleSendFollowUp} style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)" }}>
            <label style={{ display: "block", fontSize: "0.84rem", fontWeight: 600, color: "#cbd5e1", marginBottom: "0.5rem" }}>
              Send Follow-up Message to Support Team
            </label>

            {attachments.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                {attachments.map((att, idx) => (
                  <span
                    key={idx}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "4px 10px",
                      borderRadius: "8px",
                      background: "rgba(139, 92, 246, 0.18)",
                      border: "1px solid rgba(139, 92, 246, 0.35)",
                      color: "#e2e8f0",
                      fontSize: "0.78rem",
                    }}
                  >
                    {att.name}
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                      style={{ background: "none", border: "none", color: "#fca5a5", cursor: "pointer", padding: 0, display: "flex" }}
                    >
                      <X size={14} />
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end", flexWrap: "wrap" }}>
              <textarea
                rows={2}
                placeholder="Type your reply here..."
                value={followUpText}
                onChange={(e) => setFollowUpText(e.target.value)}
                style={{
                  flex: "1 1 240px",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid var(--border)",
                  color: "#fff",
                  fontSize: "0.9rem",
                  resize: "vertical",
                }}
              />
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
                  background: "rgba(255,255,255,0.08)",
                  border: "1px solid var(--border)",
                  color: "#e2e8f0",
                  padding: "0.75rem 1rem",
                  borderRadius: "10px",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "0.85rem",
                }}
              >
                <Paperclip size={16} /> Attach
              </button>
              <button
                type="submit"
                disabled={sending || (!followUpText.trim() && attachments.length === 0)}
                className="btn-primary"
                style={{
                  padding: "0.75rem 1.25rem",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  opacity: sending || (!followUpText.trim() && attachments.length === 0) ? 0.5 : 1,
                }}
              >
                <Send size={16} /> {sending ? "Sending..." : "Send"}
              </button>
            </div>
          </form>
        ) : null}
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
