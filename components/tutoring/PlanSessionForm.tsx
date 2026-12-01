"use client";
// @featuretrace:tutoring-plan — Tutor's "plan a session" form: when, how long, where, which students and which subject each.
// Layer: frontend
// Data flow: this form → POST /api/academic/sessions/manage (startLocal in centre time) → session plan page (centre-scoped)
// Related: app/api/academic/sessions/manage/route.ts
//          app/dashboard/tutor/planner/page.tsx
//          components/tutoring/GroupSizeWarning.tsx
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import GroupSizeWarning from "@/components/tutoring/GroupSizeWarning";

export interface PlannerStudent {
  id: string;
  name: string;
  /** Subjects the student is placed in, with the staff level label, e.g. "8.3 · Year 3". */
  placements: { subject: string; level: string }[];
}

interface Props {
  students: PlannerStudent[];
  defaultGroupSize: number;
  maxGroupSize: number;
  lessonMinutes: number;
  timezone: string;
}

const field =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
const label = "block text-sm font-medium text-gray-700 dark:text-gray-300";
const SUBJECT_NAMES: Record<string, string> = {
  ENGLISH: "English",
  MATHEMATICS: "Maths",
  SCIENCE: "Science",
  STEM: "STEM",
  READING: "Reading",
  WRITING: "Writing",
};

export default function PlanSessionForm({ students, defaultGroupSize, maxGroupSize, lessonMinutes, timezone }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [startLocal, setStartLocal] = useState("");
  const [minutes, setMinutes] = useState(lessonMinutes);
  const [mode, setMode] = useState<"PHYSICAL" | "ONLINE" | "HYBRID">("PHYSICAL");
  const [meetingLink, setMeetingLink] = useState("");
  const [location, setLocation] = useState("");
  const [groupSize, setGroupSize] = useState(defaultGroupSize);
  const [picked, setPicked] = useState<Record<string, string>>({}); // studentId → subject ("" = automatic)
  const [state, setState] = useState<{ kind: "idle" | "saving" | "error"; message?: string }>({ kind: "idle" });

  const chosen = Object.keys(picked);
  const overCapacity = chosen.length > groupSize;

  const toggle = (id: string): void =>
    setPicked((p) => {
      const next = { ...p };
      if (id in next) delete next[id];
      else next[id] = "";
      return next;
    });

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
        studentEnrollments: chosen.map((studentId) => ({ studentId, subject: picked[studentId] || null })),
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!res.ok || !data.id) {
      setState({ kind: "error", message: data.error ?? "Could not create the session" });
      return;
    }
    router.push(`/dashboard/tutor/sessions/${data.id}`);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-2xl bg-white p-6 shadow dark:bg-gray-800" aria-label="Plan a session">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">
          <label htmlFor="ps-title" className={label}>Session name</label>
          <input id="ps-title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={field} placeholder="Tuesday 4pm Maths" />
        </div>
        <div>
          <label htmlFor="ps-start" className={label}>Starts ({timezone})</label>
          <input id="ps-start" type="datetime-local" required value={startLocal} onChange={(e) => setStartLocal(e.target.value)} className={field} />
        </div>
        <div>
          <label htmlFor="ps-minutes" className={label}>Length (minutes)</label>
          <input id="ps-minutes" type="number" min={15} max={240} step={5} required value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={field} />
        </div>
        <div>
          <label htmlFor="ps-mode" className={label}>Where</label>
          <select id="ps-mode" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className={field}>
            <option value="PHYSICAL">In the centre</option>
            <option value="ONLINE">Online (Teams/Zoom)</option>
            <option value="HYBRID">Both</option>
          </select>
        </div>
        {mode !== "PHYSICAL" ? (
          <div>
            <label htmlFor="ps-link" className={label}>Meeting link</label>
            <input id="ps-link" type="url" required value={meetingLink} onChange={(e) => setMeetingLink(e.target.value)} className={field} placeholder="https://teams.microsoft.com/…" />
          </div>
        ) : (
          <div>
            <label htmlFor="ps-room" className={label}>Room (optional)</label>
            <input id="ps-room" value={location} onChange={(e) => setLocation(e.target.value)} className={field} />
          </div>
        )}
        <div>
          <label htmlFor="ps-size" className={label}>Group size</label>
          <input id="ps-size" type="number" min={1} max={maxGroupSize} required value={groupSize} onChange={(e) => setGroupSize(Number(e.target.value))} className={field} />
          <GroupSizeWarning size={Math.max(groupSize, chosen.length)} />
        </div>
      </div>

      <fieldset>
        <legend className={label}>
          Students ({chosen.length} of {groupSize})
        </legend>
        {overCapacity && (
          <p role="alert" className="mt-1 text-sm text-red-600 dark:text-red-400">
            More students than the group size. Raise the group size or remove a student.
          </p>
        )}
        <ul className="mt-2 divide-y divide-gray-100 rounded-lg border border-gray-200 dark:divide-gray-700 dark:border-gray-700">
          {students.map((s) => {
            const on = s.id in picked;
            return (
              <li key={s.id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <input id={`st-${s.id}`} type="checkbox" checked={on} onChange={() => toggle(s.id)} className="h-4 w-4" />
                <label htmlFor={`st-${s.id}`} className="min-w-40 flex-1 text-gray-900 dark:text-white">
                  {s.name}
                  <span className="ml-2 text-xs text-gray-500 dark:text-gray-400">
                    {s.placements.length ? s.placements.map((p) => `${SUBJECT_NAMES[p.subject] ?? p.subject} ${p.level}`).join(" · ") : "Not placed yet"}
                  </span>
                </label>
                {on && s.placements.length > 1 && (
                  <select
                    aria-label={`Subject for ${s.name}`}
                    value={picked[s.id]}
                    onChange={(e) => setPicked((p) => ({ ...p, [s.id]: e.target.value }))}
                    className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  >
                    <option value="">Most recent subject</option>
                    {s.placements.map((p) => (
                      <option key={p.subject} value={p.subject}>{SUBJECT_NAMES[p.subject] ?? p.subject}</option>
                    ))}
                  </select>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <p className="text-sm text-gray-600 dark:text-gray-400">
        Each student gets their own plan from their current level: computer practice, time with you, and written work.
        Your one-to-one times are staggered so you teach one student at a time. You can adjust every plan afterwards.
      </p>

      {state.kind === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.message}</p>
      )}
      <button
        type="submit"
        disabled={state.kind === "saving" || overCapacity || chosen.length === 0}
        className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {state.kind === "saving" ? "Creating…" : "Create session and plans"}
      </button>
    </form>
  );
}
