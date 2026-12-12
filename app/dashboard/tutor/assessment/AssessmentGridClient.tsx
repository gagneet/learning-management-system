"use client";
// @featuretrace:assessment-grid — Heat grid of students × subjects (template G drill-down): filters, CSV export, bulk placement.
// Layer: frontend
// Data flow: assessment page rows (centre students + placements) → filters → heat cells; Bulk place → POST /api/v1/student-placements/bulk
// Related: app/dashboard/tutor/assessment/page.tsx
//          lib/assessment-grid.ts (AGE_BANDS heat scale)
import { SUBJECT_LABEL } from "@/lib/subjects";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckSquare, ChevronRight, Download, Search, Square, Star, Users, X } from "lucide-react";
import { AGE_BANDS } from "@/lib/assessment-grid";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { Banner } from "@/components/ui/Banner";

type PlacementData = {
  ageYear: number;
  ageMonth: number;
  displayLabel: string;
  australianYear: string | null;
  currentLessonNumber: number;
  lessonsCompleted: number;
  status: string;
  readyForPromotion: boolean;
  ageGap: number | null;
  ageBand: string | null;
} | null;

type StudentRow = {
  id: string;
  name: string;
  dateOfBirth: string | null;
  chronologicalAge: number | null;
  placements: Record<string, PlacementData>;
};

interface Props {
  initialData: StudentRow[];
  subjects: string[];
  classes: { id: string; name: string }[];
}

const PLACEMENT_METHODS = [
  { value: "DIAGNOSTIC_TEST", label: "Diagnostic Test" },
  { value: "TEACHER_ASSESSMENT", label: "Teacher Assessment" },
  { value: "CURRICULUM_AGE", label: "Curriculum Age" },
  { value: "MANUAL_OVERRIDE", label: "Manual Override" },
];

const ALL_SUBJECTS_VALUE = "__ALL__";
const BAND = Object.fromEntries(AGE_BANDS.map((b) => [b.key, b]));
const SUBJECT_SHORT: Record<string, string> = SUBJECT_LABEL;
const subjectLabel = (s: string) => SUBJECT_SHORT[s] ?? s.charAt(0) + s.slice(1).toLowerCase();
const CONTROL = "inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border px-3 text-sm font-medium";

function PlacementCell({ placement, subject }: { placement: PlacementData; subject: string }) {
  if (!placement) {
    return (
      <div className="flex h-full min-h-[72px] items-center justify-center rounded-lg bg-paper text-xs text-ink-3 dark:bg-gray-900 dark:text-gray-400">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Not placed in {subjectLabel(subject)}</span>
      </div>
    );
  }
  const band = placement.ageBand ? BAND[placement.ageBand] : null;
  return (
    <div
      className="flex min-h-[72px] flex-col gap-0.5 rounded-lg border-l-[3px] bg-[var(--cell)] px-2.5 py-2 text-ink dark:bg-gray-900 dark:text-gray-100"
      style={{ "--cell": band?.cell ?? "#F3F1EC", borderLeftColor: band?.swatch ?? "#D9D4CA" } as CSSProperties}
    >
      <span className="text-[13px] font-semibold">{placement.displayLabel}</span>
      <span className="text-[11px]">
        {band ? band.label : "Age unknown"}
        {placement.ageGap !== null && ` · ${placement.ageGap >= 0 ? "+" : ""}${placement.ageGap} yr`}
      </span>
      <span className="font-mono text-[11px] text-ink-2 dark:text-gray-300">
        Lesson {placement.currentLessonNumber}{placement.australianYear ? ` · ${placement.australianYear}` : ""}
      </span>
      {placement.readyForPromotion && (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B2D8A] dark:text-purple-300">
          <Star className="h-3 w-3" aria-hidden="true" /> Ready to promote
        </span>
      )}
    </div>
  );
}

interface BulkPlaceModalProps {
  selectedStudents: StudentRow[];
  subjects: string[];
  onClose: () => void;
  onSuccess: () => void;
}

function BulkPlaceModal({ selectedStudents, subjects, onClose, onSuccess }: BulkPlaceModalProps) {
  const [selectedSubject, setSelectedSubject] = useState(ALL_SUBJECTS_VALUE);
  const [ageYear, setAgeYear] = useState(8);
  const [ageMonth, setAgeMonth] = useState(1);
  const [placementMethod, setPlacementMethod] = useState("TEACHER_ASSESSMENT");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  /** After a placement the dialog stays open with the result (and any errors) until the tutor closes it. */
  const [placed, setPlaced] = useState(false);

  const subjectsToPlace = selectedSubject === ALL_SUBJECTS_VALUE ? subjects : [selectedSubject];
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  /** close() returns focus to the button that opened it; the dialog's close event then unmounts it (onClose). */
  const close = () => dialog.current?.close();

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setToast(null);

    const placements = selectedStudents.flatMap((student) =>
      subjectsToPlace.map((subject) => ({
        studentId: student.id,
        subject,
        ageYear,
        ageMonth,
        placementMethod,
        placementNotes: notes || undefined,
      })),
    );

    try {
      const res = await fetch("/api/v1/student-placements/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ placements }),
      });
      const data = await res.json();
      if (!res.ok) {
        setToast({ type: "error", message: data.error ?? "Bulk placement failed." });
        setIsSubmitting(false);
        return;
      }
      const { created, updated, errors } = data;
      const successCount = created + updated;
      let message = `Placed ${successCount} record${successCount !== 1 ? "s" : ""} (${created} new, ${updated} updated).`;
      if (errors && errors.length > 0) message += ` ${errors.length} error${errors.length !== 1 ? "s" : ""} occurred.`;
      setToast({ type: errors?.length > 0 ? "error" : "success", message });
      setIsSubmitting(false);
      if (successCount > 0) {
        setPlaced(true);
        onSuccess();
      }
    } catch {
      setToast({ type: "error", message: "Network error. Please try again." });
      setIsSubmitting(false);
    }
  };

  const totalPlacements = selectedStudents.length * subjectsToPlace.length;

  return (
    // Native modal <dialog> (AUD-wcag-3, Low 4): focus moves in and stays, Escape or Close closes, focus returns to the button.
    <dialog
      ref={dialog}
      aria-labelledby="bulk-title"
      onClose={onClose}
      onCancel={(e) => isSubmitting && e.preventDefault()}
      className="max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-card bg-white p-0 shadow-popover backdrop:bg-black/50 dark:bg-gray-800"
    >
      <div>
        <div className="flex items-center justify-between border-b border-line px-6 py-4 dark:border-gray-700">
          <h2 id="bulk-title" className="flex items-center gap-2 text-lg font-semibold text-ink dark:text-white">
            <Users className="h-5 w-5" aria-hidden="true" />
            Bulk Placement
          </h2>
          <button type="button" onClick={close} disabled={isSubmitting} aria-label="Close modal" className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle disabled:opacity-50 dark:text-gray-300 dark:hover:bg-gray-700">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4 px-6 py-4">
          {toast && <Banner tone={toast.type === "success" ? "success" : "danger"}>{toast.message}</Banner>}

          <div>
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Selected students ({selectedStudents.length})</p>
            <ul className="max-h-32 overflow-y-auto rounded-lg bg-paper px-3 py-2 text-sm text-ink dark:bg-gray-900 dark:text-gray-100">
              {selectedStudents.map((s) => <li key={s.id}>{s.name}</li>)}
            </ul>
          </div>

          <div>
            <label htmlFor="bulk-subject" className={labelClass}>Subject</label>
            <select id="bulk-subject" value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className={`mt-1 ${inputClass}`}>
              <option value={ALL_SUBJECTS_VALUE}>All {subjects.length} subjects</option>
              {subjects.map((s) => <option key={s} value={s}>{subjectLabel(s)}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="bulk-year" className={labelClass}>Age year</label>
              <input id="bulk-year" type="number" min={5} max={18} value={ageYear} onChange={(e) => setAgeYear(Number(e.target.value))} className={`mt-1 ${inputClass}`} aria-describedby="bulk-year-hint" />
              <p id="bulk-year-hint" className="mt-0.5 text-xs text-ink-2 dark:text-gray-300">Range: 5–18</p>
            </div>
            <div>
              <label htmlFor="bulk-month" className={labelClass}>Age month</label>
              <input id="bulk-month" type="number" min={1} max={12} value={ageMonth} onChange={(e) => setAgeMonth(Number(e.target.value))} className={`mt-1 ${inputClass}`} aria-describedby="bulk-month-hint" />
              <p id="bulk-month-hint" className="mt-0.5 text-xs text-ink-2 dark:text-gray-300">Range: 1–12</p>
            </div>
          </div>

          <div>
            <label htmlFor="bulk-method" className={labelClass}>Placement method</label>
            <select id="bulk-method" value={placementMethod} onChange={(e) => setPlacementMethod(e.target.value)} className={`mt-1 ${inputClass}`}>
              {PLACEMENT_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="bulk-notes" className={labelClass}>Notes (optional)</label>
            <textarea id="bulk-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} placeholder="e.g. Placed from end-of-term diagnostic results" className={`mt-1 resize-none ${inputClass}`} />
          </div>

          <p className="text-xs text-ink-2 dark:text-gray-300">
            This will place <strong className="font-semibold text-ink dark:text-white">{selectedStudents.length} student{selectedStudents.length !== 1 ? "s" : ""}</strong> across{" "}
            <strong className="font-semibold text-ink dark:text-white">{subjectsToPlace.length} subject{subjectsToPlace.length !== 1 ? "s" : ""}</strong>, totalling{" "}
            <strong className="font-semibold text-ink dark:text-white">{totalPlacements} placement{totalPlacements !== 1 ? "s" : ""}</strong>. Existing placements will be updated (MANUAL_OVERRIDE).
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-4 dark:border-gray-700">
          {placed ? (
            <button type="button" onClick={close} className={primaryButton}>Done</button>
          ) : (
            <>
              <button type="button" onClick={close} disabled={isSubmitting} className={secondaryButton}>Cancel</button>
              <button type="button" onClick={handleSubmit} disabled={isSubmitting} className={primaryButton}>
                {isSubmitting ? "Placing…" : `Place ${selectedStudents.length} Student${selectedStudents.length !== 1 ? "s" : ""}`}
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}

export function AssessmentGridClient({ initialData, subjects }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [ageBandFilter, setAgeBandFilter] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [readyForPromotionFilter, setReadyForPromotionFilter] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkModal, setShowBulkModal] = useState(false);

  const visibleSubjects = subjectFilter ? [subjectFilter] : subjects;

  const filtered = useMemo(
    () =>
      initialData.filter((student) => {
        if (search && !student.name.toLowerCase().includes(search.toLowerCase())) return false;
        if (ageBandFilter && !subjects.some((s) => student.placements[s]?.ageBand === ageBandFilter)) return false;
        if (subjectFilter && !student.placements[subjectFilter]) return false;
        if (readyForPromotionFilter && !subjects.some((s) => student.placements[s]?.readyForPromotion === true)) return false;
        return true;
      }),
    [initialData, search, ageBandFilter, subjectFilter, subjects, readyForPromotionFilter],
  );

  const exportToCsv = useCallback(() => {
    const rows: string[] = [];
    const header = [
      "Student Name",
      "Chronological Age",
      ...subjects.flatMap((s) => [`${s} Level`, `${s} Age Gap`, `${s} Band`, `${s} Lessons Done`, `${s} Ready`]),
    ];
    rows.push(header.map((h) => `"${h}"`).join(","));
    // "What you see is what you export"
    for (const student of filtered) {
      const cells = [
        student.name,
        student.chronologicalAge ?? "",
        ...subjects.flatMap((s) => {
          const p = student.placements[s];
          if (!p) return ["—", "", "", "", ""];
          return [p.displayLabel, p.ageGap !== null ? p.ageGap : "", BAND[p.ageBand ?? ""]?.label ?? p.ageBand ?? "", p.lessonsCompleted, p.readyForPromotion ? "Yes" : "No"];
        }),
      ];
      rows.push(cells.map((c) => `"${c}"`).join(","));
    }
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `assessment-grid-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filtered, subjects]);

  const allFilteredIds = useMemo(() => filtered.map((s) => s.id), [filtered]);
  const allSelected = allFilteredIds.length > 0 && allFilteredIds.every((id) => selectedIds.has(id));

  const toggleSelectAll = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      allFilteredIds.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  const toggleSelectOne = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const clearSelection = () => setSelectedIds(new Set());
  const selectedStudents = useMemo(() => initialData.filter((s) => selectedIds.has(s.id)), [initialData, selectedIds]);

  // The dialog stays open with the result; closing it returns focus to "Bulk Place...", so the selection stays too.
  const handleBulkSuccess = () => router.refresh();

  return (
    <section aria-labelledby="grid-title" className="flex flex-col gap-4">
      {showBulkModal && (
        <BulkPlaceModal selectedStudents={selectedStudents} subjects={subjects} onClose={() => setShowBulkModal(false)} onSuccess={handleBulkSuccess} />
      )}

      <h2 id="grid-title" className="sr-only">Students by subject</h2>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3 rounded-card border border-line bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="min-w-48 flex-1">
          <label htmlFor="grid-search" className={labelClass}>Search</label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
            <input id="grid-search" type="text" placeholder="Search students..." value={search} onChange={(e) => setSearch(e.target.value)} className={`${inputClass} pl-9`} />
          </div>
        </div>
        <div>
          <label htmlFor="grid-subject" className={labelClass}>Subject</label>
          <select id="grid-subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} className={`mt-1 ${inputClass}`}>
            <option value="">All subjects</option>
            {subjects.map((s) => <option key={s} value={s}>{subjectLabel(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="grid-band" className={labelClass}>Band</label>
          <select id="grid-band" value={ageBandFilter} onChange={(e) => setAgeBandFilter(e.target.value)} className={`mt-1 ${inputClass}`}>
            <option value="">All bands</option>
            {AGE_BANDS.map((b) => <option key={b.key} value={b.key}>{b.filter}</option>)}
          </select>
        </div>
        <button
          type="button"
          onClick={() => setReadyForPromotionFilter((v) => !v)}
          aria-pressed={readyForPromotionFilter}
          title="Show only students with at least one subject ready for promotion"
          className={`${CONTROL} ${
            readyForPromotionFilter
              ? "border-[var(--role-ink,#1C2430)] bg-[var(--role-ink,#1C2430)] text-white dark:border-white dark:bg-white dark:text-ink"
              : "border-line-hover bg-white text-ink hover:border-ink-3 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          }`}
        >
          <Star className="h-4 w-4" aria-hidden="true" />
          Ready for Promotion
        </button>
        <button type="button" onClick={exportToCsv} title="Export current view as CSV" className={secondaryButton}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Export CSV
        </button>
        <p className="w-full text-[13px] text-ink-2 dark:text-gray-300" role="status">
          {filtered.length} of {initialData.length} students
        </p>
      </div>

      {/* Heat legend: colour plus the band word */}
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-2 dark:text-gray-300" aria-label="Band colours">
        {AGE_BANDS.map((b) => (
          <li key={b.key} className="flex items-center gap-1.5">
            <span className="h-3 w-5 rounded-sm border-l-[3px]" style={{ background: b.cell, borderLeftColor: b.swatch }} aria-hidden="true" />
            {b.label}
          </li>
        ))}
      </ul>

      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-[var(--role-pill,#F3F1EC)] px-4 py-3 dark:border-gray-700 dark:bg-gray-700">
          <Users className="h-4 w-4 shrink-0 text-ink dark:text-white" aria-hidden="true" />
          <span className="text-sm font-medium text-ink dark:text-white">
            {selectedIds.size} student{selectedIds.size !== 1 ? "s" : ""} selected
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={() => setShowBulkModal(true)} className={primaryButton}>
              <CheckSquare className="h-4 w-4" aria-hidden="true" />
              Bulk Place...
            </button>
            <button type="button" onClick={clearSelection} className={secondaryButton}>
              <X className="h-4 w-4" aria-hidden="true" />
              Clear selection
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-card border border-line bg-white px-6 py-10 text-center text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
          No students match the current filters.
        </div>
      ) : (
        <div className="relative overflow-x-auto rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800" tabIndex={0} role="region" aria-label="Scrollable content">
          <table className="min-w-full border-collapse">
            <caption className="sr-only">Assessment grid: each student&apos;s level in each subject, coloured by how far it is from their age</caption>
            <thead className="bg-[#F6F4EF] dark:bg-gray-900">
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-12 bg-[#F6F4EF] px-2 py-2 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label={allSelected ? "Deselect all students" : "Select all students"}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-white dark:text-gray-300 dark:hover:bg-gray-800"
                  >
                    {allSelected ? <CheckSquare className="h-4 w-4" aria-hidden="true" /> : <Square className="h-4 w-4" aria-hidden="true" />}
                  </button>
                </th>
                <th scope="col" className="sticky left-12 z-10 min-w-44 bg-[#F6F4EF] px-3 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-ink-2 dark:bg-gray-900 dark:text-gray-300">
                  Student
                </th>
                {visibleSubjects.map((subject) => (
                  <th key={subject} scope="col" className="min-w-36 px-1.5 py-2.5 text-left font-mono text-[11px] font-normal uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">
                    {subjectLabel(subject)}
                  </th>
                ))}
                <th scope="col" className="px-3 py-2.5"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((student) => {
                const isSelected = selectedIds.has(student.id);
                const rowBg = isSelected ? "bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700" : "bg-white dark:bg-gray-800";
                return (
                  <tr key={student.id} className="border-t border-line-soft dark:border-gray-700">
                    <td className={`sticky left-0 z-10 px-2 py-1.5 ${rowBg}`}>
                      <button
                        type="button"
                        onClick={() => toggleSelectOne(student.id)}
                        aria-label={isSelected ? `Deselect ${student.name}` : `Select ${student.name}`}
                        aria-pressed={isSelected}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-ink-2 hover:bg-subtle dark:text-gray-300 dark:hover:bg-gray-700"
                      >
                        {isSelected ? <CheckSquare className="h-4 w-4" aria-hidden="true" /> : <Square className="h-4 w-4" aria-hidden="true" />}
                      </button>
                    </td>
                    <th scope="row" className={`sticky left-12 z-10 px-3 py-1.5 text-left font-normal ${rowBg}`}>
                      <span className="block text-sm font-medium text-ink dark:text-white">{student.name}</span>
                      {student.chronologicalAge !== null && <span className="block text-xs text-ink-2 dark:text-gray-300">Age {student.chronologicalAge}</span>}
                    </th>
                    {visibleSubjects.map((subject) => (
                      <td key={subject} className="px-1.5 py-1.5 align-top">
                        <PlacementCell placement={student.placements[subject]} subject={subject} />
                      </td>
                    ))}
                    <td className="px-3 py-1.5 text-right">
                      <Link
                        href={`/dashboard/tutor/students/${student.id}`}
                        className="inline-flex min-h-11 items-center gap-1 text-[13px] font-medium text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300"
                      >
                        Profile<span className="sr-only">: {student.name}</span> <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
