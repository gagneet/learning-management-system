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
import { SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import { centreQuery } from "@/lib/tenancy";

interface Props {
  initial: TutoringSettings;
  ceiling: number;
  /** OPS-12: the centre a super admin picked on Centre Settings; unset = the session's centre. */
  centreId?: string;
}

interface SaveResponse {
  error?: string;
  warningText?: string[];
}

export default function TutoringSettingsForm({ initial, ceiling, centreId }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<TutoringSettings>(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });

  const set = (key: keyof TutoringSettings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: Number(e.target.value) }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings${centreQuery(centreId)}`, {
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
    <form onSubmit={onSubmit} className="flex flex-col gap-4" aria-describedby="settings-help">
      <p id="settings-help" className="text-[13px] text-ink-2 dark:text-gray-300">
        Group sizes apply to every new session and class. A session can override the default up to the maximum.
        The platform limit is {ceiling} students.
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className={labelClass}>
          Default group size
          <input type="number" min={1} max={values.maxGroupSize} required value={values.defaultGroupSize} onChange={set("defaultGroupSize")} className={`${inputClass} mt-1`} />
        </label>
        <label className={labelClass}>
          Maximum group size
          <input type="number" min={1} max={ceiling} required value={values.maxGroupSize} onChange={set("maxGroupSize")} className={`${inputClass} mt-1`} />
        </label>
        <label className={labelClass}>
          Lesson length (minutes)
          <input type="number" min={15} max={240} step={5} required value={values.lessonMinutes} onChange={set("lessonMinutes")} className={`${inputClass} mt-1`} />
        </label>
      </div>

      <GroupSizeWarning size={Math.max(values.defaultGroupSize, values.maxGroupSize)} />

      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save settings"}
        </button>
      </SaveBar>
    </form>
  );
}
