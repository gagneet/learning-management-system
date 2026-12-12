// @featuretrace:marketing-site — Pip, the paper-kite mascot from the children's explainer (media/explainers/children/compositions/pip.html), as a still SVG.
// Layer: frontend
// Data flow: static SVG (decorative) ← components/marketing/HomeContent.tsx (global)
// Related: app/globals.css (.pip-flutter: one flutter under 5 s, off under prefers-reduced-motion), tasks/archive/guides/GD-5-storylines.md
// Tests: tests/api/marketing-pages.test.ts

/** Decorative: the words around Pip carry the meaning, so it is hidden from screen readers. */
export function Pip({ className = "", flutter = false, string = false }: { className?: string; flutter?: boolean; string?: boolean }) {
  return (
    <svg viewBox={string ? "-110 -110 220 400" : "-110 -110 220 345"} className={`${flutter ? "pip-flutter" : ""} ${className}`} aria-hidden="true" focusable="false">
      {string && <path d="M-86,20 C -100,120 -60,200 -104,288" fill="none" stroke="#1c2430" strokeWidth="2" strokeDasharray="3 7" strokeLinecap="round" />}
      <g className="pip-tail">
        <path d="M0,80 C -14,108 18,128 2,152 S -16,190 6,214" fill="none" stroke="#1c2430" strokeWidth="3" strokeLinecap="round" />
        <path d="M-15,106 L-3,112 L-15,118 Z M9,106 L-3,112 L9,118 Z" fill="#0e7c86" stroke="#1c2430" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-4,146 L8,152 L-4,158 Z M20,146 L8,152 L20,158 Z" fill="#f5c84b" stroke="#1c2430" strokeWidth="2" strokeLinejoin="round" />
        <path d="M-18,184 L-6,190 L-18,196 Z M6,184 L-6,190 L6,196 Z" fill="#0e7c86" stroke="#1c2430" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <path d="M-50,-4 Q-70,4 -84,18" fill="none" stroke="#1c2430" strokeWidth="5" strokeLinecap="round" />
      <circle cx="-86" cy="20" r="7" fill="#fff6e5" stroke="#1c2430" strokeWidth="4" />
      <path d="M50,-4 Q70,-24 84,-40" fill="none" stroke="#1c2430" strokeWidth="5" strokeLinecap="round" />
      <circle cx="86" cy="-42" r="7" fill="#fff6e5" stroke="#1c2430" strokeWidth="4" />
      <path d="M0,-80 L0,80 L-62,-8 Z" fill="#f7a54a" />
      <path d="M0,-80 L62,-8 L0,80 Z" fill="#f08a24" />
      <path d="M-62,-8 L62,-8" fill="none" stroke="#fde3c2" strokeWidth="3" strokeDasharray="6 7" />
      <path d="M0,-80 L0,80" fill="none" stroke="#b45309" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M0,-80 L62,-8 L0,80 L-62,-8 Z" fill="none" stroke="#1c2430" strokeWidth="5" strokeLinejoin="round" />
      <circle cx="-30" cy="12" r="7" fill="#f6b7a0" />
      <circle cx="30" cy="12" r="7" fill="#f6b7a0" />
      <ellipse cx="-17" cy="-8" rx="6" ry="8.5" fill="#1c2430" />
      <ellipse cx="17" cy="-8" rx="6" ry="8.5" fill="#1c2430" />
      <circle cx="-15" cy="-11" r="2" fill="#fff" />
      <circle cx="19" cy="-11" r="2" fill="#fff" />
      <path d="M-12,16 Q0,27 12,16" fill="none" stroke="#1c2430" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
