"use client";
// @featuretrace:tutoring-plan — Plan-a-session workspace: session details, then three columns — students, plan items
//                                (computer / with tutor / written, previewed live), and the level-lesson library.
// @featuretrace:lesson-plans — Library: a lesson with a plan offers "Plan" (LessonPlanButton side panel).
// @featuretrace:booking-conflicts — The picker marks a student who is busy at the chosen time; booking them anyway needs a tick
//                                   (allowOverlap). A tutor or room clash comes back from the server as a 409 message.
// Layer: frontend
// Data flow: this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)
// Related: app/api/academic/sessions/manage/route.ts
//          app/dashboard/tutor/planner/page.tsx
//          components/tutoring/GroupSizeWarning.tsx
//          lib/tutoring/session-views.ts (previewPlans / planLanes — same rules as the server)
//          lib/tutoring/booking-conflicts.ts (overlaps — same rule as the server)
// Tests: tests/api/booking-conflicts.test.ts
import { SUBJECT_LABEL } from "@/lib/subjects";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Laptop, PencilLine, Search, User, type LucideIcon } from "lucide-react";
import type { PlanItemKind } from "@prisma/client";
import GroupSizeWarning from "@/components/tutoring/GroupSizeWarning";
import { Banner } from "@/components/ui/Banner";
import { SubjectChip } from "@/components/ui/Chip";
import { SeatBar } from "@/components/ui/SeatBar";
import { inputClass, labelClass, primaryButton } from "@/components/templates/FormPage";
import { planLanes, previewPlans, type PreviewStudent } from "@/lib/tutoring/session-views";
import { overlaps, overrideTick } from "@/lib/tutoring/booking-conflicts";
import { formatInZone, zonedTimeToUtc } from "@/lib/academic/timezone";
import { defaultPlanSubject, noLessonWarning } from "@/lib/tutoring/plan";
import LessonPlanButton from "@/components/curriculum/LessonPlanButton";

export interface PlannerLesson {
  id: string;
  title: string;
  lessonNumber: number;
  estimatedMinutes: number;
  /** LP-2: the lesson has a lesson plan ("Plan" opens it). */
  hasPlan?: boolean;
  exercises: { id: string; title: string; type: string }[];
}

export interface PlannerStudent {
  id: string;
  name: string;
  /** Subjects the student is placed in, most recently updated first, with the staff level label and current lesson. */
  placements: { subject: string; level: string; lesson?: PlannerLesson | null }[];
  /** The student's other sessions (ISO instants), so the picker can say who is busy at the chosen time. */
  busy: { title: string; start: string; end: string }[];
}

interface Props {
  students: PlannerStudent[];
  defaultGroupSize: number;
  maxGroupSize: number;
  lessonMinutes: number;
  timezone: string;
}

const SUBJECT_NAMES: Record<string, string> = SUBJECT_LABEL;
const subjectName = (s: string) => SUBJECT_NAMES[s] ?? s;
const LANE_ICON: Record<PlanItemKind, LucideIcon> = { COMPUTER: Laptop, TUTOR_LED: User, WRITTEN: PencilLine };
const COLUMN = "flex min-h-0 flex-col rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const COLUMN_HEAD = "flex items-center gap-2 border-b border-line-soft px-4 py-3 dark:border-gray-700";
const COLUMN_TITLE = "text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300";
const words = (v: string) => v.replace(/_/g, " ").toLowerCase();

export default function PlanSessionForm({ students, defaultGroupSize, maxGroupSize, lessonMinutes, timezone }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [minutes, setMinutes] = useState(lessonMinutes);
  const [mode, setMode] = useState<"PHYSICAL" | "ONLINE" | "HYBRID">("PHYSICAL");
  const [meetingLink, setMeetingLink] = useState("");
  const [location, setLocation] = useState("");
  const [groupSize, setGroupSize] = useState(defaultGroupSize);
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Record<string, string>>({}); // studentId → subject ("" = most recent placement)
  const [state, setState] = useState<{ kind: "idle" | "saving" | "error"; message?: string; warnedKey?: string }>({ kind: "idle" });
  const [allowOverlap, setAllowOverlap] = useState(false);

  const chosen = Object.keys(picked);
  const overCapacity = chosen.length > groupSize;

  // WF-7: a picked student starts on a subject that has a lesson ready when the most recent one has none.
  const toggle = (s: PlannerStudent): void =>
    setPicked((p) => {
      const next = { ...p };
      if (s.id in next) delete next[s.id];
      else next[s.id] = defaultPlanSubject(s.placements);
      return next;
    });

  // The placement each picked student will be planned from (the server uses the most recent one when none is chosen).
  const placementOf = (s: PlannerStudent) => (picked[s.id] ? s.placements.find((p) => p.subject === picked[s.id]) : s.placements[0]) ?? null;
  // Pick order = the order the server plans in (the first picked student gets the tutor first).
  const pickedStudents = chosen.map((id) => students.find((s) => s.id === id)).filter((s): s is PlannerStudent => s !== undefined);
  const preview: PreviewStudent[] = pickedStudents.map((s) => {
    const lesson = placementOf(s)?.lesson ?? null;
    return { id: s.id, name: s.name, lesson: lesson && { id: lesson.id, title: lesson.title } };
  });
  const lanes = planLanes(previewPlans(preview, minutes > 0 ? minutes : lessonMinutes));
  const library = new Map<string, { lesson: PlannerLesson; subject: string; level: string; students: string[] }>();
  for (const s of pickedStudents) {
    const p = placementOf(s);
    if (!p?.lesson) continue;
    const entry = library.get(p.lesson.id) ?? { lesson: p.lesson, subject: p.subject, level: p.level, students: [] };
    entry.students.push(s.name);
    library.set(p.lesson.id, entry);
  }

  // WF-10: the chosen time in the centre's zone, and each student's session that overlaps it.
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(startLocal);
  const slotStart = m ? zonedTimeToUtc(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], timezone) : null;
  const slotEnd = slotStart && new Date(slotStart.getTime() + Math.max(minutes, 0) * 60_000);
  const busyWith = (s: PlannerStudent) =>
    slotStart && slotEnd ? s.busy.find((b) => overlaps(slotStart, slotEnd, new Date(b.start), new Date(b.end))) ?? null : null;
  const busyPicked = pickedStudents.filter((s) => busyWith(s));
  // The server's student-clash warning holds only for the booking it saw (review on #107: no stale tick after a change).
  const bookingKey = `${startLocal}|${minutes}|${chosen.join(",")}`;
  const tickLabel = overrideTick(busyPicked.map((s) => s.name), state.warnedKey ?? null, bookingKey);
  const needsTick = tickLabel !== null;

  const q = query.trim().toLowerCase();
  const visible = q ? students.filter((s) => s.id in picked || s.name.toLowerCase().includes(q)) : students;

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (overCapacity) return;
    setState({ kind: "saving" });
    const res = await fetch("/api/academic/sessions/manage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        startLocal,
        lessonMinutes: minutes,
        sessionMode: mode,
        meetingLink: mode === "PHYSICAL" ? undefined : meetingLink,
        physicalLocation: mode === "ONLINE" ? undefined : location || undefined,
        maxStudents: groupSize,
        allowOverlap: needsTick && allowOverlap,
        studentEnrollments: chosen.map((studentId) => ({ studentId, subject: picked[studentId] || null })),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string; canOverride?: boolean };
    if (!res.ok || !data.id) {
      setState({ kind: "error", message: data.error ?? "Could not create the session", warnedKey: data.canOverride === true ? bookingKey : undefined });
      return;
    }
    router.push(`/dashboard/tutor/sessions/${data.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-label="Plan a session">
      {/* Session details */}
      <section aria-labelledby="ps-details" className="rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
        <h2 id="ps-details" className="sr-only">Session details</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)_110px_minmax(0,1.2fr)_minmax(0,1.4fr)_110px]">
          <div>
            <label htmlFor="ps-title" className={labelClass}>Session name</label>
            <input id="ps-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-1 ${inputClass}`} placeholder="Tuesday 4pm Maths" />
          </div>
          <div>
            <label htmlFor="ps-start" className={labelClass}>Starts ({timezone})</label>
            <input id="ps-start" type="datetime-local" required value={startLocal} onChange={(e) => setStartLocal(e.target.value)} className={`mt-1 ${inputClass}`} />
          </div>
          <div>
            <label htmlFor="ps-minutes" className={labelClass}>Length (minutes)</label>
            <input id="ps-minutes" type="number" min={15} max={240} step={5} required value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={`mt-1 ${inputClass}`} />
          </div>
          <div>
            <label htmlFor="ps-mode" className={labelClass}>Where</label>
            <select id="ps-mode" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className={`mt-1 ${inputClass}`}>
              <option value="PHYSICAL">In the centre</option>
              <option value="ONLINE">Online (Teams/Zoom)</option>
              <option value="HYBRID">Both</option>
            </select>
          </div>
          {/* "Both" needs both: the room for students at the centre and the link for those at home. */}
          {mode !== "PHYSICAL" && (
            <div>
              <label htmlFor="ps-link" className={labelClass}>Meeting link</label>
              <input id="ps-link" type="url" required value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} className={`mt-1 ${inputClass}`} placeholder="https://teams.microsoft.com/…" />
            </div>
          )}
          {mode !== "ONLINE" && (
            <div>
              <label htmlFor="ps-room" className={labelClass}>Room (optional)</label>
              <input id="ps-room" value={location} onChange={(e) => setLocation(e.target.value)} className={`mt-1 ${inputClass}`} />
            </div>
          )}
          <div>
            <label htmlFor="ps-size" className={labelClass}>Group size</label>
            <input id="ps-size" type="number" min={1} max={maxGroupSize} required value={groupSize} onChange={(e) => setGroupSize(Number(e.target.value))} className={`mt-1 ${inputClass}`} />
          </div>
        </div>
        <GroupSizeWarning size={Math.max(groupSize, chosen.length)} />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_320px]">
        {/* 1 · Students */}
        <fieldset className={`${COLUMN} lg:max-h-[calc(100vh-280px)]`}>
          <legend className="sr-only">Students</legend>
          <div className={`${COLUMN_HEAD} flex-wrap`}>
            <span className={COLUMN_TITLE}>Students ({chosen.length} of {groupSize})</span>
            <span className="ml-auto"><SeatBar count={chosen.length} /></span>
          </div>
          <div className="border-b border-line-soft px-4 py-3 dark:border-gray-700">
            <label htmlFor="ps-find" className="sr-only">Find a student</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-3" aria-hidden="true" />
              <input id="ps-find" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a student" className={`${inputClass} pl-9`} />
            </div>
            {overCapacity && (
              <p role="alert" className="mt-2 text-[13px] font-medium text-[#9B2A20] dark:text-red-300">
                More students than the group size. Raise the group size or remove a student.
              </p>
            )}
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto">
            {visible.map((s) => {
              const on = s.id in picked;
              const busy = busyWith(s);
              const noLesson = on ? noLessonWarning(s.placements, picked[s.id], subjectName) : null;
              return (
                <li key={s.id} className={`flex flex-col gap-1.5 border-b border-line-soft px-4 py-2.5 last:border-b-0 dark:border-gray-700 ${on ? "bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700" : ""}`}>
                  {/* The whole row is the label, so the touch target is ≥ 44 px (touch-targets.spec). */}
                  <label htmlFor={`st-${s.id}`} className="flex min-h-11 cursor-pointer items-start gap-3">
                    <input id={`st-${s.id}`} type="checkbox" checked={on} onChange={() => toggle(s)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--role,#0E7C86)]" />
                    <span className="min-w-0 flex-1 text-sm font-medium text-ink dark:text-white">
                      {s.name}
                      <span className="mt-0.5 block text-xs font-normal text-ink-2 dark:text-gray-300">
                        {s.placements.length ? s.placements.map((p) => `${subjectName(p.subject)} ${p.level}`).join(" · ") : "Not placed yet"}
                      </span>
                      {busy && (
                        <span data-testid="busy-student" className="mt-0.5 block text-xs font-medium text-[#A8521A] dark:text-amber-300">
                          Busy: also in “{busy.title}” {formatInZone(busy.start, timezone, "time")}–{formatInZone(busy.end, timezone, "time")}
                        </span>
                      )}
                    </span>
                  </label>
                  {on && s.placements.length > 1 && (
                    <select
                      aria-label={`Subject for ${s.name}`}
                      value={picked[s.id]}
                      onChange={(e) => setPicked((p) => ({ ...p, [s.id]: e.target.value }))}
                      className={`${inputClass} ml-8 w-auto py-1`}
                    >
                      <option value="">Most recent subject</option>
                      {s.placements.map((p) => (
                        <option key={p.subject} value={p.subject}>{subjectName(p.subject)}{p.lesson ? "" : " (no lesson ready)"}</option>
                      ))}
                    </select>
                  )}
                  {/* WF-7: say so before the session exists, not when the student opens an empty plan. */}
                  {noLesson && (
                    <p role="status" data-testid="no-lesson-warning" className="ml-8 text-xs text-[#A8521A] dark:text-amber-300">
                      {noLesson}
                    </p>
                  )}
                </li>
              );
            })}
            {visible.length === 0 && <li className="px-4 py-6 text-center text-sm text-ink-2 dark:text-gray-300">No student matches “{query}”.</li>}
          </ul>
        </fieldset>

        {/* 2 · Plan items */}
        <section aria-labelledby="ps-plan" className={COLUMN}>
          <div className={COLUMN_HEAD}>
            <h2 id="ps-plan" className={COLUMN_TITLE}>Plan items</h2>
            <span className="ml-auto font-mono text-xs text-ink-3 dark:text-gray-400">{minutes} min lesson</span>
          </div>
          {chosen.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-ink-2 dark:text-gray-300">
              Pick students to see their plans. Each student gets computer practice, time with you, and written work from their current level.
            </p>
          ) : (
            <div className="grid flex-1 grid-cols-1 gap-3 p-4 md:grid-cols-3">
              {lanes.map((lane) => {
                const Icon = LANE_ICON[lane.kind];
                return (
                  <div key={lane.kind} className="flex flex-col gap-2 rounded-xl bg-paper p-3 dark:bg-gray-900">
                    <h3 className="flex items-center gap-2 text-sm font-semibold text-ink dark:text-white">
                      <Icon className="h-4 w-4 text-ink-2 dark:text-gray-300" aria-hidden="true" />
                      {lane.label}
                      <span className="ml-auto font-mono text-xs font-normal text-ink-3 dark:text-gray-400">{lane.totalMinutes} min</span>
                    </h3>
                    <ol className="flex flex-col gap-1.5">
                      {lane.items.map((i) => (
                        <li key={`${i.studentId}-${i.startMinute}`} className="rounded-lg border border-line bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                          <p className="text-[13px] font-medium text-ink dark:text-white">{i.studentName}</p>
                          <p className="text-xs text-ink-2 dark:text-gray-300">{i.title}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-3 dark:text-gray-400">
                            +{i.startMinute}–{i.startMinute + i.plannedMinutes}m
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>
                );
              })}
            </div>
          )}
          <p className="border-t border-line-soft px-4 py-3 text-xs text-ink-2 dark:border-gray-700 dark:text-gray-300">
            Your one-to-one times are staggered so you teach one student at a time. You can reorder, re-time or skip any item on the session page.
          </p>
        </section>

        {/* 3 · Library */}
        <section aria-labelledby="ps-library" className={`${COLUMN} lg:col-span-2 xl:col-span-1`}>
          <div className={COLUMN_HEAD}>
            <BookOpen className="h-4 w-4 text-ink-2 dark:text-gray-300" aria-hidden="true" />
            <h2 id="ps-library" className={COLUMN_TITLE}>Library</h2>
          </div>
          {library.size === 0 ? (
            <p className="px-5 py-8 text-sm text-ink-2 dark:text-gray-300">
              {chosen.length === 0
                ? "The level lessons your plans draw from appear here."
                : "No level lesson for these students yet: their plans use general computer practice and written work."}
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-line-soft dark:divide-gray-700">
              {[...library.values()].map(({ lesson, subject, level, students: names }) => (
                <li key={lesson.id} className="flex flex-col gap-1.5 px-4 py-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <SubjectChip subject={subjectName(subject)} />
                    <span className="font-mono text-[11px] text-ink-3 dark:text-gray-400">{level} · Lesson {lesson.lessonNumber}</span>
                  </div>
                  <p className="text-sm font-semibold text-ink dark:text-white">{lesson.title}</p>
                  <p className="text-xs text-ink-2 dark:text-gray-300">For {names.join(", ")} · about {lesson.estimatedMinutes} min</p>
                  {lesson.hasPlan && (
                    <div>
                      <LessonPlanButton lessonId={lesson.id} lessonTitle={lesson.title} />
                    </div>
                  )}
                  {lesson.exercises.length > 0 && (
                    <ul className="mt-1 flex flex-col gap-1">
                      {lesson.exercises.map((x) => (
                        <li key={x.id} className="flex items-center gap-2 rounded-md bg-paper px-2 py-1 text-xs text-ink dark:bg-gray-900 dark:text-gray-100">
                          <span className="min-w-0 flex-1 truncate">{x.title}</span>
                          <span className="whitespace-nowrap text-ink-3 dark:text-gray-400">{words(x.type)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {state.kind === "error" && <Banner tone="danger">{state.message}</Banner>}
      {needsTick && (
        <label className="flex min-h-11 items-center gap-3 rounded-card border border-line bg-white px-4 py-2 text-sm text-ink dark:border-gray-700 dark:bg-gray-800 dark:text-white">
          <input type="checkbox" checked={allowOverlap} onChange={(e) => setAllowOverlap(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--role,#0E7C86)]" />
          <span>{tickLabel}</span>
        </label>
      )}
      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur dark:border-gray-700 dark:bg-gray-800/95 sm:mx-0 sm:rounded-card sm:border">
        <p className="min-w-0 flex-1 text-[13px] text-ink-2 dark:text-gray-300" role="status">
          {chosen.length === 0 ? "No students picked yet." : `${chosen.length} student${chosen.length === 1 ? "" : "s"} · ${minutes} minutes`}
        </p>
        <button type="submit" disabled={state.kind === "saving" || overCapacity || chosen.length === 0} className={primaryButton}>
          {state.kind === "saving" ? "Creating…" : "Create session and plans"}
        </button>
      </div>
    </form>
  );
}
