// @featuretrace:p7-admin — Radio cards for a one-of-n preference (theme, reading mode): a real radio group, the choice in words plus a hint.
// Layer: frontend
// Related: app/dashboard/settings/page.tsx
// Tests: tests/api/p7-admin-pages.test.ts
import type { ReactNode } from "react";

export interface Choice<V extends string> {
  value: V;
  label: string;
  hint?: string;
  icon?: ReactNode;
}

export function ChoiceGroup<V extends string>({
  name, legend, choices, value, onChange,
}: {
  name: string;
  legend: string;
  choices: Choice<V>[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium text-ink-2 dark:text-gray-200">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {choices.map((c) => {
          const on = c.value === value;
          return (
            <label
              key={c.value}
              className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-sm has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-[var(--role-ink)] dark:has-[:focus-visible]:ring-[var(--role-pill)] ${
                on ? "border-[var(--role,#0E7C86)] bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700" : "border-line bg-white hover:border-line-hover dark:border-gray-600 dark:bg-gray-900"
              }`}
            >
              <input type="radio" name={name} value={c.value} checked={on} onChange={() => onChange(c.value)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--role,#0E7C86)]" />
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 font-medium text-ink dark:text-white">
                  {c.icon && <span aria-hidden="true">{c.icon}</span>}
                  {c.label}
                </span>
                {c.hint && <span className="mt-0.5 block text-xs text-ink-2 dark:text-gray-300">{c.hint}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
