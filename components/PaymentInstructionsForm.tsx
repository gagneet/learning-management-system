"use client";
// @featuretrace:payment-instructions — Centre Settings → Payments: bank transfer, BPAY and paying at the centre. Families see these
//                                      on their invoice with the invoice number as the reference; leave all empty to show none.
// Layer: frontend
// Data flow: this form → PUT /api/academic/centre-settings/payment → Center.settings.payment (centre-scoped)
// Related: app/admin/settings/page.tsx, lib/payment-instructions.ts
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { SaveBar, inputClass, labelClass, primaryButton } from "@/components/templates";
import { SaveStatus, type SaveState } from "@/components/templates/SaveStatus";
import type { PaymentInstructions } from "@/lib/payment-instructions";
import { centreQuery } from "@/lib/tenancy";

const FIELDS: { key: keyof PaymentInstructions; label: string; hint?: string; inputMode?: "numeric" }[] = [
  { key: "accountName", label: "Account name" },
  { key: "bsb", label: "BSB", hint: "6 digits, like 062-000", inputMode: "numeric" },
  { key: "accountNumber", label: "Account number", inputMode: "numeric" },
  { key: "bpayBillerCode", label: "BPAY biller code (optional)", inputMode: "numeric" },
];

export default function PaymentInstructionsForm({ initial, centreId }: { initial: PaymentInstructions; centreId?: string }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [status, setStatus] = useState<SaveState>({ kind: "idle" });
  const set = (k: keyof PaymentInstructions, value: string) => setV((p) => ({ ...p, [k]: value }));

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus({ kind: "saving" });
    const res = await fetch(`/api/academic/centre-settings/payment${centreQuery(centreId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    const json = (await res.json().catch(() => ({}))) as { error?: string; payment?: PaymentInstructions };
    if (!res.ok || !json.payment) {
      setStatus({ kind: "error", message: json.error ?? "Could not save the payment details" });
      return;
    }
    setV(json.payment);
    setStatus({ kind: "saved", message: "Payment details saved." });
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="text-sm text-ink-2 dark:text-gray-300">
        Families see these on each invoice, with the invoice number as the reference. Until you fill in at least one way to pay,
        their button reads &ldquo;View invoice&rdquo;, not &ldquo;Pay now&rdquo;.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((f) => (
          <div key={f.key}>
            <label htmlFor={`pay-${f.key}`} className={labelClass}>{f.label}</label>
            <input
              id={`pay-${f.key}`}
              value={v[f.key]}
              inputMode={f.inputMode}
              onChange={(e) => set(f.key, e.target.value)}
              aria-describedby={f.hint ? `pay-${f.key}-hint` : undefined}
              className={`mt-1 ${inputClass}`}
            />
            {f.hint && <p id={`pay-${f.key}-hint`} className="mt-1 text-xs text-ink-3 dark:text-gray-400">{f.hint}</p>}
          </div>
        ))}
      </div>
      <div>
        <label htmlFor="pay-reception" className={labelClass}>Paying at the centre (optional)</label>
        <textarea
          id="pay-reception"
          rows={2}
          maxLength={300}
          value={v.reception}
          onChange={(e) => set("reception", e.target.value)}
          placeholder="Card or cash at reception, Monday to Friday 3–6 pm."
          className={`mt-1 ${inputClass}`}
        />
      </div>
      <SaveBar status={<SaveStatus state={status} />}>
        <button type="submit" disabled={status.kind === "saving"} className={primaryButton}>
          {status.kind === "saving" ? "Saving…" : "Save payment details"}
        </button>
      </SaveBar>
    </form>
  );
}
