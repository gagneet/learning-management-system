"use client";
// @featuretrace:homework-assign — AUD-ui-1: the assign form: tick students (or a whole group), add exercises in order, due day, note; one POST.
// Layer: frontend
// Data flow: props (server, centre-scoped) → state → POST /api/v1/homework → FormMessage (done or the route's error)
// Related: app/dashboard/tutor/homework/new/page.tsx, app/api/v1/homework/route.ts, lib/homework.ts
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { FormSection, SaveBar, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";
import { FormMessage } from "@/components/ui/Banner";
import { HOMEWORK_MAX_EXERCISES, HOMEWORK_NOTE_MAX } from "@/lib/homework";

type Option = { id: string; name: string };
type Group = { id: string; label: string; studentIds: string[] };
type ExerciseOption = { id: string; title: string; lesson: string };

const iconButton =
  "inline-flex h-11 w-11 items-center justify-center rounded-[10px] border border-line text-ink-2 hover:border-ink-3 disabled:opacity-40 dark:border-gray-600 dark:text-gray-200";

export default function AssignHomeworkForm({
  students, groups, exercises, todayKey, defaultDue, initialStudentIds,
}: {
  students: Option[];
  groups: Group[];
  exercises: ExerciseOption[];
  todayKey: string;
  defaultDue: string;
  initialStudentIds: string[];
}) {
  const [picked, setPicked] = useState<Set<string>>(new Set(initialStudentIds));
  const [chosen, setChosen] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  const [due, setDue] = useState(defaultDue);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const byId = new Map(exercises.map((e) => [e.id, e]));
  const q = filter.trim().toLowerCase();
  const matches = q ? exercises.filter((e) => !chosen.includes(e.id) && `${e.title} ${e.lesson}`.toLowerCase().includes(q)).slice(0, 20) : [];

  const toggle = (id: string) => setPicked((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const addGroup = (id: string) => {
    const g = groups.find((x) => x.id === id);
    if (g) setPicked((s) => new Set([...s, ...g.studentIds]));
  };
  const move = (i: number, by: number) => setChosen((c) => { const n = [...c]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setDone("");
    if (picked.size === 0) return setError("Pick at least one student.");
    if (chosen.length === 0) return setError("Pick at least one exercise.");
    setBusy(true);
    try {
      const res = await fetch("/api/v1/homework", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds: [...picked], exerciseIds: chosen, dueDate: due, notes }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string; data?: { count: number } };
      if (!res.ok) return setError(json.error ?? "Couldn't set the homework. Try again.");
      const n = json.data?.count ?? picked.size;
      setDone(`Homework set for ${n} student${n === 1 ? "" : "s"}. They've been told.`);
      setPicked(new Set()); setChosen([]); setNotes("");
    } catch {
      setError("Couldn't set the homework. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <FormSection title="Students" description="Your students. Pick a group to tick everyone booked into that session.">
        {groups.length > 0 && (
          <div>
            <label htmlFor="hw-group" className={labelClass}>Add a group</label>
            <select id="hw-group" className={`${inputClass} mt-1`} value="" onChange={(e) => addGroup(e.target.value)}>
              <option value="">Choose a session…</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.label} ({g.studentIds.length})</option>)}
            </select>
          </div>
        )}
        {students.length === 0 ? (
          <p className="text-sm text-ink-2 dark:text-gray-300">You have no students yet. Students appear here once they are booked into one of your sessions or courses.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {students.map((s) => (
              <li key={s.id}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[10px] px-2 text-sm text-ink hover:bg-paper dark:text-white dark:hover:bg-gray-700">
                  <input type="checkbox" className="h-5 w-5" checked={picked.has(s.id)} onChange={() => toggle(s.id)} />
                  {s.name}
                </label>
              </li>
            ))}
          </ul>
        )}
      </FormSection>

      <FormSection title="Exercises" description={`Up to ${HOMEWORK_MAX_EXERCISES}, in the order the student does them.`}>
        <div>
          <label htmlFor="hw-filter" className={labelClass}>Find an exercise</label>
          <input id="hw-filter" type="search" className={`${inputClass} mt-1`} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Type part of a title or lesson" autoComplete="off" />
        </div>
        {q && (
          matches.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">No exercise matches “{filter.trim()}”.</p>
          ) : (
            <ul className="flex flex-col gap-1" aria-label="Matching exercises">
              {matches.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    disabled={chosen.length >= HOMEWORK_MAX_EXERCISES}
                    onClick={() => setChosen((c) => [...c, e.id])}
                    className="flex min-h-11 w-full flex-col items-start justify-center rounded-[10px] px-3 text-left text-sm hover:bg-paper disabled:opacity-50 dark:hover:bg-gray-700"
                  >
                    <span className="font-medium text-ink dark:text-white">Add {e.title}</span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">{e.lesson}</span>
                  </button>
                </li>
              ))}
            </ul>
          )
        )}
        {chosen.length > 0 && (
          <ol className="flex flex-col gap-2" aria-label="Chosen exercises, in order">
            {chosen.map((id, i) => (
              <li key={id} className="flex items-center gap-2 rounded-[10px] border border-line px-3 py-1 dark:border-gray-600">
                <span className="w-6 font-mono text-xs text-ink-2 dark:text-gray-300">{i + 1}.</span>
                <span className="min-w-0 flex-1 text-sm text-ink dark:text-white">
                  {byId.get(id)?.title}
                  <span className="block text-xs text-ink-2 dark:text-gray-300">{byId.get(id)?.lesson}</span>
                </span>
                <button type="button" className={iconButton} onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${byId.get(id)?.title} up`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className={iconButton} onClick={() => move(i, 1)} disabled={i === chosen.length - 1} aria-label={`Move ${byId.get(id)?.title} down`}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className={iconButton} onClick={() => setChosen((c) => c.filter((x) => x !== id))} aria-label={`Remove ${byId.get(id)?.title}`}><X className="h-4 w-4" aria-hidden="true" /></button>
              </li>
            ))}
          </ol>
        )}
      </FormSection>

      <FormSection title="Due and note">
        <div>
          <label htmlFor="hw-due" className={labelClass}>Due by the end of</label>
          <input id="hw-due" type="date" required min={todayKey} className={`${inputClass} mt-1`} value={due} onChange={(e) => setDue(e.target.value)} />
        </div>
        <div>
          <label htmlFor="hw-notes" className={labelClass}>Note for the student (optional)</label>
          <textarea id="hw-notes" rows={3} maxLength={HOMEWORK_NOTE_MAX} className={`${inputClass} mt-1`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
      </FormSection>

      <FormMessage>{error}</FormMessage>
      <FormMessage tone="done">{done}</FormMessage>
      <SaveBar status={`${picked.size} student${picked.size === 1 ? "" : "s"} · ${chosen.length} exercise${chosen.length === 1 ? "" : "s"}`}>
        <button type="submit" className={primaryButton} disabled={busy}>{busy ? "Setting…" : "Assign homework"}</button>
        <Link href="/dashboard/tutor/homework" className={secondaryButton}>Back to Homework</Link>
      </SaveBar>
    </form>
  );
}
