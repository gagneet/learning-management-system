"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CatchUpStatus } from "@prisma/client";
import { allowedCatchUpMoves, catchUpResources, type CatchUpResource } from "./transitions";

const LABEL: Record<CatchUpStatus, string> = {
  PENDING: "Mark pending",
  IN_PROGRESS: "Start working",
  COMPLETED: "Mark completed",
  OVERDUE: "Mark overdue",
};

interface Props {
  id: string;
  status: CatchUpStatus;
  isStaff: boolean;
  notes: string | null;
  resources: unknown;
}

const input =
  "w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-gray-900 dark:text-white";

export default function CatchUpControls({ id, status, isStaff, notes, resources }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState(notes ?? "");
  const [items, setItems] = useState<CatchUpResource[]>(catchUpResources(resources));

  async function patch(body: object) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/catchups/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Update failed");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusy(false);
    }
  }

  const moves = allowedCatchUpMoves(status, isStaff);
  const setItem = (i: number, field: "title" | "url", value: string) =>
    setItems((prev) => prev.map((r, j) => (j === i ? { ...r, [field]: value } : r)));

  return (
    <section className="bg-white dark:bg-gray-800 rounded-xl shadow p-6 space-y-6">
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300 px-4 py-2">
          {error}
        </p>
      )}
      {moves.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {moves.map((m) => (
            <button
              key={m}
              disabled={busy}
              onClick={() => patch({ status: m })}
              className={`px-4 py-2 rounded-lg font-medium text-white disabled:opacity-50 ${
                m === "COMPLETED" ? "bg-green-600 hover:bg-green-700" : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {status === "COMPLETED" && m === "IN_PROGRESS" ? "Reopen" : LABEL[m]}
            </button>
          ))}
        </div>
      )}

      {isStaff && (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            patch({ notes: notesDraft, resources: items.filter((r) => r.url?.trim()) });
          }}
        >
          <div>
            <label htmlFor="catchup-notes" className="block font-semibold text-gray-900 dark:text-white mb-1">
              Notes for the student
            </label>
            <textarea id="catchup-notes" rows={4} maxLength={2000} className={input} value={notesDraft} onChange={(e) => setNotesDraft(e.target.value)} />
          </div>
          <fieldset className="space-y-2">
            <legend className="font-semibold text-gray-900 dark:text-white mb-1">Resources</legend>
            {items.map((r, i) => (
              <div key={i} className="flex flex-col sm:flex-row gap-2">
                <input aria-label={`Resource ${i + 1} title`} placeholder="Title" className={input} value={r.title ?? ""} onChange={(e) => setItem(i, "title", e.target.value)} />
                <input aria-label={`Resource ${i + 1} URL`} placeholder="https://…" type="url" className={input} value={r.url ?? ""} onChange={(e) => setItem(i, "url", e.target.value)} />
                <button type="button" onClick={() => setItems((prev) => prev.filter((_, j) => j !== i))} className="px-3 py-2 text-red-600 hover:underline" aria-label={`Remove resource ${i + 1}`}>
                  Remove
                </button>
              </div>
            ))}
            {items.length < 20 && (
              <button type="button" onClick={() => setItems((prev) => [...prev, { title: "", url: "" }])} className="text-blue-600 dark:text-blue-400 hover:underline text-sm">
                + Add resource
              </button>
            )}
          </fieldset>
          <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-gray-900 dark:bg-gray-200 text-white dark:text-gray-900 font-medium disabled:opacity-50">
            {busy ? "Saving…" : "Save notes & resources"}
          </button>
        </form>
      )}
    </section>
  );
}
