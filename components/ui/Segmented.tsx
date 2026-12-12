"use client";
// @featuretrace:ui-primitives — Segmented switch (view / period): #F3F1EC track, white active. Links when URL-driven, buttons otherwise.
// Layer: frontend
// Tests: tests/api/ui-primitives.test.ts
import Link from "next/link";

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
  /** URL-driven switch (list pages, period): render a link. */
  href?: string;
}

export function Segmented<V extends string>({
  label, value, options, onChange, size = "md",
}: {
  /** Names the group for screen readers ("Period", "View"). */
  label: string;
  value: V;
  options: SegmentOption<V>[];
  onChange?: (v: V) => void;
  size?: "sm" | "md";
}) {
  const pad = size === "sm" ? "h-8 px-3 text-xs" : "h-9 px-3.5 text-[13px]";
  const cls = (on: boolean) =>
    `inline-flex ${pad} [@media(pointer:coarse)]:h-11 items-center whitespace-nowrap rounded-lg font-medium transition-colors duration-150 ease-out ${
      on ? "bg-white text-ink shadow-sm dark:bg-gray-900 dark:text-white" : "text-ink-2 hover:text-ink dark:text-gray-300 dark:hover:text-white"
    }`;
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap gap-0.5 rounded-[10px] bg-subtle p-[3px] dark:bg-gray-700">
      {options.map((o) =>
        o.href ? (
          <Link key={o.value} href={o.href} aria-current={o.value === value ? "true" : undefined} className={cls(o.value === value)} scroll={false}>
            {o.label}
          </Link>
        ) : (
          <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange?.(o.value)} className={cls(o.value === value)}>
            {o.label}
          </button>
        ),
      )}
    </div>
  );
}
