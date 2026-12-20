import React from "react";

const baseProps = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": "true",
  style: { display: "block", flexShrink: 0 },
};

export function EyeIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function EditIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" />
    </svg>
  );
}

export function TrashIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <path d="M3 6h18" />
      <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export function MessageIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z" />
    </svg>
  );
}

export function PauseIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

export function PlayIcon({ size = 15 }) {
  return (
    <svg {...baseProps} width={size} height={size}>
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}
