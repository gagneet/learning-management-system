"use client";
// @featuretrace:app-shell — Top-bar search: jump to any of the role's pages by name; "/" focuses it.
// Layer: frontend
// Data flow: role → getNavForRole → filter by typed text → links; Enter opens the first match
// Related: components/shell/TopBar.tsx
//          components/dashboard/config/dashboardActions.ts
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { Role } from "@prisma/client";
import { getNavForRole } from "@/components/dashboard/config/dashboardActions";

export default function PageSearch({ role }: { role: string }) {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const wrap = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const listId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const term = q.trim().toLowerCase();
  const matches = term ? getNavForRole(role as Role).filter((n) => n.title.toLowerCase().includes(term)).slice(0, 6) : [];
  const show = focused && term.length > 0;

  return (
    <form
      ref={wrap}
      role="search"
      className="relative hidden md:block"
      onSubmit={(e) => {
        e.preventDefault();
        if (matches[0]) {
          router.push(matches[0].href);
          setQ("");
          input.current?.blur();
        }
      }}
      onBlur={(e) => {
        if (!wrap.current?.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <label className="flex h-[38px] w-[240px] items-center gap-2 rounded-[10px] border border-line bg-paper px-3 text-[13px] text-ink-3 focus-within:border-[var(--role)] dark:border-gray-600 dark:bg-gray-900 dark:text-gray-400">
        <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">Jump to a page</span>
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={(e) => e.key === "Escape" && (setQ(""), input.current?.blur())}
          placeholder="Jump to a page"
          aria-controls={listId}
          className="min-w-0 flex-1 bg-transparent text-ink placeholder:text-ink-3 focus:outline-none dark:text-white"
        />
        <kbd className="rounded-[5px] border border-line px-1.5 font-mono text-[11px] dark:border-gray-600" aria-hidden="true">
          /
        </kbd>
      </label>
      <ul
        id={listId}
        aria-label="Matching pages"
        hidden={!show}
        className="absolute right-0 top-full z-50 mt-2 w-[260px] rounded-[14px] border border-line bg-white p-2 shadow-popover dark:border-gray-700 dark:bg-gray-800"
      >
        {matches.length === 0 ? (
          <li className="px-3 py-2 text-sm text-ink-3 dark:text-gray-400">No page called “{q.trim()}”</li>
        ) : (
          matches.map((m) => (
            <li key={m.href}>
              <Link
                href={m.href}
                onClick={() => setQ("")}
                className="flex min-h-11 items-center gap-2.5 rounded-lg px-3 text-sm text-ink hover:bg-subtle dark:text-gray-100 dark:hover:bg-gray-700"
              >
                <m.Icon className="h-4 w-4 shrink-0" aria-hidden />
                {m.title}
              </Link>
            </li>
          ))
        )}
      </ul>
    </form>
  );
}
