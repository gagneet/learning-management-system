"use client";
// @featuretrace:people — R2-5c: choose a password from an invitation link (twice, to catch a typo); then sign in.
// Layer: frontend
// Data flow: form → POST /api/invitations/accept { token, password } → /login?password=set (centre-scoped)
// Related: app/invite/[token]/page.tsx, app/api/invitations/accept/route.ts, lib/invitations.ts
// Tests: tests/api/invitations.test.ts (route and rules)
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { inputClass, labelClass, primaryButton } from "@/components/templates/FormPage";

/** `min` comes from the server page (lib/invitations.ts uses node:crypto, so it stays out of the browser bundle). */
export default function InviteForm({ token, email, min }: { token: string; email: string; min: number }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") ?? "");
    if (password !== f.get("confirm")) return setError("The two passwords don't match.");
    setBusy(true);
    setError(null);
    const res = await fetch("/api/invitations/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    if (res.ok) return router.push("/login?password=set");
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(false);
    setError(json.error ?? "That didn't save. Try again.");
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="invite-password" className={labelClass}>New password</label>
        <input id="invite-password" name="password" type="password" required minLength={min} autoComplete="new-password" aria-describedby="invite-password-hint" className={inputClass} />
        <p id="invite-password-hint" className="text-[12px] text-ink-3 dark:text-gray-400">At least {min} characters. A short sentence is easy to remember.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="invite-confirm" className={labelClass}>Type it again</label>
        <input id="invite-confirm" name="confirm" type="password" required autoComplete="new-password" className={inputClass} />
      </div>
      {error && <p role="alert" className="text-sm text-[#B42318] dark:text-red-300">{error}</p>}
      <div><button type="submit" disabled={busy} className={primaryButton}>{busy ? "Saving…" : "Set password"}</button></div>
    </form>
  );
}
