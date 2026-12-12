"use client";
// @featuretrace:forgot-password — OPS-11: the email form; whatever the address, it shows the one answer the route gives.
// Layer: frontend
// Data flow: form → POST /api/auth/forgot-password { email } → the same message for every address (global)
// Related: app/forgot-password/page.tsx, app/api/auth/forgot-password/route.ts
// Tests: tests/api/forgot-password.test.ts (route and rules)
import { useState, type FormEvent } from "react";
import { inputClass, labelClass, primaryButton } from "@/components/templates/FormPage";
import { FormMessage } from "@/components/ui/Banner";

export default function ForgotForm() {
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "");
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) }).catch(() => null);
    const json = (await res?.json().catch(() => ({}))) as { message?: string } | undefined;
    setBusy(false);
    if (res?.ok && json?.message) setSent(json.message);
    else setError("That didn't send. Try again in a minute.");
  };
  // The status node stays mounted while the form is swapped out, so the answer is announced (AUD-wcag-6).
  return (
    <>
      <FormMessage tone="done">{sent}</FormMessage>
      {!sent && (
        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="forgot-email" className={labelClass}>Email Address</label>
            <input id="forgot-email" name="email" type="email" required maxLength={254} autoComplete="email" className={inputClass} />
          </div>
          <FormMessage>{error}</FormMessage>
          <div><button type="submit" disabled={busy} className={primaryButton}>{busy ? "Sending…" : "Email me a link"}</button></div>
        </form>
      )}
    </>
  );
}
