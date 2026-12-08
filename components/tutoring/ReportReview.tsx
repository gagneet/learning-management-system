"use client";
// @featuretrace:session-report — WF-3f: the reviewer edits the family note and releases the report.
// Layer: frontend
// Data flow: supervisor reports page → PATCH /api/academic/session-reports/[id] → router.refresh (centre-scoped)
// Related: app/api/academic/session-reports/[id]/route.ts
//          app/dashboard/supervisor/reports/page.tsx
// Tests: tests/api/session-report.test.ts
import { useState } from "react";
import { useRouter } from "next/navigation";

const BTN =
  "inline-flex h-10 items-center justify-center rounded-[10px] px-4 text-sm font-medium focus:outline-none focus-visible:ring-[3px] focus-visible:ring-role-tutor/40 disabled:opacity-50 [@media(pointer:coarse)]:h-11";

export default function ReportReview({ id, initialNote, studentName, max }: { id: string; initialNote: string | null; studentName: string; max: number }) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function save(release: boolean): Promise<void> {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/academic/session-reports/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ familyNote: note, ...(release && { release: true }) }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      setMessage(res.ok ? { ok: true, text: release ? "Sent to the family." : "Note saved." } : { ok: false, text: json.error ?? "That didn't work" });
      if (res.ok) router.refresh();
    } catch {
      setMessage({ ok: false, text: "No connection. Check the network and try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={`note-${id}`} className="text-[13px] font-medium text-ink dark:text-white">
        Note for {studentName}&apos;s family
      </label>
      <textarea
        id={`note-${id}`}
        value={note}
        maxLength={max}
        rows={3}
        onChange={(e) => setNote(e.target.value)}
        className="rounded-[10px] border border-line-hover px-3 py-2.5 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white"
      />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={busy} onClick={() => save(false)} className={`${BTN} border border-line-hover bg-white text-ink hover:bg-subtle dark:border-gray-600 dark:bg-gray-900 dark:text-white`}>
          Save note
        </button>
        <button type="button" disabled={busy} onClick={() => save(true)} className={`${BTN} bg-role-tutor text-white hover:bg-[#2A58A6]`}>
          Send to family
        </button>
        {message && (
          <p role={message.ok ? "status" : "alert"} className={`text-sm ${message.ok ? "text-[#276B43] dark:text-green-300" : "text-[#9B2A20] dark:text-red-300"}`}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}
