"use client";
// @featuretrace:admin-screens — R2-12: Publish / Move to draft on a course row; the server's reason shows when it refuses.
// Layer: frontend
// Data flow: click → PATCH /api/v1/courses/[id] { status } → refresh, or the refusal in words (centre-scoped)
// Related: app/api/v1/courses/[id]/route.ts, app/admin/courses/page.tsx, lib/admin/course-publish.ts
import { useState } from "react";
import { useRouter } from "next/navigation";

export function CourseStatusButton({ id, title, status }: { id: string; title: string; status: "DRAFT" | "PUBLISHED" | "ARCHIVED" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = status === "PUBLISHED" ? "DRAFT" : "PUBLISHED";

  const change = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/courses/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }) });
    setBusy(false);
    if (res.ok) router.refresh();
    else setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Could not change the course.");
  };

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={change}
        disabled={busy}
        aria-label={`${next === "PUBLISHED" ? "Publish" : "Move to draft"}: ${title}`}
        className="min-h-11 text-[13px] font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline disabled:opacity-50 dark:text-blue-300"
      >
        {next === "PUBLISHED" ? "Publish" : "Move to draft"}
      </button>
      {error && (
        <span role="alert" className="max-w-[28ch] text-right text-xs text-[#9B2A20] dark:text-red-300">
          {error}
        </span>
      )}
    </span>
  );
}
