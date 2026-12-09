"use client";
// @featuretrace:people — R2-5a: the family forms: add a family, add a student under it, edit a person, deactivate / reactivate.
// Layer: frontend
// R2-5b: add staff, change a role (upward → sent for approval), hand over sessions and marking.
// Data flow: form → POST /api/v1/families | …/students | /api/v1/staff | PATCH /api/v1/people/[id] | POST …/handover → router (centre-scoped)
// Related: app/admin/users/families/new/page.tsx, app/admin/users/[id]/page.tsx, lib/people.ts
// Tests: tests/api/people.test.ts (routes and rules)
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { SCHOOL_YEAR_MAX, schoolYearWord } from "@/lib/people";

type Kind = "PARENT" | "STUDENT" | "STAFF";
export interface PersonValues {
  name?: string;
  email?: string;
  phone?: string | null;
  /** "YYYY-MM-DD". */
  dateOfBirth?: string | null;
  schoolYear?: number | null;
}

async function send(url: string, method: "POST" | "PATCH", body: object): Promise<{ id?: string; error?: string }> {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const json = (await res.json().catch(() => ({}))) as { data?: { id: string }; error?: string };
  return res.ok ? { id: json.data?.id } : { error: json.error ?? "That didn't save. Try again." };
}

function bodyOf(form: HTMLFormElement, kind: Kind): Record<string, unknown> {
  const f = new FormData(form);
  const text = (k: string) => String(f.get(k) ?? "");
  const out: Record<string, unknown> = { name: text("name"), email: text("email") };
  if (kind !== "STUDENT") out.phone = text("phone");
  else {
    out.dateOfBirth = text("dateOfBirth");
    out.schoolYear = text("schoolYear") === "" ? null : Number(text("schoolYear"));
  }
  return out;
}

/** The fields of a parent or a student; `values` fills them for an edit. */
function Fields({ kind, values, todayKey }: { kind: Kind; values?: PersonValues; todayKey: string }) {
  const id = useId();
  const field = (name: string, label: string, input: React.ReactNode, hint?: string) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${name}`} className={labelClass}>{label}</label>
      {input}
      {hint && <p id={`${id}-${name}-hint`} className="text-[12px] text-ink-3 dark:text-gray-400">{hint}</p>}
    </div>
  );
  return (
    <>
      {field("name", "Full name", <input id={`${id}-name`} name="name" required maxLength={120} autoComplete="off" defaultValue={values?.name} className={inputClass} />)}
      {field(
        "email",
        "Email",
        <input id={`${id}-email`} name="email" type="email" required maxLength={200} autoComplete="off" defaultValue={values?.email} aria-describedby={`${id}-email-hint`} className={inputClass} />,
        kind === "STUDENT" ? "The student's sign-in. Twins need an address each." : "Their sign-in. They set their own password from an invitation link.",
      )}
      {kind !== "STUDENT" &&
        field("phone", "Phone (optional)", <input id={`${id}-phone`} name="phone" type="tel" autoComplete="off" defaultValue={values?.phone ?? ""} className={inputClass} />)}
      {kind === "STUDENT" && (
        <>
          {field("dateOfBirth", "Date of birth", <input id={`${id}-dateOfBirth`} name="dateOfBirth" type="date" required max={todayKey} defaultValue={values?.dateOfBirth ?? ""} className={inputClass} />)}
          {field(
            "schoolYear",
            "School year (this year)",
            <select id={`${id}-schoolYear`} name="schoolYear" defaultValue={values?.schoolYear ?? ""} aria-describedby={`${id}-schoolYear-hint`} className={inputClass}>
              <option value="">Not recorded</option>
              {Array.from({ length: SCHOOL_YEAR_MAX + 1 }, (_, y) => (
                <option key={y} value={y}>{schoolYearWord(y)}</option>
              ))}
            </select>,
            "Moves up by itself each January.",
          )}
        </>
      )}
    </>
  );
}

function useSubmit(run: (form: HTMLFormElement) => Promise<{ id?: string; error?: string }>, done: (id?: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const r = await run(e.currentTarget);
    setBusy(false);
    if (r.error) setError(r.error);
    else done(r.id);
  };
  return { busy, error, onSubmit };
}

const Problem = ({ text }: { text: string | null }) =>
  text ? <p role="alert" className="text-sm text-[#B42318] dark:text-red-300">{text}</p> : null;

/** Add family: the parent first; their children are added on the family's page. */
export function NewFamilyForm({ todayKey }: { todayKey: string }) {
  const router = useRouter();
  const s = useSubmit((form) => send("/api/v1/families", "POST", bodyOf(form, "PARENT")), (id) => router.push(`/admin/users/${id}?added=family`));
  return (
    <form onSubmit={s.onSubmit} className="flex flex-col gap-4">
      <Fields kind="PARENT" todayKey={todayKey} />
      <Problem text={s.error} />
      <div><button type="submit" disabled={s.busy} className={primaryButton}>{s.busy ? "Saving…" : "Add family"}</button></div>
    </form>
  );
}

/** Add student under a parent. */
export function AddStudentForm({ parentId, todayKey }: { parentId: string; todayKey: string }) {
  const router = useRouter();
  const [key, setKey] = useState(0);
  const [added, setAdded] = useState<string | null>(null);
  const s = useSubmit(
    async (form) => {
      const body = bodyOf(form, "STUDENT");
      const r = await send(`/api/v1/families/${parentId}/students`, "POST", body);
      if (!r.error) setAdded(String(body.name));
      return r;
    },
    () => {
      setKey((k) => k + 1); // a fresh, empty form for the next child
      router.refresh();
    },
  );
  return (
    <form key={key} onSubmit={s.onSubmit} className="flex flex-col gap-4">
      <Fields kind="STUDENT" todayKey={todayKey} />
      <Problem text={s.error} />
      {added && <p role="status" className="text-sm text-need-ok dark:text-green-300">{added} added.</p>}
      <div><button type="submit" disabled={s.busy} className={primaryButton}>{s.busy ? "Saving…" : "Add student"}</button></div>
    </form>
  );
}

/** Edit a parent's or a student's details. */
export function EditPersonForm({ personId, kind, values, todayKey }: { personId: string; kind: Kind; values: PersonValues; todayKey: string }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const s = useSubmit(
    (form) => {
      setSaved(false);
      return send(`/api/v1/people/${personId}`, "PATCH", bodyOf(form, kind));
    },
    () => {
      setSaved(true);
      router.refresh();
    },
  );
  return (
    <form onSubmit={s.onSubmit} className="flex flex-col gap-4">
      <Fields kind={kind} values={values} todayKey={todayKey} />
      <Problem text={s.error} />
      {saved && <p role="status" className="text-sm text-need-ok dark:text-green-300">Saved.</p>}
      <div><button type="submit" disabled={s.busy} className={primaryButton}>{s.busy ? "Saving…" : "Save changes"}</button></div>
    </form>
  );
}

/** Deactivate (after a confirm step) or reactivate. Deactivating keeps every record. */
export function ActiveToggle({ personId, name, active }: { personId: string; name: string; active: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = async (next: boolean) => {
    setBusy(true);
    setError(null);
    const r = await send(`/api/v1/people/${personId}`, "PATCH", { active: next });
    setBusy(false);
    setConfirming(false);
    if (r.error) setError(r.error);
    else router.refresh();
  };
  if (!active) {
    return (
      <div className="flex flex-col gap-2">
        <button type="button" onClick={() => set(true)} disabled={busy} className={secondaryButton}>{busy ? "Saving…" : `Reactivate ${name}`}</button>
        <Problem text={error} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      {confirming ? (
        <div role="group" aria-label={`Deactivate ${name}?`} className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-ink dark:text-white">{name} won&apos;t be able to sign in and leaves the pickers. Their history stays.</p>
          <button type="button" onClick={() => set(false)} disabled={busy} className={primaryButton}>{busy ? "Saving…" : "Deactivate"}</button>
          <button type="button" onClick={() => setConfirming(false)} className={secondaryButton}>Cancel</button>
        </div>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className={secondaryButton}>Deactivate {name}</button>
      )}
      <Problem text={error} />
    </div>
  );
}

export interface RoleOption {
  value: string;
  label: string;
}

/** Add staff: name, email, phone and a role from the ones the caller may give. */
export function NewStaffForm({ todayKey, roles }: { todayKey: string; roles: RoleOption[] }) {
  const router = useRouter();
  const id = useId();
  const s = useSubmit(
    (form) => send("/api/v1/staff", "POST", { ...bodyOf(form, "STAFF"), role: String(new FormData(form).get("role") ?? "") }),
    (newId) => router.push(`/admin/users/${newId}`),
  );
  return (
    <form onSubmit={s.onSubmit} className="flex flex-col gap-4">
      <Fields kind="STAFF" todayKey={todayKey} />
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-role`} className={labelClass}>Role</label>
        <select id={`${id}-role`} name="role" required defaultValue="TEACHER" className={inputClass}>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>
      <Problem text={s.error} />
      <div><button type="submit" disabled={s.busy} className={primaryButton}>{s.busy ? "Saving…" : "Add staff member"}</button></div>
    </form>
  );
}

/** Change a staff member's role: a move down applies now, a move up is sent for someone else's approval. */
export function RoleForm({ personId, current, roles }: { personId: string; current: string; roles: RoleOption[] }) {
  const router = useRouter();
  const id = useId();
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const role = String(new FormData(e.currentTarget).get("role") ?? "");
    setBusy(true);
    setError(null);
    setNote(null);
    const res = await fetch(`/api/v1/people/${personId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ role }) });
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    if (!res.ok) return setError(json.error ?? "That didn't save. Try again.");
    setNote(res.status === 202 ? "Sent for approval. The role changes when another admin approves it (Governance → Approvals)." : "Role changed.");
    router.refresh();
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-role`} className={labelClass}>Role</label>
        <select id={`${id}-role`} name="role" defaultValue={current} className={inputClass}>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </div>
      <Problem text={error} />
      {note && <p role="status" className="text-sm text-need-ok dark:text-green-300">{note}</p>}
      <div><button type="submit" disabled={busy} className={secondaryButton}>{busy ? "Saving…" : "Change role"}</button></div>
    </form>
  );
}

export interface Colleague {
  id: string;
  name: string;
  role: string;
}

/** Hand over upcoming sessions (to a tutor) and claimed marking (to a tutor or assessor). */
export function HandoverForm({ personId, sessions, marking, tutors, markers }: { personId: string; sessions: number; marking: number; tutors: Colleague[]; markers: Colleague[] }) {
  const router = useRouter();
  const id = useId();
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/v1/people/${personId}/handover`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionsTo: f.get("sessionsTo") || undefined, markingTo: f.get("markingTo") || undefined }),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; moved?: { sessions: number; marking: number }; skipped?: { title: string }[] };
    setBusy(false);
    if (!res.ok) return setError(json.error ?? "That didn't save. Try again.");
    const skipped = json.skipped ?? [];
    setResult(
      `Moved ${json.moved?.sessions ?? 0} session(s) and ${json.moved?.marking ?? 0} marking item(s).` +
        (skipped.length ? ` Not moved (the colleague is busy then): ${skipped.map((x) => x.title).join(", ")}.` : ""),
    );
    router.refresh();
  };
  const pick = (name: string, label: string, list: Colleague[]) => (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-${name}`} className={labelClass}>{label}</label>
      <select id={`${id}-${name}`} name={name} defaultValue="" className={inputClass}>
        <option value="">Don&apos;t move</option>
        {list.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    </div>
  );
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3">
      {sessions > 0 && pick("sessionsTo", `${sessions} upcoming session${sessions === 1 ? "" : "s"} go to`, tutors)}
      {marking > 0 && pick("markingTo", `${marking} marking item${marking === 1 ? "" : "s"} go to`, markers)}
      <Problem text={error} />
      {result && <p role="status" className="text-sm text-ink dark:text-white">{result}</p>}
      <div><button type="submit" disabled={busy} className={secondaryButton}>{busy ? "Moving…" : "Hand over"}</button></div>
    </form>
  );
}
