// @featuretrace:page-templates — Template F (form / settings / wizard): one 640 px column, grouped fieldsets, a sticky save bar, wizard steps.
// Layer: frontend
// Related: components/ui/Banner.tsx (inline warnings next to the field)
// Tests: tests/api/page-templates.test.ts
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageBody } from "./PageBody";

export function FormPage({ eyebrow, title, description, steps, children, audience = "staff" }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; steps?: ReactNode; children: ReactNode; audience?: "staff" | "student" | "young" }) {
  return (
    <PageBody audience={audience} width="form">
      <PageHeader eyebrow={eyebrow} title={title} description={description} size={audience === "young" ? "tier1" : audience === "student" ? "tier2" : "staff"} />
      {steps}
      {children}
    </PageBody>
  );
}

/**
 * A group of related fields, in a card. `as="fieldset"` (default): the visible title is the legend itself, so the group's
 * name is heard once (WF-13), and the description is tied to it with aria-describedby. `as="section"` (settings pages, where
 * each card holds its own form) renders a region named by a visible h2; its heading id is `${id}-title`.
 */
export function FormSection({ title, description, children, id, as = "fieldset" }: { title: string; description?: ReactNode; children: ReactNode; id?: string; as?: "fieldset" | "section" }) {
  const box = "flex scroll-mt-24 flex-col gap-4 rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800";
  const base = id ?? title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  if (as === "section") {
    const hid = `${base}-title`;
    return (
      <section id={id} aria-labelledby={hid} className={box}>
        <div>
          <h2 id={hid} className="text-base font-semibold text-ink dark:text-white">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] text-ink-2 dark:text-gray-300">{description}</p>}
        </div>
        {children}
      </section>
    );
  }
  const did = `${base}-desc`;
  return (
    <fieldset id={id} aria-describedby={description ? did : undefined} className={box}>
      {/* float: the legend sits inside the card as an ordinary flex item instead of on its border */}
      <legend className="float-left w-full p-0 text-base font-semibold text-ink dark:text-white">{title}</legend>
      {description && <p id={did} className="-mt-3.5 text-[13px] text-ink-2 dark:text-gray-300">{description}</p>}
      {children}
    </fieldset>
  );
}

/** Sticky bottom bar with the form's actions (Save first, Cancel second). */
export function SaveBar({ children, status }: { children: ReactNode; status?: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur dark:border-gray-700 dark:bg-gray-800/95 sm:mx-0 sm:rounded-card sm:border">
      <div className="min-w-0 flex-1 text-[13px] text-ink-2 dark:text-gray-300" role="status">
        {status}
      </div>
      {children}
    </div>
  );
}

/** Wizard step header: done steps ticked, the current one marked for screen readers. */
export function StepHeader({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-2 text-[13px]" aria-label="Steps">
      {steps.map((s, i) => {
        const state = i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s} className="flex items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                state === "done" ? "bg-[var(--role,#0E7C86)] text-white" : state === "current" ? "border-2 border-[var(--role,#0E7C86)] text-ink dark:text-white" : "border border-line text-ink-3 dark:border-gray-600"
              }`}
            >
              {state === "done" ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
            </span>
            <span className={state === "todo" ? "text-ink-3 dark:text-gray-400" : "font-medium text-ink dark:text-white"}>{s}</span>
            {state === "done" && <span className="sr-only">(done)</span>}
            {i < steps.length - 1 && <span className="mx-1 h-px w-6 bg-line dark:bg-gray-600" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

export const inputClass =
  "min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink focus:border-[var(--role,#0E7C86)] dark:border-gray-600 dark:bg-gray-900 dark:text-white";
export const labelClass = "block text-[13px] font-medium text-ink-2 dark:text-gray-200";
export const primaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] bg-[var(--role-ink,#1C2430)] px-4 text-sm font-semibold text-white hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-white dark:text-ink";
export const secondaryButton =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-line-hover bg-white px-4 text-sm text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
