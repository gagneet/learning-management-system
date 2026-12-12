"use client";
// @featuretrace:people — R2-5a: the family forms: add a family, add a student under it, edit a person, deactivate / reactivate.
// Layer: frontend
// R2-5b: add staff, change a role (upward → sent for approval), hand over sessions and marking.
// Data flow: form → POST /api/v1/families | …/students | /api/v1/staff | PATCH /api/v1/people/[id] | POST …/handover → router (centre-scoped)
// Related: app/admin/users/families/new/page.tsx, app/admin/users/[id]/page.tsx, lib/people.ts
// Tests: tests/api/people.test.ts (routes and rules)
import { Children, useId, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { SCHOOL_YEAR_MAX, schoolYearWord } from "@/lib/people";
import { FormMessage } from "@/components/ui/Banner";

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
function Fields({ kind, values, todayKey, emailLocked = false }: { kind: Kind; values?: PersonValues; todayKey: string; emailLocked?: boolean }) {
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
        <input id={`${id}-email`} name="email" type="email" required maxLength={200} autoComplete="off" defaultValue={values?.email} readOnly={emailLocked} aria-describedby={`${id}-email-hint`} className={inputClass} />,
        // AUD-security-10: a new address would let whoever changed it reset the password.
        emailLocked ? "They have their own password, so only a super admin can change their email." : kind === "STUDENT" ? "The student's sign-in. Twins need an address each." : "Their sign-in. They set their own password from an invitation link.",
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

/** Add family: the parent first; their children are added on the family's page. */
export function NewFamilyForm({ todayKey }: { todayKey: string }) {
  const router = useRouter();
  const s = useSubmit((form) => send("/api/v1/families", "POST", bodyOf(form, "PARENT")), (id) => router.push(`/admin/users/${id}?added=family`));
  return (
    <form onSubmit={s.onSubmit} className="flex flex-col gap-4">
      <Fields kind="PARENT" todayKey={todayKey} />
      <FormMessage>{s.error}</FormMessage>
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
      <FormMessage>{s.error}</FormMessage>
      <FormMessage tone="done">{added && `${added} added.`}</FormMessage>
      <div><button type="submit" disabled={s.busy} className={primaryButton}>{s.busy ? "Saving…" : "Add student"}</button></div>
    </form>
  );
}

/** Edit a parent's or a student's details. */
export function EditPersonForm({ personId, kind, values, todayKey, emailLocked }: { personId: string; kind: Kind; values: PersonValues; todayKey: string; emailLocked?: boolean }) {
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
      <Fields kind={kind} values={values} todayKey={todayKey} emailLocked={emailLocked} />
      <FormMessage>{s.error}</FormMessage>
      <FormMessage tone="done">{saved && "Saved."}</FormMessage>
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
        <FormMessage>{error}</FormMessage>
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
      <FormMessage>{error}</FormMessage>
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
      <FormMessage>{s.error}</FormMessage>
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
      <FormMessage>{error}</FormMessage>
      <FormMessage tone="done">{note}</FormMessage>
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
      <FormMessage>{error}</FormMessage>
      {result && <p role="status" className="text-sm text-ink dark:text-white">{result}</p>}
      <div><button type="submit" disabled={busy} className={secondaryButton}>{busy ? "Moving…" : "Hand over"}</button></div>
    </form>
  );
}

interface InviteResult {
  name: string;
  emailed: boolean;
  link?: string;
  error?: string;
  /** AUD-security-10: a super admin's reset, not an invitation. */
  reset?: boolean;
}

async function sendInvite(personId: string, name: string): Promise<InviteResult> {
  const res = await fetch(`/api/v1/people/${personId}/invite`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  const json = (await res.json().catch(() => ({}))) as { data?: { emailed: boolean; link?: string }; error?: string };
  return res.ok && json.data ? { name, ...json.data } : { name, emailed: false, error: json.error ?? "That didn't send. Try again." };
}

/**
 * What happened to one invitation: emailed, or the link to copy (shown once) when email isn't set up. It sets no live
 * role itself: it renders inside an `OutcomeRegion` that is mounted before the result arrives (AUD-wcag-7, 4.1.3).
 */
function InviteOutcome({ r }: { r: InviteResult }) {
  const [copied, setCopied] = useState(false);
  if (r.error) return <p className="text-sm text-notice-danger-ink dark:text-red-300">{`${r.name}: ${r.error}`}</p>;
  if (r.emailed) return <p className="text-sm text-notice-success-ink dark:text-green-300">Link emailed to {r.name}. It works once, for 7 days.</p>;
  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <p className="text-ink dark:text-white">
        {r.reset
          ? <>Give this link to {r.name} yourself, through a channel you know is theirs. It works once, for 7 days, and isn&apos;t shown again.</>
          : <>Email isn&apos;t set up for this centre: copy the link and send it to {r.name}. It works once, for 7 days, and isn&apos;t shown again.</>}
      </p>
      <span className="flex flex-wrap gap-2">
        <input readOnly value={r.link} aria-label={`Invitation link for ${r.name}`} onFocus={(e) => e.currentTarget.select()} className={`${inputClass} min-w-0 flex-1 font-mono text-xs`} />
        <button type="button" className={secondaryButton} onClick={() => navigator.clipboard.writeText(r.link ?? "").then(() => setCopied(true))}>
          {copied ? "Copied" : "Copy link"}
        </button>
      </span>
    </div>
  );
}

/** A status region that stays mounted (zero-size while empty, as an empty done message), so the outcome is announced. */
function OutcomeRegion({ children }: { children?: ReactNode }) {
  const empty = Children.toArray(children).length === 0;
  return <div role="status" className={empty ? "absolute h-0 w-0 overflow-hidden" : "flex flex-col gap-2"}>{children}</div>;
}

/**
 * R2-5c: send the invitation (first password); "Send a new link" stops any older link working. A-M1: once they have their
 * own password, "Email a new link" (the reset) only ever goes to their email.
 */
export function InviteButton({ personId, name, again, passwordSet }: { personId: string; name: string; again: boolean; passwordSet: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<InviteResult | null>(null);
  const run = async () => {
    setBusy(true);
    setResult(await sendInvite(personId, name));
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="flex flex-col gap-2">
      <div><button type="button" onClick={run} disabled={busy} className={secondaryButton}>{busy ? "Sending…" : passwordSet ? "Email a new link" : again ? "Send a new link" : "Send invitation"}</button></div>
      <OutcomeRegion>{result && <InviteOutcome r={result} />}</OutcomeRegion>
    </div>
  );
}

/** AUD-security-10: the super admin's reset for someone who has a password; the link is shown here once. */
export function ResetButton({ personId, name }: { personId: string; name: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<InviteResult | null>(null);
  const run = async () => {
    setBusy(true);
    const res = await fetch(`/api/v1/people/${personId}/reset`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    const json = (await res.json().catch(() => ({}))) as { data?: { link: string }; error?: string };
    setResult(res.ok && json.data ? { name, emailed: false, link: json.data.link, reset: true } : { name, emailed: false, error: json.error ?? "That didn't work. Try again." });
    setBusy(false);
    router.refresh();
  };
  return (
    <div className="flex flex-col gap-2">
      <div><button type="button" onClick={run} disabled={busy} className={secondaryButton}>{busy ? "Creating…" : "Create a reset link"}</button></div>
      <OutcomeRegion>{result && <InviteOutcome r={result} />}</OutcomeRegion>
    </div>
  );
}

interface ImportRowResult {
  line: number;
  name: string;
  parent?: "create" | "reuse";
  student?: "create" | "update";
  error?: string;
}

const ACTION_WORDS = { create: "New", reuse: "Existing", update: "Update" } as const;

/** R2-5c: paste or choose a CSV, check it (dry run), then apply; afterwards, invite the new parents. */
export function ImportForm() {
  const id = useId();
  const [csv, setCsv] = useState("");
  const [checked, setChecked] = useState<string | null>(null);
  const [results, setResults] = useState<ImportRowResult[] | null>(null);
  const [applied, setApplied] = useState(false);
  const [newParents, setNewParents] = useState<{ id: string; name: string }[]>([]);
  const [invites, setInvites] = useState<InviteResult[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (mode: "dry-run" | "apply") => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/v1/people/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ csv, mode }) });
    const json = (await res.json().catch(() => ({}))) as { results?: ImportRowResult[]; newParents?: { id: string; name: string }[]; error?: string };
    setBusy(false);
    setResults(json.results ?? null);
    if (!res.ok) return setError(json.error ?? "That didn't work. Try again.");
    setChecked(csv);
    if (mode === "apply") {
      setApplied(true);
      setNewParents(json.newParents ?? []);
    }
  };
  const inviteAll = async () => {
    setBusy(true);
    const out: InviteResult[] = [];
    for (const p of newParents) out.push(await sendInvite(p.id, p.name)); // one at a time: the same route as the person page
    setInvites(out);
    setBusy(false);
  };
  const errors = results?.filter((r) => r.error).length ?? 0;
  const canApply = !applied && checked === csv && results !== null && errors === 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-file`} className={labelClass}>Choose a CSV file</label>
        <input id={`${id}-file`} type="file" accept=".csv,text/csv" className="text-sm" onChange={async (e) => {
          const file = e.currentTarget.files?.[0];
          if (file) setCsv(await file.text());
        }} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-csv`} className={labelClass}>Or paste it here</label>
        <textarea id={`${id}-csv`} rows={8} value={csv} onChange={(e) => { setCsv(e.target.value); setApplied(false); }} spellCheck={false} className={`${inputClass} h-auto font-mono text-xs`} />
      </div>
      <FormMessage>{error}</FormMessage>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !csv.trim()} onClick={() => run("dry-run")} className={secondaryButton}>{busy ? "Checking…" : "Check (dry run)"}</button>
        <button type="button" disabled={busy || !canApply} onClick={() => run("apply")} className={primaryButton}>Apply</button>
      </div>
      {results && (
        <>
          <p role="status" className="text-sm text-ink dark:text-white">
            {applied ? "Imported." : "Nothing is saved yet."} {results.length} row{results.length === 1 ? "" : "s"}, {errors} with an error{errors ? ": fix them and check again." : "."}
          </p>
          <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Import result per row">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Import result per row</caption>
              <thead>
                <tr className="text-ink-2 dark:text-gray-300">
                  <th scope="col" className="py-1 pr-4">Line</th>
                  <th scope="col" className="py-1 pr-4">Student</th>
                  <th scope="col" className="py-1 pr-4">Parent</th>
                  <th scope="col" className="py-1 pr-4">Student account</th>
                  <th scope="col" className="py-1">Problem</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.line} className="border-t border-line dark:border-gray-700">
                    <td className="py-1 pr-4 font-mono text-xs">{r.line}</td>
                    <td className="py-1 pr-4">{r.name || "—"}</td>
                    <td className="py-1 pr-4">{r.parent ? ACTION_WORDS[r.parent] : "—"}</td>
                    <td className="py-1 pr-4">{r.student ? ACTION_WORDS[r.student] : "—"}</td>
                    <td className="py-1 text-[#B42318] dark:text-red-300">{r.error ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      {applied && newParents.length > 0 && invites.length === 0 && (
        <div><button type="button" disabled={busy} onClick={inviteAll} className={primaryButton}>{busy ? "Sending…" : `Send invitations to the ${newParents.length} new parent${newParents.length === 1 ? "" : "s"}`}</button></div>
      )}
      <OutcomeRegion>{invites.map((r) => <InviteOutcome key={r.name + (r.link ?? "")} r={r} />)}</OutcomeRegion>
    </div>
  );
}
