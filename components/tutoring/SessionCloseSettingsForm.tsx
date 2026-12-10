"use client";
// @featuretrace:session-close-settings — Reopen window and wrap-up expiry: the organisation's values (super admin) or this centre's own (blank = the organisation's).
// Layer: frontend
// Data flow: this form → PUT /api/academic/platform-settings/session-close (organisation, global) or /api/academic/centre-settings/session-close (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/tutoring/close-settings.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import type { CLOSE_LIMITS, CloseKey, CloseSettings } from "@/lib/tutoring/close-settings";
import { centreQuery } from "@/lib/tenancy";

const LABEL: Record<CloseKey, string> = { reopenMinutes: "Reopen window (minutes)", wrapUpDays: "Wrap-up open for (days)" };
const KEYS: CloseKey[] = ["reopenMinutes", "wrapUpDays"];

/** `limits`: CLOSE_LIMITS, passed in because lib/tutoring/close-settings also reads the database. */
type Props = { limits: typeof CLOSE_LIMITS } & (
  | { scope: "organisation"; initial: CloseSettings }
  | { scope: "centre"; initial: Partial<CloseSettings>; organisation: CloseSettings; centreId?: string }
);

export default function SessionCloseSettingsForm(props: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Record<CloseKey, string>>(() => ({
    reopenMinutes: String(props.initial.reopenMinutes ?? ""),
    wrapUpDays: String(props.initial.wrapUpDays ?? ""),
  }));
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const centre = props.scope === "centre";
  const max = (k: CloseKey) => (props.scope === "centre" ? props.organisation[k] : props.limits[k].max);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const body = Object.fromEntries(KEYS.map((k) => [k, values[k] === "" ? null : Number(values[k])]));
    const res = await fetch(`/api/academic/${centre ? "centre-settings" : "platform-settings"}/session-close${props.scope === "centre" ? centreQuery(props.centreId) : ""}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save settings" });
      return;
    }
    setStatus({ kind: "saved", message: centre ? "Centre values saved." : "Organisation values saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="text-[13px] text-ink-2 dark:text-gray-300">
        {centre
          ? "A tutor can reopen a session they ended for a few minutes, and complete its wrap-up for some days. Leave a box blank to use the platform value shown in it; this centre can shorten it but not lengthen it."
          : "Defaults for every centre. A centre admin or supervisor can shorten them for their centre."}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {KEYS.map((k) => (
          <label key={k} className={labelClass}>
            {LABEL[k]}
            <input
              type="number"
              min={props.limits[k].min}
              max={max(k)}
              step={1}
              required={!centre}
              value={values[k]}
              placeholder={props.scope === "centre" ? `Platform: ${props.organisation[k]}` : undefined}
              onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
              className={`${inputClass} mt-1`}
            />
            <span className="mt-1 block text-xs font-normal text-ink-2 dark:text-gray-300">
              {props.limits[k].min} to {max(k)} {props.limits[k].unit}
            </span>
          </label>
        ))}
      </div>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : centre ? "Save centre values" : "Save organisation values"}
        </button>
      </SaveBar>
    </form>
  );
}
