// src/pages/TermsPage.jsx
import React, { useState, useEffect } from "react";
import DOMPurify from "dompurify";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, FileText, Info, HelpCircle, ArrowLeft, CheckCircle2, Mail, ExternalLink } from "lucide-react";

// Render mixed Markdown + basic HTML CMS content cleanly on the Website
function renderCmsContent(raw) {
  if (!raw || !raw.trim()) {
    return (
      <p style={{ color: "var(--text-muted)", fontStyle: "italic", margin: 0 }}>
        No content published yet.
      </p>
    );
  }

  const formatInline = (text) => {
    if (!text) return null;
    const parts = text.split(
      /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|<u>.*?<\/u>|\[[^\]]+\]\([^)]+\))/gi
    );
    return parts.map((part, i) => {
      if (!part) return null;
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={i}
            style={{
              background: "rgba(139, 92, 246, 0.16)",
              color: "#c4b5fd",
              padding: "2px 6px",
              borderRadius: "5px",
              fontSize: "0.88em",
            }}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} style={{ color: "#fff", fontWeight: 700 }}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("*") && part.endsWith("*")) {
        return (
          <em key={i} style={{ color: "#e2e8f0" }}>
            {part.slice(1, -1)}
          </em>
        );
      }
      if (/^<u>.*<\/u>$/i.test(part)) {
        return (
          <u key={i} style={{ textDecoration: "underline" }}>
            {formatInline(part.slice(3, -4))}
          </u>
        );
      }
      const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#38bdf8", textDecoration: "underline" }}
          >
            {linkMatch[1]}
          </a>
        );
      }
      return part;
    });
  };

  // Support pure HTML content (excluding our simple alignment wrapper divs)
  const isPureHtml =
    /<\/?(h[1-6]|p|ul|ol|li|strong|b|em|i|blockquote|pre|code|a|br|hr|table|tr|td|th)[\s>]/i.test(raw) &&
    !/^(#|\*|-|\d+\.|>)\s/m.test(raw) &&
    !/\*\*[^*]+\*\*/.test(raw);
  if (isPureHtml) {
    return (
      <div
        className="cms-website-content"
        style={{ color: "var(--text-secondary)", fontSize: "0.94rem", lineHeight: 1.75 }}
        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(raw) }}
      />
    );
  }

  const lines = raw.split("\n");
  const elements = [];
  let currentList = [];
  let listType = null;
  let align = null;
  let inCodeBlock = false;
  let codeBlockLines = [];

  const alignStyle = (extra = {}) => (align ? { textAlign: align, ...extra } : extra);

  const flushList = () => {
    if (currentList.length > 0) {
      if (listType === "ol") {
        elements.push(
          <ol
            key={`ol-${elements.length}`}
            style={alignStyle({
              margin: "0.5rem 0 1rem 1.35rem",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.45rem",
              color: "var(--text-secondary)",
            })}
          >
            {currentList}
          </ol>
        );
      } else {
        elements.push(
          <ul
            key={`ul-${elements.length}`}
            style={alignStyle({
              margin: "0.5rem 0 1rem 1.35rem",
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: "0.45rem",
              color: "var(--text-secondary)",
            })}
          >
            {currentList}
          </ul>
        );
      }
      currentList = [];
      listType = null;
    }
  };

  const flushCodeBlock = () => {
    if (codeBlockLines.length > 0) {
      elements.push(
        <pre
          key={`pre-${elements.length}`}
          style={{
            background: "rgba(10, 13, 24, 0.85)",
            border: "1px solid var(--border)",
            borderRadius: "10px",
            padding: "0.85rem 1rem",
            overflowX: "auto",
            color: "#e2e8f0",
            fontSize: "0.86rem",
            margin: "0.75rem 0",
          }}
        >
          <code>{codeBlockLines.join("\n")}</code>
        </pre>
      );
      codeBlockLines = [];
    }
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();

    // Handle alignment wrapper divs: <div style="text-align:center"> ... </div>
    const alignOpen = trimmed.match(/^<div\s+style=["']text-align\s*:\s*(left|center|right)["']\s*>$/i);
    if (alignOpen) {
      flushList();
      align = alignOpen[1].toLowerCase();
      return;
    }
    if (/^<\/div>$/i.test(trimmed) && align) {
      flushList();
      align = null;
      return;
    }
    const singleLineAlign = trimmed.match(/^<div\s+style=["']text-align\s*:\s*(left|center|right)["']\s*>(.*)<\/div>$/i);
    if (singleLineAlign) {
      flushList();
      elements.push(
        <p
          key={`p-align-${index}`}
          style={{
            textAlign: singleLineAlign[1].toLowerCase(),
            margin: "0.4rem 0 0.9rem",
            color: "var(--text-secondary)",
            lineHeight: 1.75,
          }}
        >
          {formatInline(singleLineAlign[2])}
        </p>
      );
      return;
    }

    if (trimmed.startsWith("```")) {
      flushList();
      if (inCodeBlock) {
        flushCodeBlock();
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      return;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      return;
    }

    if (!trimmed) {
      flushList();
      return;
    }

    if (trimmed === "---" || trimmed === "***" || trimmed === "___") {
      flushList();
      elements.push(
        <hr
          key={`hr-${index}`}
          style={{
            border: "none",
            borderTop: "1px solid rgba(255, 255, 255, 0.1)",
            margin: "1.25rem 0",
          }}
        />
      );
      return;
    }

    if (trimmed.startsWith("# ")) {
      flushList();
      elements.push(
        <h1
          key={`h1-${index}`}
          style={alignStyle({
            fontSize: "1.55rem",
            color: "#fff",
            fontWeight: 800,
            margin: "1rem 0 0.65rem",
            lineHeight: 1.3,
          })}
        >
          {formatInline(trimmed.substring(2))}
        </h1>
      );
      return;
    }
    if (trimmed.startsWith("## ")) {
      flushList();
      elements.push(
        <h2
          key={`h2-${index}`}
          style={alignStyle({
            fontSize: "1.3rem",
            color: "#fff",
            fontWeight: 700,
            margin: "1rem 0 0.55rem",
            lineHeight: 1.35,
          })}
        >
          {formatInline(trimmed.substring(3))}
        </h2>
      );
      return;
    }
    if (trimmed.startsWith("### ")) {
      flushList();
      elements.push(
        <h3
          key={`h3-${index}`}
          style={alignStyle({
            fontSize: "1.08rem",
            color: "#c4b5fd",
            fontWeight: 700,
            margin: "1rem 0 0.45rem",
            lineHeight: 1.4,
          })}
        >
          {formatInline(trimmed.substring(4))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith("> ")) {
      flushList();
      elements.push(
        <blockquote
          key={`bq-${index}`}
          style={alignStyle({
            borderLeft: "3px solid #8b5cf6",
            background: "rgba(139, 92, 246, 0.08)",
            padding: "0.75rem 1rem",
            margin: "0.75rem 0",
            borderRadius: "0 10px 10px 0",
            color: "#e2e8f0",
            fontStyle: "italic",
          })}
        >
          {formatInline(trimmed.substring(2))}
        </blockquote>
      );
      return;
    }

    if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
      if (listType !== "ul") flushList();
      listType = "ul";
      currentList.push(
        <li key={`li-${index}`} style={{ lineHeight: 1.65 }}>
          {formatInline(trimmed.substring(2))}
        </li>
      );
      return;
    }

    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      if (listType !== "ol") flushList();
      listType = "ol";
      currentList.push(
        <li key={`li-${index}`} style={{ lineHeight: 1.65 }}>
          {formatInline(numMatch[2])}
        </li>
      );
      return;
    }

    flushList();
    elements.push(
      <p
        key={`p-${index}`}
        style={alignStyle({
          margin: "0.35rem 0 0.85rem",
          color: "var(--text-secondary)",
          lineHeight: 1.75,
        })}
      >
        {formatInline(line)}
      </p>
    );
  });

  flushList();
  if (inCodeBlock) flushCodeBlock();

  return <div className="cms-website-content" style={{ fontSize: "0.94rem" }}>{elements}</div>;
}

export default function TermsPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Check URL tab parameter or route pathname
  const getTabFromLocation = () => {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get("tab");
    if (tabParam) return tabParam;

    const path = location.pathname.toLowerCase();
    if (path.includes("about")) return "about";
    if (path.includes("privacy")) return "privacy";
    if (path.includes("terms")) return "all"; // /terms alone opens Complete Overview

    return "all";
  };

  const [activeTab, setActiveTab] = useState(getTabFromLocation);
  const [cmsPages, setCmsPages] = useState([]);
  const [cmsLoading, setCmsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadCms = (showLoader = false) => {
      if (showLoader) setCmsLoading(true);
      fetch("http://localhost:5000/api/cms", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : []))
        .then((data) => {
          if (active && Array.isArray(data)) setCmsPages(data);
        })
        .catch(() => {})
        .finally(() => {
          if (active && showLoader) setCmsLoading(false);
        });
    };

    loadCms(true);
    const onFocus = () => loadCms(false);
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const aboutPage = cmsPages.find((p) => (p.slug === "about-us" || p.id === "PAGE-3") && p.status === "published");
  const privacyPage = cmsPages.find((p) => (p.slug === "privacy-policy" || p.id === "PAGE-2") && p.status === "published");
  const termsPage = cmsPages.find((p) => (p.slug === "terms-and-conditions" || p.id === "PAGE-1") && p.status === "published");
  const availableTabs = [
    ...(aboutPage || privacyPage || termsPage ? [{ id: "all", label: "Complete Overview" }] : []),
    ...(aboutPage ? [{ id: "about", label: aboutPage.title || "About Us" }] : []),
    ...(privacyPage ? [{ id: "privacy", label: privacyPage.title || "Privacy Policy" }] : []),
    ...(termsPage ? [{ id: "terms", label: termsPage.title || "Terms of Service" }] : []),
  ];

  // Sync tab whenever URL pathname or search changes
  useEffect(() => {
    const tab = getTabFromLocation();
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [location.pathname, location.search]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "all") {
      navigate("/terms", { replace: true });
    } else {
      navigate(`/terms?tab=${tabId}`, { replace: true });
    }
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: "1000px", margin: "2rem auto 5rem", padding: "0 1.5rem" }}>
      {/* Breadcrumb & Navigation */}
      <div style={{ marginBottom: "1.5rem" }}>
        <Link
          to="/"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            color: "var(--accent-purple-light)",
            fontSize: "0.88rem",
            textDecoration: "none",
            fontWeight: 600
          }}
        >
          <ArrowLeft size={16} /> Back to Home
        </Link>
      </div>

      {/* Page Header */}
      <div
        className="glass-panel"
        style={{
          borderRadius: "22px",
          padding: "2.5rem 2rem",
          marginBottom: "2rem",
          background: "linear-gradient(135deg, rgba(139, 92, 246, 0.16) 0%, rgba(37, 99, 235, 0.12) 100%)",
          border: "1px solid rgba(139, 92, 246, 0.35)",
          textAlign: "center"
        }}
      >
        <div
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "rgba(139, 92, 246, 0.2)",
            border: "1px solid rgba(139, 92, 246, 0.4)",
            display: "grid",
            placeItems: "center",
            color: "#a78bfa",
            margin: "0 auto 1.25rem"
          }}
        >
          <FileText size={30} />
        </div>
        <h1 style={{ fontSize: "2.2rem", color: "#fff", fontWeight: 800, marginBottom: "0.6rem" }}>
          Terms, Privacy &amp; Company Overview
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", maxWidth: "620px", margin: "0 auto" }}>
          All-in-one comprehensive disclosure: Our company story, customer privacy protections, and purchase terms in one unified agreement.
        </p>

        {/* Filter Tabs (only shows pages toggled ON in Admin) */}
        {availableTabs.length > 0 && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: "10px",
            marginTop: "1.75rem",
            flexWrap: "wrap"
          }}
        >
          {availableTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              style={{
                padding: "0.55rem 1.25rem",
                borderRadius: "20px",
                fontSize: "0.85rem",
                fontWeight: 600,
                border: activeTab === tab.id ? "1.5px solid #a78bfa" : "1px solid var(--border)",
                background: activeTab === tab.id ? "rgba(139, 92, 246, 0.3)" : "rgba(255, 255, 255, 0.04)",
                color: activeTab === tab.id ? "#fff" : "var(--text-secondary)",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
        {cmsLoading ? (
          <div
            className="glass-panel"
            style={{
              borderRadius: "20px",
              padding: "3rem 2rem",
              textAlign: "center",
              color: "var(--text-muted)",
              background: "rgba(15, 20, 36, 0.75)",
              border: "1px solid var(--border)"
            }}
          >
            Loading page content...
          </div>
        ) : (
          <>
            {/* Dynamic CMS Sections from Admin */}
            {(activeTab === "all" || activeTab === "about") && aboutPage && (
              <div
                className="glass-panel"
                style={{
                  borderRadius: "20px",
                  padding: "2rem 2.25rem",
                  background: "rgba(15, 20, 36, 0.75)",
                  border: "1px solid var(--border)"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "1.6rem" }}>{aboutPage.icon || "🚀"}</span>
                    <div>
                      <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                        {aboutPage.title}
                      </h2>
                      {aboutPage.summary && (
                        <span style={{ fontSize: "0.8rem", color: "#38bdf8" }}>{aboutPage.summary}</span>
                      )}
                    </div>
                  </div>
                  {aboutPage.updatedAt && (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      Updated: {aboutPage.updatedAt}
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.94rem", lineHeight: 1.75 }}>
                  {renderCmsContent(aboutPage.content)}
                </div>
              </div>
            )}

            {(activeTab === "all" || activeTab === "privacy") && privacyPage && (
              <div
                className="glass-panel"
                style={{
                  borderRadius: "20px",
                  padding: "2rem 2.25rem",
                  background: "rgba(15, 20, 36, 0.75)",
                  border: "1px solid var(--border)"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "1.6rem" }}>{privacyPage.icon || "🛡️"}</span>
                    <div>
                      <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                        {privacyPage.title}
                      </h2>
                      {privacyPage.summary && (
                        <span style={{ fontSize: "0.8rem", color: "#34d399" }}>{privacyPage.summary}</span>
                      )}
                    </div>
                  </div>
                  {privacyPage.updatedAt && (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      Updated: {privacyPage.updatedAt}
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.94rem", lineHeight: 1.75 }}>
                  {renderCmsContent(privacyPage.content)}
                </div>
              </div>
            )}

            {(activeTab === "all" || activeTab === "terms") && termsPage && (
              <div
                className="glass-panel"
                style={{
                  borderRadius: "20px",
                  padding: "2rem 2.25rem",
                  background: "rgba(15, 20, 36, 0.75)",
                  border: "1px solid var(--border)"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "1.25rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ fontSize: "1.6rem" }}>{termsPage.icon || "⚖️"}</span>
                    <div>
                      <h2 style={{ fontSize: "1.35rem", color: "#fff", fontWeight: 700, margin: 0 }}>
                        {termsPage.title}
                      </h2>
                      {termsPage.summary && (
                        <span style={{ fontSize: "0.8rem", color: "#a78bfa" }}>{termsPage.summary}</span>
                      )}
                    </div>
                  </div>
                  {termsPage.updatedAt && (
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      Updated: {termsPage.updatedAt}
                    </span>
                  )}
                </div>
                <div style={{ color: "var(--text-secondary)", fontSize: "0.94rem", lineHeight: 1.75 }}>
                  {renderCmsContent(termsPage.content)}
                </div>
              </div>
            )}
            {((activeTab === "all" && !aboutPage && !privacyPage && !termsPage) ||
              (activeTab === "about" && !aboutPage) ||
              (activeTab === "privacy" && !privacyPage) ||
              (activeTab === "terms" && !termsPage)) && (
              <div
                className="glass-panel"
                style={{
                  borderRadius: "20px",
                  padding: "3rem 2rem",
                  textAlign: "center",
                  color: "var(--text-muted)",
                  background: "rgba(15, 20, 36, 0.75)",
                  border: "1px solid var(--border)"
                }}
              >
                <p style={{ fontSize: "1rem", color: "#fff", fontWeight: 600, marginBottom: "0.4rem" }}>
                  This section is currently hidden.
                </p>
                <p style={{ fontSize: "0.88rem", margin: 0 }}>
                  Please check back later or select another available tab above.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
