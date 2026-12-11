"use client";
// @featuretrace:todays-sessions — Re-renders a server page on an interval (router.refresh keeps scroll and open <details>).
// @featuretrace:visible-polls — AUD-performance-3: no refresh while the tab is hidden; one on return.
// Layer: frontend
// Data flow: everyVisible → router.refresh() of the page's own server render (scope = the page's)
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { everyVisible } from "@/lib/visible-interval";

export function AutoRefresh({ everyMs }: { everyMs: number }) {
  const router = useRouter();
  useEffect(() => everyVisible(() => router.refresh(), everyMs), [router, everyMs]);
  return null;
}
