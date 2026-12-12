// @featuretrace:marketing-site — WEB-7: the card shown when a public page is shared (1200×630): wordmark, line, and a paper kite. No numbers.
// Layer: frontend
// Data flow: static → ImageResponse (built once) → og:image / twitter:image on every page without its own (global)
// Related: app/layout.tsx, components/marketing/Pip.tsx (WEB-4; same colours)
import { ImageResponse } from "next/og";

export const alt = "AetherLearn: small-group tutoring for children and centres";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "72px 88px", background: "#E1F2F1", color: "#1C2430" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 28, maxWidth: 760 }}>
          <div style={{ fontSize: 40, fontWeight: 700, color: "#0E7C86" }}>AetherLearn</div>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>Tutoring that your child looks forward to</div>
          <div style={{ fontSize: 26, color: "#4A5260" }}>Small-group English and Maths, Foundation to Year 10</div>
        </div>
        <svg width="260" height="380" viewBox="-110 -110 220 345">
          <path d="M0,80 C -14,108 18,128 2,152 S -16,190 6,214" fill="none" stroke="#1c2430" strokeWidth="3" />
          <path d="M0,-80 L0,80 L-62,-8 Z" fill="#f7a54a" />
          <path d="M0,-80 L62,-8 L0,80 Z" fill="#f08a24" />
          <path d="M0,-80 L62,-8 L0,80 L-62,-8 Z" fill="none" stroke="#1c2430" strokeWidth="5" />
          <ellipse cx="-17" cy="-8" rx="6" ry="8.5" fill="#1c2430" />
          <ellipse cx="17" cy="-8" rx="6" ry="8.5" fill="#1c2430" />
          <path d="M-12,16 Q0,27 12,16" fill="none" stroke="#1c2430" strokeWidth="4" />
        </svg>
      </div>
    ),
    size,
  );
}
