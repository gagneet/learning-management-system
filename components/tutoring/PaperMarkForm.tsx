"use client";
// @featuretrace:tutoring-paper — Staff mark one piece of paper work (score / out of / feedback) next to the photo.
// Layer: frontend
// Data flow: form → PATCH /api/academic/paper-work/[id] → router.refresh (centre-scoped)
// Related: app/api/academic/paper-work/[id]/route.ts
//          components/tutoring/TutorConsole.tsx
//          app/dashboard/tutor/marking/page.tsx
// @featuretrace:centre-time — Upload time on the centre's clock (ConsoleSession.timeZone).
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatInZone } from "@/lib/academic/timezone";

export interface PaperView {
  id: string;
  mimeType: string;
  createdAt: string;
  studentName?: string;
  itemTitle: string | null;
  score: number | null;
  maxScore: number | null;
  feedback: string | null;
  /** WF-11: the centre has an assessor, who marks paper; the tutor sees the photo and a note, not the form. */
  assessorMarks?: boolean;
}

/** `timeZone`: the centre's (ConsoleSession.timeZone), so the upload time reads on the centre's clock. */
export default function PaperMarkForm({ paper, timeZone }: { paper: PaperView; timeZone: string }) {
  const router = useRouter();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const src = `/api/academic/paper-work/${paper.id}/file`;
  const title = [paper.studentName, paper.itemTitle ?? "Paper work"].filter(Boolean).join(" — ");

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/academic/paper-work/${paper.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score: Number(fd.get("score")), maxScore: Number(fd.get("maxScore")), feedback: String(fd.get("feedback") ?? "") }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save the mark");
      return;
    }
    router.refresh();
  }

  return (
    <article data-testid="paper-work" className="grid gap-3 rounded-lg border border-gray-200 bg-white p-3 sm:grid-cols-[160px_1fr] dark:border-gray-700 dark:bg-gray-800">
      <a href={src} target="_blank" rel="noopener noreferrer" className="block">
        {paper.mimeType === "application/pdf" ? (
          <span className="flex h-32 items-center justify-center rounded bg-gray-100 text-sm font-semibold text-gray-800 dark:bg-gray-700 dark:text-gray-100">
            📄 Open PDF
          </span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- private, authorised route; next/image can't forward the session
          <img src={src} alt={`Photo of ${title}`} className="h-32 w-full rounded object-cover" />
        )}
      </a>
      <form onSubmit={onSubmit} className="space-y-2">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">{title}</h4>
        <p className="text-xs text-gray-600 dark:text-gray-300">
          Uploaded {formatInZone(paper.createdAt, timeZone, "dateTime")}
          {paper.score !== null && ` · Marked ${paper.score}/${paper.maxScore}`}
        </p>
        {paper.assessorMarks ? (
          <p className="text-sm text-gray-700 dark:text-gray-300">{paper.score === null ? "The assessor marks paper work at your centre." : "Marked by the assessor."}</p>
        ) : (
        <>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm text-gray-800 dark:text-gray-200" htmlFor={`${id}-score`}>
            Score
            <input id={`${id}-score`} name="score" type="number" min={0} step="0.5" required defaultValue={paper.score ?? ""} className="ml-1 w-20 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
          </label>
          <label className="text-sm text-gray-800 dark:text-gray-200" htmlFor={`${id}-max`}>
            out of
            <input id={`${id}-max`} name="maxScore" type="number" min={1} step="0.5" required defaultValue={paper.maxScore ?? 10} className="ml-1 w-20 rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
          </label>
        </div>
        <label className="block text-sm text-gray-800 dark:text-gray-200" htmlFor={`${id}-fb`}>
          Feedback for the student (optional)
          <textarea id={`${id}-fb`} name="feedback" maxLength={2000} rows={2} defaultValue={paper.feedback ?? ""} className="mt-1 w-full rounded border border-gray-300 px-2 py-1 dark:border-gray-600 dark:bg-gray-900" />
        </label>
        <button type="submit" disabled={busy} className="rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-50">
          {paper.score === null ? "Save mark" : "Update mark"}
        </button>
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        </>
        )}
      </form>
    </article>
  );
}
