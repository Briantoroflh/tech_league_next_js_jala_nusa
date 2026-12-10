import { SVGProps } from "react";

const base = { width: 32, height: 32, viewBox: "0 0 32 32", fill: "none", "aria-hidden": true } as const;
type P = SVGProps<SVGSVGElement>;

export const IconDashboard = (p: P) => (
  <svg {...base} {...p}>
    <path d="M16 3.5 3 15h3.6v11.5h6.2v-7.2h6.4v7.2h6.2V15H29L16 3.5Z" fill="currentColor" />
    <path d="M13.6 26.5v-7.2h4.8v7.2" fill="#1a63d8" fillOpacity=".0" />
    <path d="M10.2 14.6 16 9.4l5.8 5.2v9.6h-3.5v-5.6h-4.6v5.6h-3.5v-9.6Z" fill="#1a63d8" />
  </svg>
);

export const IconCompass = (p: P) => (
  <svg {...base} {...p}>
    <circle cx="16" cy="16" r="13" stroke="currentColor" strokeWidth="2.4" />
    <path d="m21.6 10.4-3.2 8-8 3.2 3.2-8 8-3.2Z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
    <circle cx="16" cy="16" r="1.5" fill="currentColor" />
  </svg>
);

export const IconShip = (p: P) => (
  <svg {...base} {...p}>
    <rect x="13.5" y="3" width="5" height="4" rx=".8" fill="currentColor" />
    <rect x="9" y="8" width="14" height="6.5" rx="1.2" fill="currentColor" />
    <rect x="12" y="10" width="2.6" height="2.4" fill="#0b2a5e" />
    <rect x="17.4" y="10" width="2.6" height="2.4" fill="#0b2a5e" />
    <path d="M3 16h26l-3.4 8.4c-.4 1-1.3 1.6-2.4 1.6H8.8c-1.1 0-2-.6-2.4-1.6L3 16Z" fill="currentColor" />
    <path d="M3 28.5c2.6 0 2.6-1.4 5.2-1.4s2.6 1.4 5.2 1.4 2.6-1.4 5.2-1.4 2.6 1.4 5.2 1.4 2.6-1.4 5.2-1.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IconChecklist = (p: P) => (
  <svg {...base} {...p}>
    <rect x="4" y="5" width="24" height="24" rx="4.5" fill="currentColor" />
    <rect x="11" y="2.5" width="10" height="6" rx="2" fill="currentColor" stroke="#0b2a5e" strokeWidth="1.8" />
    <path d="m10.5 18.2 4.2 4.2 7-8.2" stroke="#0b2a5e" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconHistory = (p: P) => (
  <svg {...base} {...p}>
    <path d="M16 3.5A12.5 12.5 0 1 1 5.2 22.2" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
    <path d="M3 4.5v8.6h8.6" fill="currentColor" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
    <path d="M16 9v7.4l5 3" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const IconWheel = (p: P) => (
  <svg {...base} {...p}>
    <g stroke="currentColor" strokeLinecap="round">
      <circle cx="16" cy="16" r="8.2" strokeWidth="3" />
      <circle cx="16" cy="16" r="3" strokeWidth="2.4" />
      <path d="M16 2v6M16 24v6M2 16h6M24 16h6M6.1 6.1l4.3 4.3M21.6 21.6l4.3 4.3M25.9 6.1l-4.3 4.3M10.4 21.6l-4.3 4.3" strokeWidth="3" />
    </g>
  </svg>
);
