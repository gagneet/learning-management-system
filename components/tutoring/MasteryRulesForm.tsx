"use client";
// @featuretrace:mastery-rules — Pass mark and time factor: the organisation's band (super admin), a centre's value, or one student's (blank = the level above).
// Layer: frontend
// Data flow: this form → PUT /api/academic/platform-settings/mastery-rules (global), /api/academic/centre-settings/mastery-rules or /api/academic/students/[id]/mastery-rules (centre-scoped)
// Related: app/admin/settings/page.tsx, app/dashboard/tutor/students/[studentId]/page.tsx, lib/tutoring/mastery-rules.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import type { Bands, MasteryRules, RuleKey } from "@/lib/tutoring/mastery-rules";
import { centreQuery } from "@/lib/tenancy";

const KEYS: RuleKey[] = ["passMark", "timeFactor"];
const LABEL: Record<RuleKey, string> = { passMark: "Pass mark (%)", timeFactor: "Time allowed (× planned)" };
const STEP: Record<RuleKey, number> = { passMark: 1, timeFactor: 0.1 };
const show = (k: RuleKey, v: number) => (k === "passMark" ? `${v}%` : `${v}×`);
const num = (s: string) => (s === "" ? null : Number(s));

type Props =
  | { scope: "organisation"; initial: Bands }
  | { scope: "centre"; initial: Partial<MasteryRules>; band: Bands; standard: MasteryRules; centreId?: string }
  | { scope: "student"; studentId: string; initial: Partial<MasteryRules>; band: Bands; standard: MasteryRules };

export default function MasteryRulesForm(props: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const [org, setOrg] = useState(() =>
    props.scope === "organisation"
      ? Object.fromEntries(KEYS.flatMap((k) => [[`${k}.min`, String(props.initial[k].min)], [`${k}.max`, String(props.initial[k].max)]]))
      : {},
  );
  const [values, setValues] = useState<Record<RuleKey, string>>(() =>
    props.scope === "organisation"
      ? { passMark: "", timeFactor: "" }
      : { passMark: String(props.initial.passMark ?? ""), timeFactor: String(props.initial.timeFactor ?? "") },
  );

  const url =
    props.scope === "organisation"
      ? "/api/academic/platform-settings/mastery-rules"
      : props.scope === "centre"
        ? `/api/academic/centre-settings/mastery-rules${centreQuery(props.centreId)}`
        : `/api/academic/students/${props.studentId}/mastery-rules`;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const body =
      props.scope === "organisation"
        ? Object.fromEntries(KEYS.map((k) => [k, { min: num(org[`${k}.min`]), max: num(org[`${k}.max`]) }]))
        : Object.fromEntries(KEYS.map((k) => [k, num(values[k])]));
    const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setStatus({ kind: "error", message: json.error ?? "Could not save" });
      return;
    }
    setStatus({ kind: "saved", message: "Saved." });
    router.refresh();
  }

  const intro =
    props.scope === "organisation"
      ? "The minimum is the standard every centre starts with. A centre may go up to 20% below it, and no centre or tutor above the maximum."
      : props.scope === "centre"
        ? "The wrap-up suggests Advance when a student scores at least the pass mark and finishes computer work within the time allowed. Leave a box blank to use the platform standard shown in it."
        : "For this student only, for example extra time as an adjustment. Up to 50% either side of the centre's value. Leave a box blank to use the centre's.";

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="text-[13px] text-ink-2 dark:text-gray-300">{intro}</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {props.scope === "organisation"
          ? KEYS.flatMap((k) =>
              (["min", "max"] as const).map((m) => (
                <label key={`${k}.${m}`} className={labelClass}>
                  {LABEL[k]}, {m === "min" ? "minimum" : "maximum"}
                  <input
                    type="number"
                    required
                    step={STEP[k]}
                    value={org[`${k}.${m}`]}
                    onChange={(e) => setOrg((v) => ({ ...v, [`${k}.${m}`]: e.target.value }))}
                    className={`${inputClass} mt-1`}
                  />
                </label>
              )),
            )
          : KEYS.map((k) => (
              <label key={k} className={labelClass}>
                {LABEL[k]}
                <input
                  type="number"
                  min={props.band[k].min}
                  max={props.band[k].max}
                  step={STEP[k]}
                  value={values[k]}
                  placeholder={`${props.scope === "centre" ? "Platform" : "Centre"}: ${show(k, props.standard[k])}`}
                  onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                  className={`${inputClass} mt-1`}
                />
                <span className="mt-1 block text-xs font-normal text-ink-2 dark:text-gray-300">
                  {show(k, props.band[k].min)} to {show(k, props.band[k].max)}
                </span>
              </label>
            ))}
      </div>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save"}
        </button>
      </SaveBar>
    </form>
  );
}
