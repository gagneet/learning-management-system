"use client";
// @featuretrace:app-shell — Ages 5–8 sub-pages: one big Back button above the page (no trail); nothing on Home.
// Layer: frontend
// Related: components/shell/Breadcrumbs.tsx
//          components/navigation/AppShell.tsx
import { BackPill, useTrail } from "./Breadcrumbs";

export default function YoungBackRow({ role }: { role: string }) {
  const { back } = useTrail(role);
  if (!back) return null;
  return (
    <div className="px-6 pt-6 print:hidden md:px-12 md:pt-9">
      <BackPill href={back.href} label={back.label} size="young" />
    </div>
  );
}
