// @featuretrace:wayfinding — One colour per role (bar, pill, ink), set once on the shell as CSS variables.
// Layer: frontend
// Data flow: session role → roleTint → --role / --role-pill / --role-ink on the shell → back pill, active nav, focus ring (global)
// Related: lib/design/tokens.ts
//          components/shell/AppShellFrame.tsx
//          components/shell/Breadcrumbs.tsx
import type { CSSProperties } from "react";
import { ROLE_TINTS, type RoleTintTokens } from "@/lib/design/tokens";

const NEUTRAL: RoleTintTokens = { bar: "#6B7280", pill: "#F3F1EC", ink: "#1C2430" };

export const roleTint = (role: string | undefined): RoleTintTokens => (role && ROLE_TINTS[role]) || NEUTRAL;

/** Inline style that exposes the role's tint to every descendant (`bg-[var(--role-pill)]` etc.). */
export const roleTintVars = (role: string | undefined): CSSProperties => {
  const t = roleTint(role);
  return { "--role": t.bar, "--role-pill": t.pill, "--role-ink": t.ink } as CSSProperties;
};
