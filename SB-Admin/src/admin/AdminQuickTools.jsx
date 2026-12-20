import React, { useState, useEffect, useCallback } from "react";

const NOTES_STORAGE_KEY = "sb_admin_quick_notes";

function loadSavedNotes() {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveNotesToStorage(notes) {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

function safeEval(expr) {
  const cleaned = String(expr || "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/[^0-9+\-*/.%() ]/g, "");
  if (!cleaned.trim()) return "";
  try {
    // Evaluate simple percentage expressions like 100+10%
    const withPct = cleaned.replace(/(\d+(\.\d+)?)%/g, "($1/100)");
    // eslint-disable-next-line no-new-func
    const result = Function(`"use strict"; return (${withPct});`)();
    if (typeof result !== "number" || !Number.isFinite(result)) return "Error";
    return String(Math.round(result * 1e10) / 1e10);
  } catch {
    return "Error";
  }
}

function MiniCalculator({ onClose }) {
  const [expr, setExpr] = useState("");
  const [result, setResult] = useState("0");

  const append = useCallback((val) => {
    setExpr((prev) => (prev === "Error" ? String(val) : prev + val));
  }, []);

  const clear = useCallback(() => {
    setExpr("");
    setResult("0");
  }, []);

  const backspace = useCallback(() => {
    setExpr((prev) => prev.slice(0, -1));
  }, []);

  const calculate = useCallback(() => {
    if (!expr.trim()) return;
    const out = safeEval(expr);
    setResult(out || "0");
    if (out && out !== "Error") setExpr(out);
  }, [expr]);

  useEffect(() => {
    if (!expr.trim()) {
      setResult("0");
      return;
    }
    const last = expr.trim().slice(-1);
    if (/[0-9%)]/.test(last)) {
      const live = safeEval(expr);
      if (live && live !== "Error") setResult(live);
    }
  }, [expr]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (/^[0-9.]$/.test(e.key)) {
        append(e.key);
      } else if (e.key === "+") {
        append("+");
      } else if (e.key === "-") {
        append("-");
      } else if (e.key === "*") {
        append("×");
      } else if (e.key === "/") {
        e.preventDefault();
        append("÷");
      } else if (e.key === "%") {
        append("%");
      } else if (e.key === "Enter" || e.key === "=") {
        e.preventDefault();
        calculate();
      } else if (e.key === "Backspace") {
        backspace();
      } else if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [append, calculate, backspace, onClose]);

  const buttons = [
    { label: "C", action: clear, variant: "danger" },
    { label: "⌫", action: backspace, variant: "muted" },
    { label: "%", action: () => append("%"), variant: "op" },
    { label: "÷", action: () => append("÷"), variant: "op" },
    { label: "7", action: () => append("7") },
    { label: "8", action: () => append("8") },
    { label: "9", action: () => append("9") },
    { label: "×", action: () => append("×"), variant: "op" },
    { label: "4", action: () => append("4") },
    { label: "5", action: () => append("5") },
    { label: "6", action: () => append("6") },
    { label: "-", action: () => append("-"), variant: "op" },
    { label: "1", action: () => append("1") },
    { label: "2", action: () => append("2") },
    { label: "3", action: () => append("3") },
    { label: "+", action: () => append("+"), variant: "op" },
    { label: "00", action: () => append("00") },
    { label: "0", action: () => append("0") },
    { label: ".", action: () => append(".") },
    { label: "=", action: calculate, variant: "equals" },
  ];

  const getBtnStyle = (variant) => {
    const base = {
      height: "42px",
      borderRadius: "10px",
      border: "1px solid rgba(255,255,255,0.08)",
      fontSize: "0.95rem",
      fontWeight: 700,
      cursor: "pointer",
      transition: "transform 0.08s ease, background 0.15s ease",
    };
    if (variant === "op") {
      return { ...base, background: "rgba(139, 92, 246, 0.22)", color: "#c4b5fd", borderColor: "rgba(139, 92, 246, 0.35)" };
    }
    if (variant === "equals") {
      return { ...base, background: "linear-gradient(135deg, #8b5cf6, #6d28d9)", color: "#fff", border: "none" };
    }
    if (variant === "danger") {
      return { ...base, background: "rgba(239, 68, 68, 0.18)", color: "#f87171", borderColor: "rgba(239, 68, 68, 0.3)" };
    }
    if (variant === "muted") {
      return { ...base, background: "rgba(255,255,255,0.08)", color: "#e2e8f0" };
    }
    return { ...base, background: "rgba(255,255,255,0.04)", color: "#fff" };
  };

  return (
    <div style={{ padding: "0.9rem" }}>
      {/* Display */}
      <div
        style={{
          background: "#0a0d18",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "12px",
          padding: "0.75rem 0.9rem",
          marginBottom: "0.75rem",
          textAlign: "right",
          minHeight: "68px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            fontSize: "0.78rem",
            color: "var(--text-muted, #94a3b8)",
            minHeight: "18px",
            wordBreak: "break-all",
          }}
        >
          {expr || "0"}
        </div>
        <div
          style={{
            fontSize: "1.55rem",
            fontWeight: 800,
            color: "#fff",
            letterSpacing: "0.3px",
            overflowX: "auto",
          }}
        >
          {result}
        </div>
      </div>

      {/* Keypad */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.45rem" }}>
        {buttons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={btn.action}
            style={getBtnStyle(btn.variant)}
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function MiniNotes() {
  const [notes, setNotes] = useState(loadSavedNotes);
  const [activeId, setActiveId] = useState(() => {
    const initial = loadSavedNotes();
    return initial[0]?.id || null;
  });
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [savedFlag, setSavedFlag] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // Sync editor fields when switching active note
  useEffect(() => {
    if (!activeId) return;
    const found = notes.find((n) => n.id === activeId);
    if (found) {
      setTitle(found.title || "");
      setBody(found.body || "");
    }
  }, [activeId]); // eslint-disable-line react-hooks/exhaustive-deps

  const persist = (nextNotes) => {
    setNotes(nextNotes);
    saveNotesToStorage(nextNotes);
  };

  const handleNewNote = () => {
    const newNote = {
      id: `note-${Date.now()}`,
      title: "",
      body: "",
      updatedAt: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }),
    };
    const next = [newNote, ...notes];
    persist(next);
    setActiveId(newNote.id);
    setTitle("");
    setBody("");
  };

  const handleSaveNote = () => {
    if (!title.trim() && !body.trim()) return;
    const stamp = new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
    if (activeId && notes.some((n) => n.id === activeId)) {
      const next = notes.map((n) =>
        n.id === activeId
          ? { ...n, title: title.trim() || "Untitled Note", body, updatedAt: stamp }
          : n
      );
      persist(next);
    } else {
      const newNote = {
        id: `note-${Date.now()}`,
        title: title.trim() || "Untitled Note",
        body,
        updatedAt: stamp,
      };
      persist([newNote, ...notes]);
      setActiveId(newNote.id);
    }
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1500);
  };

  const handleDeleteNote = (id) => {
    const next = notes.filter((n) => n.id !== id);
    persist(next);
    if (activeId === id) {
      setActiveId(next[0]?.id || null);
      if (next.length === 0) {
        setTitle("");
        setBody("");
      }
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "390px", position: "relative" }}>
      {/* Mini Delete Confirmation Popup */}
      {confirmDeleteId && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 20,
            background: "rgba(10, 13, 24, 0.78)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "1rem",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "240px",
              background: "#15192b",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              borderRadius: "12px",
              padding: "1rem",
              textAlign: "center",
              boxShadow: "0 12px 30px rgba(0,0,0,0.5)",
            }}
          >
            <div style={{ fontSize: "1.25rem", marginBottom: "0.35rem" }}>🗑️</div>
            <div style={{ color: "#fff", fontWeight: 700, fontSize: "0.88rem", marginBottom: "0.25rem" }}>
              Are you sure?
            </div>
            <div style={{ color: "var(--text-muted, #94a3b8)", fontSize: "0.75rem", marginBottom: "0.85rem" }}>
              This note will be permanently deleted.
            </div>
            <div style={{ display: "flex", gap: "0.5rem", justifyContent: "center" }}>
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                style={{
                  flex: 1,
                  padding: "0.38rem 0.6rem",
                  borderRadius: "7px",
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(255,255,255,0.06)",
                  color: "#e2e8f0",
                  fontSize: "0.76rem",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDeleteNote(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                style={{
                  flex: 1,
                  padding: "0.38rem 0.6rem",
                  borderRadius: "7px",
                  border: "none",
                  background: "linear-gradient(135deg, #ef4444, #dc2626)",
                  color: "#fff",
                  fontSize: "0.76rem",
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Notes strip */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "0.4rem",
          padding: "0.55rem 0.75rem",
          borderBottom: "1px solid rgba(255,255,255,0.08)",
          overflowX: "auto",
          flexShrink: 0,
        }}
      >
        <button
          type="button"
          onClick={handleNewNote}
          style={{
            flexShrink: 0,
            padding: "0.28rem 0.65rem",
            borderRadius: "6px",
            border: "1px solid rgba(139, 92, 246, 0.45)",
            background: "rgba(139, 92, 246, 0.2)",
            color: "#c4b5fd",
            fontSize: "0.75rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          + New
        </button>
        {notes.map((n) => (
          <div
            key={n.id}
            onClick={() => setActiveId(n.id)}
            style={{
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "0.28rem 0.6rem",
              borderRadius: "6px",
              fontSize: "0.75rem",
              cursor: "pointer",
              background: n.id === activeId ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.04)",
              color: n.id === activeId ? "#fff" : "var(--text-muted, #94a3b8)",
              border: n.id === activeId ? "1px solid rgba(255,255,255,0.22)" : "1px solid transparent",
              maxWidth: "125px",
            }}
          >
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {n.title || "Untitled"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDeleteId(n.id);
              }}
              title="Delete note"
              style={{
                background: "none",
                border: "none",
                color: "#f87171",
                cursor: "pointer",
                padding: 0,
                fontSize: "0.7rem",
                lineHeight: 1,
              }}
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Editor */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "0.75rem", gap: "0.55rem" }}>
        <input
          type="text"
          placeholder="Note title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{
            width: "100%",
            background: "#0a0d18",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px",
            padding: "0.48rem 0.7rem",
            color: "#fff",
            fontSize: "0.86rem",
            fontWeight: 600,
            outline: "none",
          }}
        />
        <textarea
          placeholder="Write anything to remember..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          style={{
            flex: 1,
            width: "100%",
            resize: "none",
            background: "#0a0d18",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px",
            padding: "0.6rem 0.7rem",
            color: "#e2e8f0",
            fontSize: "0.84rem",
            lineHeight: 1.5,
            outline: "none",
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: "0.72rem", color: savedFlag ? "#34d399" : "var(--text-muted, #94a3b8)" }}>
            {savedFlag
              ? "✓ Saved!"
              : notes.find((n) => n.id === activeId)?.updatedAt
                ? `Updated: ${notes.find((n) => n.id === activeId).updatedAt}`
                : `${notes.length} ${notes.length === 1 ? "note" : "notes"}`}
          </span>
          <button
            type="button"
            onClick={handleSaveNote}
            style={{
              padding: "0.4rem 0.95rem",
              borderRadius: "8px",
              border: "none",
              background: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
              color: "#fff",
              fontSize: "0.8rem",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            💾 Save Note
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminQuickTools() {
  const [openTool, setOpenTool] = useState(null); // null | 'calc' | 'notes'

  const toggleTool = (tool) => {
    setOpenTool((prev) => (prev === tool ? null : tool));
  };

  return (
    <div className="admin-quick-tools">
      {/* Floating Mini Window */}
      {openTool && (
        <div
          style={{
            width: openTool === "calc" ? "290px" : "340px",
            maxWidth: "calc(100vw - 24px)",
            maxHeight: "calc(100vh - 96px)",
            overflowY: "auto",
            background: "rgba(17, 20, 34, 0.98)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(139, 92, 246, 0.35)",
            borderRadius: "16px",
            boxShadow: "0 20px 50px rgba(0, 0, 0, 0.65), 0 0 25px rgba(139, 92, 246, 0.15)",
          }}
        >
          {/* Window Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0.65rem 0.9rem",
              borderBottom: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(139, 92, 246, 0.1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, fontSize: "0.88rem", color: "#fff" }}>
              <span>{openTool === "calc" ? "🧮" : "📝"}</span>
              <span>{openTool === "calc" ? "Quick Calculator" : "Quick Notes"}</span>
            </div>
            <button
              type="button"
              onClick={() => setOpenTool(null)}
              title="Close"
              style={{
                background: "transparent",
                border: "none",
                color: "var(--text-muted, #94a3b8)",
                cursor: "pointer",
                fontSize: "1rem",
                lineHeight: 1,
                padding: "2px 4px",
              }}
            >
              ✕
            </button>
          </div>

          {openTool === "calc" ? (
            <MiniCalculator onClose={() => setOpenTool(null)} />
          ) : (
            <MiniNotes />
          )}
        </div>
      )}

      {/* Permanent Floating Dock Buttons */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          background: "rgba(17, 20, 34, 0.92)",
          backdropFilter: "blur(12px)",
          border: "1px solid rgba(255,255,255,0.12)",
          borderRadius: "999px",
          padding: "5px",
          boxShadow: "0 8px 28px rgba(0,0,0,0.5)",
        }}
      >
        <button
          type="button"
          onClick={() => toggleTool("notes")}
          title="Quick Notes"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "0.45rem 0.85rem",
            borderRadius: "999px",
            border: "none",
            cursor: "pointer",
            fontSize: "0.82rem",
            fontWeight: 700,
            background:
              openTool === "notes"
                ? "linear-gradient(135deg, #8b5cf6, #6d28d9)"
                : "rgba(255,255,255,0.06)",
            color: "#fff",
            transition: "all 0.15s ease",
          }}
        >
          <span>📝</span>
          <span>Notes</span>
        </button>

        <button
          type="button"
          onClick={() => toggleTool("calc")}
          title="Quick Calculator"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "0.45rem 0.85rem",
            borderRadius: "999px",
            border: "none",
            cursor: "pointer",
            fontSize: "0.82rem",
            fontWeight: 700,
            background:
              openTool === "calc"
                ? "linear-gradient(135deg, #8b5cf6, #6d28d9)"
                : "rgba(255,255,255,0.06)",
            color: "#fff",
            transition: "all 0.15s ease",
          }}
        >
          <span>🧮</span>
          <span>Calc</span>
        </button>
      </div>
    </div>
  );
}
