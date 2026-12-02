"use client";
// @featuretrace:p7-admin — Assessment levels table: search, Active only switch, lessons by subject, owner, activate/deactivate.
// Layer: frontend
// Data flow: levels (server) → filter in memory → PATCH /api/v1/assessment-levels/[id] (optimistic, reverted on failure)
// Related: app/admin/assessments/page.tsx
import { useState, useMemo } from "react";
import Link from "next/link";
import { DataTable, KpiStrip, TD, TH, inputClass } from "@/components/templates";
import { textLink } from "@/components/list/ListToolbar";
import { SubjectChip } from "@/components/ui/Chip";

type PromotionTestSummary = {
  id: string;
  subject: string;
  title: string;
  passingScore: number;
};

type AssessmentLevel = {
  id: string;
  ageYear: number;
  ageMonth: number;
  displayLabel: string;
  australianYear: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  totalLessons: number;
  totalPromotionTests: number;
  totalPlacements: number;
  subjectLessonCounts: Record<string, number>;
  /** Lessons + promotion tests from the platform vs this centre's own. */
  ownership: { platform: number; centre: number };
  promotionTests: PromotionTestSummary[];
};

type Stats = {
  totalLevels: number;
  activeLevels: number;
  totalLessons: number;
  totalPlacements: number;
};

interface Props {
  levels: AssessmentLevel[];
  stats: Stats;
}

const SUBJECT_ORDER = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"];

export function AssessmentAdminClient({ levels, stats }: Props) {
  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [optimisticLevels, setOptimisticLevels] = useState<AssessmentLevel[]>(levels);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return optimisticLevels.filter((level) => {
      if (activeOnly && !level.isActive) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchLabel = level.displayLabel.toLowerCase().includes(q);
        const matchYear = level.australianYear?.toLowerCase().includes(q) ?? false;
        if (!matchLabel && !matchYear) return false;
      }
      return true;
    });
  }, [optimisticLevels, search, activeOnly]);

  async function handleToggleActive(level: AssessmentLevel) {
    if (togglingId) return;
    setTogglingId(level.id);
    setError(null);
    const revert = () => setOptimisticLevels((prev) => prev.map((l) => (l.id === level.id ? { ...l, isActive: level.isActive } : l)));

    // Optimistic update
    setOptimisticLevels((prev) => prev.map((l) => (l.id === level.id ? { ...l, isActive: !l.isActive } : l)));

    try {
      const res = await fetch(`/api/v1/assessment-levels/${level.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !level.isActive }),
      });
      if (!res.ok) {
        revert();
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(`Couldn't update ${level.displayLabel}: ${data.error ?? res.statusText}`);
      }
    } catch {
      revert();
      setError("Network error while updating the level. Try again.");
    } finally {
      setTogglingId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <KpiStrip
        kpis={[
          { label: "Levels", value: stats.totalLevels },
          { label: "Active levels", value: stats.activeLevels },
          { label: "Lessons", value: stats.totalLessons },
          { label: "Placements", value: stats.totalPlacements },
        ]}
      />

      <div className="flex flex-col gap-3 rounded-card border border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 sm:flex-row sm:items-center">
        <label className="flex-1">
          <span className="sr-only">Search levels</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by label or year level (e.g. 5.1, Year 3)"
            className={inputClass}
          />
        </label>
        <div className="flex min-h-11 items-center gap-2 select-none">
          <button
            type="button"
            role="switch"
            id="active-only"
            aria-checked={activeOnly}
            aria-labelledby="active-only-label"
            onClick={() => setActiveOnly((v) => !v)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--role,#0E7C86)] ${
              activeOnly ? "bg-[var(--role-ink,#1C2430)] dark:bg-white" : "bg-line-hover dark:bg-gray-600"
            }`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform dark:bg-gray-900 ${activeOnly ? "translate-x-6" : "translate-x-1"}`} />
          </button>
          <label htmlFor="active-only" id="active-only-label" className="cursor-pointer text-sm font-medium text-ink dark:text-gray-200">
            Active Only
          </label>
        </div>
        <p role="status" className="font-mono text-xs text-ink-2 dark:text-gray-300">
          {filtered.length} of {optimisticLevels.length} levels
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-[10px] border border-[#F4C7C2] bg-[#FDECEA] px-3 py-2 text-sm text-[#9B2A20] dark:border-red-800 dark:bg-red-950/40 dark:text-red-100">
          {error}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-card border border-line bg-white px-6 py-12 text-center dark:border-gray-700 dark:bg-gray-800">
          <p className="text-base font-medium text-ink dark:text-white">No levels found</p>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
            {search || activeOnly ? "Try a different search or turn off Active Only." : "No assessment levels have been created yet."}
          </p>
        </div>
      ) : (
        <DataTable caption="Assessment levels" minWidth={960}>
          <thead>
            <tr>
              <th scope="col" className={TH}>Level</th>
              <th scope="col" className={TH}>Age</th>
              <th scope="col" className={TH}>Lessons by subject</th>
              <th scope="col" className={TH}>Owner</th>
              <th scope="col" className={`${TH} text-right`}>Promotion tests</th>
              <th scope="col" className={`${TH} text-right`}>Placements</th>
              <th scope="col" className={TH}>Status</th>
              <th scope="col" className={`${TH} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((level) => (
              <tr key={level.id}>
                <td className={TD}>
                  <span className="font-semibold">{level.displayLabel}</span>
                  {level.australianYear && <span className="block text-xs text-ink-2 dark:text-gray-300">{level.australianYear}</span>}
                </td>
                <td className={`${TD} font-mono text-xs`}>
                  {level.ageYear}.{String(level.ageMonth).padStart(2, "0")}
                </td>
                <td className={TD}>
                  <span className="flex flex-wrap gap-1.5">
                    {SUBJECT_ORDER.map((subject) => {
                      const count = level.subjectLessonCounts[subject];
                      if (!count) return null;
                      return <SubjectChip key={subject} subject={`${subject.charAt(0)}${subject.slice(1).toLowerCase()} ${count}`} />;
                    })}
                    {Object.keys(level.subjectLessonCounts).length === 0 && <span className="text-xs text-ink-3 dark:text-gray-400">No lessons</span>}
                  </span>
                </td>
                <td className={`${TD} text-xs`}>
                  {level.ownership.centre > 0 ? (
                    <>
                      <span className="font-medium">Centre</span>
                      <span className="block text-ink-2 dark:text-gray-300">
                        {level.ownership.centre} own, {level.ownership.platform} platform
                      </span>
                    </>
                  ) : level.ownership.platform > 0 ? (
                    "Platform"
                  ) : (
                    <span className="text-ink-3 dark:text-gray-400">–</span>
                  )}
                </td>
                <td className={`${TD} text-right font-mono`}>{level.totalPromotionTests}</td>
                <td className={`${TD} text-right font-mono`}>{level.totalPlacements}</td>
                <td className={TD}>{level.isActive ? "Active" : "Inactive"}</td>
                <td className={`${TD} text-right`}>
                  <span className="inline-flex items-center justify-end gap-3">
                    <Link href={`/admin/assessments/${level.id}`} className={textLink}>
                      View lessons
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(level)}
                      disabled={togglingId === level.id}
                      className="min-h-11 rounded-[10px] border border-line-hover px-3 text-xs font-medium text-ink hover:border-ink-3 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-600 dark:text-white"
                    >
                      {togglingId === level.id ? "Saving…" : level.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </div>
  );
}
