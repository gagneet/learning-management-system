"use client";
// @featuretrace:school-terms — Centre Settings card: the school term dates for this year and next (R2-4), pre-filled with NSW dates.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/terms → Center.settings.terms[year] (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/academic/school-terms.ts
import { useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import type { SchoolTerm } from "@/lib/academic/school-terms";
import { centreQuery } from "@/lib/tenancy";

export interface TermYear {
  year: number;
  terms: SchoolTerm[];
  isDefault: boolean;
}

export default function SchoolTermsForm({ years, centreId }: { years: TermYear[]; centreId?: string }) {
  const router = useRouter();
  const [year, setYear] = useState(years[0].year);
  const [byYear, setByYear] = useState<Record<number, TermYear>>(Object.fromEntries(years.map((y) => [y.year, y])));
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const shown = byYear[year];

  const set = (i: number, field: "start" | "end") => (e: ChangeEvent<HTMLInputElement>) =>
    setByYear((all) => ({
      ...all,
      [year]: { ...all[year], terms: all[year].terms.map((t, j) => (j === i ? { ...t, [field]: e.target.value } : t)) },
    }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/terms${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, terms: shown.terms }),
    });
    const json = (await res.json()) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save term dates" });
      return;
    }
    setByYear((all) => ({ ...all, [year]: { ...all[year], isDefault: false } }));
    setStatus({ kind: "saved", message: `Term dates for ${year} saved.` });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-describedby="terms-help">
      <p id="terms-help" className="text-[13px] text-ink-2 dark:text-gray-300">
        &ldquo;This term&rdquo; on the overview and the parent chart use these dates; days between terms are school holidays.
        {shown.isDefault && " These are the default NSW public school dates (eastern division): change them if your local schools differ."}
      </p>
      <label className={`${labelClass} max-w-[10rem]`}>
        Year
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className={`${inputClass} mt-1`}>
          {years.map((y) => (
            <option key={y.year} value={y.year}>
              {y.year}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3">
        {shown.terms.map((t, i) => (
          <fieldset key={`${year}-${t.term}`} className="grid gap-3 sm:grid-cols-[6rem_1fr_1fr] sm:items-end">
            <legend className="sr-only">Term {t.term}</legend>
            <span aria-hidden className="text-sm font-medium text-ink dark:text-white">Term {t.term}</span>
            <label className={labelClass}>
              First day
              <input type="date" required min={`${year}-01-01`} max={`${year}-12-31`} value={t.start} onChange={set(i, "start")} className={`${inputClass} mt-1`} />
            </label>
            <label className={labelClass}>
              Last day
              <input type="date" required min={`${year}-01-01`} max={`${year}-12-31`} value={t.end} onChange={set(i, "end")} className={`${inputClass} mt-1`} />
            </label>
          </fieldset>
        ))}
      </div>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : `Save ${year} term dates`}
        </button>
      </SaveBar>
    </form>
  );
}
