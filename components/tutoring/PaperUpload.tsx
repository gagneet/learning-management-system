"use client";
// @featuretrace:tutoring-paper — Take or choose a photo of paper work and send it (by enrolment, or by the printed tag).
// Layer: frontend
// Data flow: camera/file input → POST /api/academic/paper-work (multipart) → router.refresh (centre-scoped)
// Related: app/api/academic/paper-work/route.ts
//          components/tutoring/StudentWorkspace.tsx
//          components/tutoring/TutorConsole.tsx
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

interface Props {
  /** Known student (console focus, student workspace). Omit to ask for the tag printed on the sheet. */
  enrollmentId?: string;
  planItemId?: string;
  label?: string;
  /** Larger touch targets and simpler words for students. */
  forStudent?: boolean;
}

export default function PaperUpload({ enrollmentId, planItemId, label = "Add a photo of the work", forStudent = false }: Props) {
  const router = useRouter();
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    if (!(fd.get("file") instanceof File) || (fd.get("file") as File).size === 0) {
      setError(forStudent ? "Take or choose a photo first." : "Choose a photo or PDF first.");
      return;
    }
    if (enrollmentId) fd.set("enrollmentId", enrollmentId);
    if (planItemId) fd.set("planItemId", planItemId);
    setState("sending");
    setError(null);
    const res = await fetch("/api/academic/paper-work", { method: "POST", body: fd });
    if (!res.ok) {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "That didn't upload. Please try again.");
      setState("idle");
      return;
    }
    form.reset();
    setState("sent");
    router.refresh();
  }

  const big = forStudent ? "min-h-[48px] px-5 py-3 text-lg" : "px-3 py-2 text-sm";
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      {!enrollmentId && (
        <div>
          <label htmlFor={`${id}-tag`} className="block text-sm font-medium text-gray-800 dark:text-gray-200">
            Code from the sheet (scan the QR or type it)
          </label>
          <input
            id={`${id}-tag`}
            name="tag"
            required
            autoComplete="off"
            placeholder="AE-…"
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-mono dark:border-gray-600 dark:bg-gray-900 dark:text-white"
          />
        </div>
      )}
      <label htmlFor={`${id}-file`} className="block text-sm font-medium text-gray-800 dark:text-gray-200">
        {label}
      </label>
      <input
        id={`${id}-file`}
        name="file"
        type="file"
        accept="image/jpeg,image/png,image/webp,application/pdf"
        capture="environment"
        className="block w-full text-sm text-gray-800 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:font-semibold file:text-blue-800 dark:text-gray-200 dark:file:bg-blue-900/40 dark:file:text-blue-100"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className={`${big} rounded-lg bg-blue-600 font-semibold text-white hover:bg-blue-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 disabled:opacity-50`}
      >
        {state === "sending" ? "Sending…" : forStudent ? "📷 Send my photo" : "Upload"}
      </button>
      <p role="status" className="text-sm text-gray-700 dark:text-gray-200">
        {state === "sent" ? (forStudent ? "Sent! Your tutor can see it now." : "Uploaded.") : ""}
      </p>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    </form>
  );
}
