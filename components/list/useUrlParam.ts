"use client";
// @featuretrace:list-toolkit — Client-side (bounded) lists keep a filter in the URL, so Back and reload restore it (UX-7c).
// Layer: frontend
// Related: app/dashboard/student/awards/AwardsRedemptionClient.tsx, app/dashboard/supervisor/assessment-risk/AssessmentRiskClient.tsx
import { usePathname, useRouter, useSearchParams } from "next/navigation";

/** One whitelisted search param as state. The fallback value is left out of the URL. */
export function useUrlParam<T extends string>(key: string, allowed: readonly T[], fallback: T): [T, (v: T) => void] {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const raw = sp.get(key);
  const value = raw !== null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback;
  const set = (v: T) => {
    const next = new URLSearchParams(sp.toString());
    if (v === fallback) next.delete(key);
    else next.set(key, v);
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };
  return [value, set];
}
