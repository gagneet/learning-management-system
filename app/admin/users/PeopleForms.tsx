"use client";
// @featuretrace:people — R2-5a: the family forms: add a family, add a student under it, edit a person, deactivate / reactivate.
// Layer: frontend
// Data flow: form → POST /api/v1/families | POST /api/v1/families/[id]/students | PATCH /api/v1/people/[id] → router (centre-scoped)
// Related: app/admin/users/families/new/page.tsx, app/admin/users/[id]/page.tsx, lib/people.ts
// Tests: tests/api/people.test.ts (routes and rules)
import { useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { SCHOOL_YEAR_MAX, schoolYearWord } from "@/lib/people";

type Kind = "PARENT" | "STUDENT";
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
  if (kind === "PARENT") out.phone = text("phone");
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
        kind === "PARENT" ? "Their sign-in. They set their own password from an invitation link." : "The student's sign-in. Twins need an address each.",
      )}
      {kind === "PARENT" &&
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
