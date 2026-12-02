"use client";
// @featuretrace:list-toolkit — Client-side (bounded) lists keep a filter in the URL, so Back and reload restore it (UX-7c).
// Layer: frontend
// Related: app/dashboard/student/awards/AwardsRedemptionClient.tsx, app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx
import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** One whitelisted search param as state. The fallback value is left out of the URL. */
export function useUrlParam<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (v: T) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get(key);
  const value = raw !== null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
  // Stable, so callers can safely list it as an effect dependency.
  const set = useCallback(
    (v: T) => {
      const next = new URLSearchParams(sp.toString());
      if (v === fallback) next.delete(key);
      else next.set(key, v);
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [sp, fallback, key, pathname, router],
  );
  return [value, set];
}
