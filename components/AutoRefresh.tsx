"use client";
// @featuretrace:todays-sessions — Re-renders a server page on an interval (router.refresh keeps scroll and open <details>).
// Layer: frontend
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AutoRefresh({ everyMs }: { everyMs: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => router.refresh(), everyMs);
    return () => clearInterval(id);
  }, [router, everyMs]);
  return null;
}
