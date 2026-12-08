"use client";
// @featuretrace:attendance-marking — Attendance sheet (template F): large Present / Late / Absent / Excused toggles per student, notes, a sticky save bar.
// Layer: frontend
// Data flow: toggles → attendanceRecords → POST /api/academic/attendance/bulk → ABSENT creates a catch-up (ensureCatchUpForAbsence) → router.refresh
// Related: app/dashboard/tutor/attendance/[sessionId]/page.tsx
//          lib/attendance-marking.ts
//          app/api/academic/attendance/bulk/route.ts
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Check, Clock, Loader2, ShieldCheck, X } from "lucide-react";
import { Banner } from "@/components/ui/Banner";
import { FormSection, SaveBar, primaryButton, secondaryButton } from "@/components/templates";
import { attendanceRecords, attendanceSummary, MARKABLE, summaryLine, type AttendanceStatus, type Sheet } from "@/lib/attendance-marking";

/** Matches the query in ./page.tsx. */
export type AttendanceSession = Prisma.SessionGetPayload<{
  include: {
    tutor: { select: { name: true } };
    studentEnrollments: {
      include: {
        student: { select: { id: true; name: true; email: true; avatar: true } };
        course: { select: { title: true } };
      };
    };
    attendanceRecords: { include: { student: { select: { name: true } }; markedBy: { select: { name: true } } } };
  };
}>;

const TOGGLE: Record<AttendanceStatus, { label: string; Icon: typeof Check; on: string }> = {
  PRESENT: { label: "Present", Icon: Check, on: "border-[#2E7D4F] bg-[#2E7D4F] text-white" },
  LATE: { label: "Late", Icon: Clock, on: "border-[#9A5B00] bg-[#9A5B00] text-white" },
  ABSENT: { label: "Absent", Icon: X, on: "border-[#C2362B] bg-[#C2362B] text-white" },
  EXCUSED: { label: "Excused", Icon: ShieldCheck, on: "border-[#1E4A94] bg-[#1E4A94] text-white" },
};

const initials = (name: string) => name.split(" ").filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "?";

export function AttendanceMarkingClient({ sessionData }: { sessionData: AttendanceSession }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catchUps, setCatchUps] = useState<{ catchUpPackageId: string; studentId: string; studentName: string }[]>([]);
  /** Students changed from Absent to Present or Late whose untouched catch-up was withdrawn (WF-6). */
  const [withdrawn, setWithdrawn] = useState<string[]>([]);
  const [sheet, setSheet] = useState<Sheet>(() =>
    Object.fromEntries(
      sessionData.studentEnrollments.map((e) => {
        const existing = sessionData.attendanceRecords.find((r) => r.studentId === e.studentId);
        // PENDING / CANCELLED aren't marked here.
        return [e.studentId, { status: MARKABLE.find((m) => m === existing?.status) ?? "", notes: existing?.notes ?? "" }];
      }),
    ),
  );

  const set = (studentId: string, patch: Partial<Sheet[string]>) => {
    setSaved(false);
    setSheet((prev) => ({ ...prev, [studentId]: { ...prev[studentId], ...patch } }));
  };
  const markAll = (status: AttendanceStatus) => {
    setSaved(false);
    setSheet((prev) => Object.fromEntries(Object.entries(prev).map(([id, d]) => [id, { ...d, status }])));
  };

  const summary = attendanceSummary(sheet);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    setSaved(false);
    setCatchUps([]);
    try {
      const records = attendanceRecords(sheet);
      if (records.length === 0) {
        setError("Mark at least one student first.");
        return;
      }
      const response = await fetch("/api/academic/attendance/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionData.id, attendanceRecords: records }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; details?: { catchUpsGenerated?: { catchUpPackageId: string; studentId: string; studentName: string }[]; catchUpsWithdrawn?: { studentName: string | null }[] } };
      if (!response.ok) throw new Error(data.error || "Couldn't save attendance.");
      setSaved(true);
      setCatchUps(data.details?.catchUpsGenerated ?? []);
      setWithdrawn((data.details?.catchUpsWithdrawn ?? []).map((c) => c.studentName ?? "Student"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save attendance.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Banner tone="info">Marking a student absent creates a catch-up package with this session&apos;s work, due in 7 days.</Banner>

      {saved && (
        <Banner tone="success" title="Attendance saved.">
          {catchUps.length > 0 && (
            <>
              Catch-ups created for:{" "}
              {catchUps.map((c, i) => (
                <span key={c.catchUpPackageId}>
                  {i > 0 && ", "}
                  <Link href={`/dashboard/tutor/catchups/${c.catchUpPackageId}`} className="font-semibold underline underline-offset-2">
                    {c.studentName}
                  </Link>
                </span>
              ))}
              .
            </>
          )}
          {withdrawn.length > 0 && <> Catch-up withdrawn for {withdrawn.join(", ")}: they attended after all.</>}
        </Banner>
      )}
      {error && <Banner tone="danger">{error}</Banner>}

      <FormSection title="Students" description={`${sessionData.studentEnrollments.length} enrolled. Tap one status per student.`}>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => markAll("PRESENT")} className={secondaryButton}>
            Everyone present
          </button>
          <button type="button" onClick={() => markAll("ABSENT")} className={secondaryButton}>
            Everyone absent
          </button>
        </div>
        {sessionData.studentEnrollments.length === 0 ? (
          <p className="text-sm text-ink-2 dark:text-gray-300">No students are enrolled in this session.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
            {sessionData.studentEnrollments.map((e) => {
              const row = sheet[e.studentId];
              const name = e.student.name;
              return (
                <li key={e.id} className="flex flex-col gap-3 py-4 first:pt-0" data-testid="attendance-row">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--role-pill,#F3F1EC)] text-sm font-semibold text-[var(--role-ink,#1C2430)] dark:bg-gray-700 dark:text-white" aria-hidden="true">
                      {initials(name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink dark:text-white">{name}</p>
                      <p className="truncate text-xs text-ink-2 dark:text-gray-300">{e.course?.title ?? "Tutoring"}</p>
                    </div>
                  </div>
                  <div role="group" aria-label={`Attendance for ${name}`} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {MARKABLE.map((s) => {
                      const t = TOGGLE[s];
                      const on = row?.status === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set(e.studentId, { status: s })}
                          className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                            on ? t.on : "border-line bg-white text-ink hover:border-line-hover dark:border-gray-600 dark:bg-gray-900 dark:text-gray-100"
                          }`}
                        >
                          <t.Icon className="h-4 w-4" aria-hidden="true" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>
                  <div>
                    <label htmlFor={`note-${e.studentId}`} className="sr-only">
                      Note for {name}
                    </label>
                    <input
                      id={`note-${e.studentId}`}
                      type="text"
                      value={row?.notes ?? ""}
                      onChange={(ev) => set(e.studentId, { notes: ev.target.value })}
                      placeholder="Note (optional)"
                      className="min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-ink-3 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                    />
                  </div>
                  {row?.status === "ABSENT" && <p className="text-xs text-ink-2 dark:text-gray-300">Saving creates a catch-up for this session, unless one already exists.</p>}
                </li>
              );
            })}
          </ul>
        )}
      </FormSection>

      <SaveBar status={summaryLine(summary)}>
        <button type="button" onClick={handleSubmit} disabled={loading || summary.marked === 0} className={primaryButton}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {loading ? "Saving…" : "Save attendance"}
        </button>
        <Link href={`/dashboard/tutor/sessions/${sessionData.id}`} className={secondaryButton}>
          Cancel
        </Link>
      </SaveBar>
    </>
  );
}
