import React, { useState, useRef, useEffect } from "react";

function escapeCsvValue(val) {
  const str = (val == null ? "" : String(val)).replace(/\r?\n/g, " ").trim();
  if (/[",]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(val) {
  return String(val == null ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function downloadCsv(filename, columns, rows) {
  const headers = columns.map((c) => escapeCsvValue(c.label)).join(",");
  const body = rows
    .map((row) =>
      columns.map((c) => escapeCsvValue(typeof c.value === "function" ? c.value(row) : row?.[c.key])).join(",")
    )
    .join("\r\n");

  const csv = `${headers}\r\n${body}`;
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function downloadPdf(title, filename, columns, rows) {
  const win = window.open("", "_blank", "width=1024,height=720");
  if (!win) {
    alert("Please allow pop-ups to download the PDF.");
    return;
  }

  const headHtml = columns.map((c) => `<th>${escapeHtml(c.label)}</th>`).join("");
  const rowsHtml = rows
    .map((row) => {
      const cells = columns
        .map((c) => {
          const raw = typeof c.value === "function" ? c.value(row) : row?.[c.key];
          const normalized = (raw == null ? "" : String(raw)).replace(/\r?\n/g, " ").trim();
          return `<td>${escapeHtml(normalized)}</td>`;
        })
        .join("");
      return `<tr>${cells}</tr>`;
    })
    .join("");

  const safeTitle = escapeHtml(title || filename);
  const generatedAt = new Date().toLocaleString();

  win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      color: #111827;
      margin: 24px;
      font-size: 12px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      border-bottom: 2px solid #4f46e5;
      padding-bottom: 10px;
      margin-bottom: 16px;
    }
    h1 { margin: 0; font-size: 18px; color: #111827; }
    .meta { color: #6b7280; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; }
    th, td {
      border: 1px solid #d1d5db;
      padding: 6px 8px;
      text-align: left;
      vertical-align: top;
      word-break: break-word;
    }
    th {
      background: #f3f4f6;
      font-weight: 700;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    tr:nth-child(even) td { background: #f9fafb; }
    @media print {
      body { margin: 12px; }
      @page { margin: 12mm; size: landscape; }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${safeTitle}</h1>
    <div class="meta">${rows.length} record${rows.length === 1 ? "" : "s"} &bull; ${escapeHtml(generatedAt)}</div>
  </div>
  <table>
    <thead><tr>${headHtml}</tr></thead>
    <tbody>${rowsHtml || `<tr><td colspan="${columns.length}" style="text-align:center;color:#6b7280;">No data to export</td></tr>`}</tbody>
  </table>
  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
        window.onafterprint = function() { window.close(); };
      }, 200);
    };
  </script>
</body>
</html>`);
  win.document.close();
}

export default function ExportMenu({
  label = "↗ Export",
  title = "Export Data",
  filename = "export",
  columns = [],
  rows = [],
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const safeRows = Array.isArray(rows) ? rows : [];
  const dateStamp = new Date().toISOString().slice(0, 10);
  const baseName = `${filename}-${dateStamp}`;

  return (
    <div ref={ref} style={{ position: "relative", display: "inline-block" }}>
      <button
        type="button"
        className="btn btn-outline"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        {label}
      </button>
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 6px)",
            minWidth: "160px",
            background: "#131726",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            boxShadow: "0 10px 28px rgba(0, 0, 0, 0.45)",
            padding: "0.3rem",
            zIndex: 120,
            display: "flex",
            flexDirection: "column",
            gap: "0.15rem",
          }}
        >
          <button
            type="button"
            onClick={() => {
              downloadCsv(baseName, columns, safeRows);
              setOpen(false);
            }}
            style={{
              width: "100%",
              textAlign: "left",
              background: "transparent",
              border: "none",
              color: "var(--text-primary)",
              padding: "0.45rem 0.65rem",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "0.8rem",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
            }}
          >
            <span>📄</span> Download CSV
          </button>
          <button
            type="button"
            onClick={() => {
              downloadPdf(title, baseName, columns, safeRows);
              setOpen(false);
            }}
            style={{
              width: "100%",
              textAlign: "left",
              background: "transparent",
              border: "none",
              color: "var(--text-primary)",
              padding: "0.45rem 0.65rem",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "0.8rem",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: "0.45rem",
            }}
          >
            <span>📑</span> Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
