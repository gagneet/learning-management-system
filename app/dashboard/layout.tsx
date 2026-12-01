// @featuretrace:wayfinding — Signed-in section frame: one header (shortcuts, trail, back pill) and the app footer.
// Layer: router
// Data flow: route → AppShell (auth session) → Header + Wayfinding + Footer (global)
// Related: components/navigation/AppShell.tsx
import type { ReactNode } from "react";
import AppShell from "@/components/navigation/AppShell";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
