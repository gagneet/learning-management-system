// @featuretrace:design-tokens — AetherLearn redesign tokens: one source for Tailwind utilities and for SVG chart fills.
// Layer: config
// Data flow: tokens → tailwind.config.ts (utilities) · components/charts/* and inline SVG (hex values)
// Related: tailwind.config.ts
//          app/globals.css
//          app/fonts.ts
// Source: design_handoff_aetherlearn/README.md §Design tokens

/** Neutral surfaces and ink (staff and parent pages). */
export const tokens = {
  paper: "#FBFAF7",
  surface: "#FFFFFF",
  subtle: "#F3F1EC",
  line: "#E8E4DC",
  lineSoft: "#F0ECE4",
  lineHover: "#D9D4CA",
  ink: "#1C2430",
  ink2: "#4A5260",
  /** The lightest grey allowed for text (≥ 4.5:1 on paper). */
  ink3: "#6B7280",
  /** Non-text marks only: separators, axis lines, reference lines. */
  mute: "#9AA0A8",
  owl: "#F08A24",
  amberText: "#B45309",
  /** Orange and green for text on white, paper and the Gray theme card (#ECEEF1), and under white text (≥ 4.6:1).
   *  #C0601A (4.26:1 on white) and #2E7D4F (4.34:1 on the Gray card) fall short (AUD-wcag-4). */
  orangeText: "#A8521A",
  greenText: "#276B43",
  danger: "#B3261E",
} as const;

export interface RoleTintTokens {
  /** Role bar / dot. */
  bar: string;
  /** Pill and active-nav background. */
  pill: string;
  /** Text on the pill. */
  ink: string;
}

export const ROLE_TINTS: Record<string, RoleTintTokens> = {
  STUDENT: { bar: "#0E7C86", pill: "#E1F2F1", ink: "#0E6E78" },
  TEACHER: { bar: "#2F62B8", pill: "#EAF0FA", ink: "#1E4A94" },
  ASSESSOR: { bar: "#A23B7A", pill: "#F8EAF2", ink: "#8E3168" },
  PARENT: { bar: "#5B4FC4", pill: "#EEECFA", ink: "#3A3190" },
  CENTER_SUPERVISOR: { bar: "#C0601A", pill: "#FBEFE5", ink: "#7E3D12" },
  FINANCE_ADMIN: { bar: "#2E7D4F", pill: "#E9F5EE", ink: "#1F5C39" },
  CENTER_ADMIN: { bar: "#B8433A", pill: "#FBEAE8", ink: "#8A2F28" },
  SUPER_ADMIN: { bar: "#6E4FB0", pill: "#F1ECFA", ink: "#4E3590" },
};

export type NeedStateId = "help" | "idle" | "stuck" | "waiting" | "on_track" | "away" | "done";

export interface NeedStateTokens {
  label: string;
  /** Chip fill / text colour on white. */
  solid: string;
  /** Tinted row or chip background. */
  tint: string;
  /** Student tile border. */
  border: string;
}

/** Labels mirror lib/tutoring/console.ts NEED_LABEL. Need is always colour plus a word. */
export const NEED_STATES: Record<NeedStateId, NeedStateTokens> = {
  help: { label: "Needs help", solid: "#C2362B", tint: "#FDECEA", border: "#C2362B" },
  idle: { label: "Idle", solid: "#C0601A", tint: "#FDF1E6", border: "#E3A26B" },
  stuck: { label: "Stuck", solid: "#A87A0B", tint: "#FCF5DD", border: "#E2C35E" },
  waiting: { label: "Waiting for you", solid: "#1E4A94", tint: "#EAF0FA", border: "#A9C0E6" },
  on_track: { label: "On track", solid: "#2E7D4F", tint: "#E9F5EE", border: "#CFE6D8" },
  away: { label: "Not here yet", solid: "#6E5A8A", tint: "#F3F0F7", border: "#CFC6DC" },
  done: { label: "Done", solid: "#8A9099", tint: "#F5F4F1", border: "#E3E1DC" },
};

/**
 * NOT-3: notice colours for Banner, FormMessage and the notification bell (tasks/notifications/README.md, severity → token).
 * Tints are the need-state tints; ink reads at ≥ 4.5:1 on the tint and on white.
 */
export const NOTICE_TONES = {
  danger: { tint: NEED_STATES.help.tint, line: "#F4C7C2", ink: "#9B2A20" },
  warning: { tint: NEED_STATES.stuck.tint, line: "#EBD9A4", ink: "#6B4E05" },
  info: { tint: NEED_STATES.waiting.tint, line: "#C9D8F0", ink: "#1E4A94" },
  success: { tint: NEED_STATES.on_track.tint, line: "#CFE6D8", ink: "#1F5C39" },
} as const;

/** Chart series. */
export const SERIES = {
  behind2: "#C2362B",
  behind1: "#E3A26B",
  within: "#8CC3A2",
  ahead: "#2E7D4F",
  overCapacity: "#E3A26B",
  outstanding: "#E3A26B",
  outstandingHatch: "#F6DEC7",
  reference: "#9AA0A8",
} as const;

export const SUBJECT_CHIPS: Record<string, { bg: string; ink: string }> = {
  Maths: { bg: "#E9F5EE", ink: "#2E7D4F" },
  English: { bg: "#EAF0FA", ink: "#2F62B8" },
  Reading: { bg: "#FCF5DD", ink: "#8A6408" },
  Writing: { bg: "#F8EAF2", ink: "#A23B7A" },
};

export const TIER_SURFACES = {
  tier1: { page: "#FFF6E5", line: "#F3E4C6" },
  tier2: { page: "#F6F8F7", line: "#E2E8E6" },
  tier3: { page: "#F7F7F5", line: "#E8E4DC", sidebar: "#1A1F27", sidebarActive: "#2A313C", sidebarText: "#C9CED6" },
} as const;

/** WCAG 2.x contrast ratio of two #RRGGBB colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string): number => {
    const [r, g, bl] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

/** Ink or white, whichever reads better on every given background (e.g. both stripes of a hatch). */
export function readableOn(...backgrounds: string[]): string {
  const worst = (c: string) => Math.min(...backgrounds.map((bg) => contrastRatio(c, bg)));
  return worst(tokens.ink) >= worst("#FFFFFF") ? tokens.ink : "#FFFFFF";
}
