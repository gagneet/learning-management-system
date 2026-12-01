"use client";
// @featuretrace:tutoring-capacity — Admin form for centre group size and lesson length.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings → Center.settings.tutoring (centre-scoped)
// Related: app/admin/settings/page.tsx
//          app/api/academic/centre-settings/route.ts
//          components/tutoring/GroupSizeWarning.tsx
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import GroupSizeWarning from "@/components/tutoring/GroupSizeWarning";
import type { TutoringSettings } from "@/lib/tutoring/capacity";

interface Props {
  initial: TutoringSettings;
  ceiling: number;
}

interface SaveResponse {
  error?: string;
  warningText?: string[];
}

const field =
  "mt-1 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

export default function TutoringSettingsForm({ initial, ceiling }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<TutoringSettings>(initial);
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "saved" | "error"; message?: string }>({ kind: "idle" });

  const set = (key: keyof TutoringSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: Number(e.target.value) }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch("/api/academic/centre-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = (await res.json()) as SaveResponse;
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: "Settings saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6" aria-describedby="settings-help">
      <p id="settings-help" className="text-sm text-gray-600 dark:text-gray-400">
        Group sizes apply to every new session and class. A session can override the default up to the maximum.
        The platform limit is {ceiling} students.
      </p>

      <div className="grid gap-6 sm:grid-cols-3">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Default group size
          <input type="number" min={1} max={values.maxGroupSize} required value={values.defaultGroupSize} onChange={set("defaultGroupSize")} className={field} />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Maximum group size
          <input type="number" min={1} max={ceiling} required value={values.maxGroupSize} onChange={set("maxGroupSize")} className={field} />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Lesson length (minutes)
          <input type="number" min={15} max={240} step={5} required value={values.lessonMinutes} onChange={set("lessonMinutes")} className={field} />
        </label>
      </div>

      <GroupSizeWarning size={Math.max(values.defaultGroupSize, values.maxGroupSize)} />

      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={status.kind === "saving"}
          className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {status.kind === "saving" ? "Saving…" : "Save settings"}
        </button>
        {status.message && (
          <p role={status.kind === "error" ? "alert" : "status"} className={status.kind === "error" ? "text-red-600" : "text-green-700 dark:text-green-400"}>
            {status.message}
          </p>
        )}
      </div>
    </form>
  );
}
