"use client";
// @featuretrace:wayfinding — A page names its record in the header trail ("Ava Smith" instead of "Student").
// Layer: frontend
// Data flow: page (server data) → <PageCrumb label href?> → NavigationProvider.setName → Wayfinding (global)
// Related: components/navigation/NavigationProvider.tsx
//          lib/navigation.ts
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useNavigationNames } from "./NavigationProvider";

/**
 * Renders nothing. `href` defaults to the current page; pass it to name an ancestor
 * (e.g. the student on /dashboard/tutor/students/[id]/assessment).
 */
export default function PageCrumb({ label, href }: { label: string | null | undefined; href?: string }) {
  const pathname = usePathname();
  const { setName } = useNavigationNames();
  const target = href ?? pathname;
  useEffect(() => {
    if (!label) return;
    setName(target, label);
    return () => setName(target, null);
  }, [label, target, setName]);
  return null;
}
