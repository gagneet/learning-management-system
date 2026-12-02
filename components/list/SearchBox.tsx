"use client";
// @featuretrace:list-toolkit — Search field that applies itself 300 ms after typing stops, without losing focus.
// Layer: frontend
// Data flow: typing → debounce → router.push(?q=… + the form's other fields, page dropped) → server list re-renders (global)
// Related: components/list/ListToolbar.tsx, lib/list-params.ts
// Without JS it is a plain field in a GET form (Apply submits it).
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function SearchBox({ id, label, maxLength = 100 }: { id: string; label: string; maxLength?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const urlQ = useSearchParams().get("q") ?? "";
  const [value, setValue] = useState(urlQ);
  const [seen, setSeen] = useState(urlQ);
  const [sent, setSent] = useState(urlQ);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Leaving the page (or the toolbar re-mounting) must not fire a stale search afterwards.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  // The URL changed under us (Back, Clear, a tile link) — show it, unless it's our own debounced push.
  if (urlQ !== seen) {
    setSeen(urlQ);
    if (urlQ !== sent) setValue(urlQ);
  }

  function onChange(e: ChangeEvent<HTMLInputElement>): void {
    const next = e.target.value;
    const form = e.target.form;
    setValue(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (form) for (const [k, v] of new FormData(form)) if (typeof v === "string" && v && k !== "page") params.set(k, v);
      if (next.trim()) params.set("q", next.trim());
      else params.delete("q");
      setSent(next.trim());
      const qs = params.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
  }

  return (
    <div className="min-w-48 flex-1">
      <label htmlFor={id} className="block text-[13px] font-medium text-ink-2 dark:text-gray-200">{label}</label>
      <input
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={onChange}
        maxLength={maxLength}
        autoComplete="off"
        className="min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
      />
    </div>
  );
}
