"use client";
// @featuretrace:refund-reject — RejectRefundButton: reason field → POST /api/finance/refunds/[id]/reject → refresh.
// Layer: frontend
// Data flow: Transactions row → RejectRefundButton → reject route (centre-scoped)

import { useState } from "react";
import { useRouter } from "next/navigation";
import { money } from "./format";
import { FormMessage } from "@/components/ui/Banner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";

// Redesign tokens (template F field and button styles, compact for inline row actions).
const input =
  "min-h-11 w-full rounded-[10px] border border-line bg-white px-3 py-2 text-sm text-ink dark:border-gray-600 dark:bg-gray-900 dark:text-white";
const label = "mb-1 block text-[13px] font-medium text-ink-2 dark:text-gray-200";
const primary =
  "inline-flex min-h-11 items-center justify-center rounded-[10px] bg-[var(--role-ink,#1C2430)] px-4 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60 dark:bg-white dark:text-ink";
const secondary =
  "inline-flex min-h-9 items-center justify-center rounded-[10px] border border-line-hover bg-white px-3 text-[13px] text-ink hover:border-ink-3 disabled:opacity-60 [@media(pointer:coarse)]:min-h-11 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

const FREQUENCIES = ["ONE_TIME", "WEEKLY", "MONTHLY", "TERM", "ANNUAL"] as const;
const METHODS = ["CASH", "CARD", "BANK_TRANSFER", "CHECK", "OTHER"] as const;

/** POST/PUT/PATCH JSON to an API route, surface its error, refresh the server page on success. */
function useSubmit() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Request failed (${res.status})`);
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError("Network error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, submit };
}


export function ActionButton({
  url,
  method = "POST",
  body,
  children,
  confirmText,
  confirmLabel,
  disabled,
  title,
}: {
  url: string;
  method?: string;
  body?: unknown;
  children: React.ReactNode;
  /** Asked in place before the action runs (ConfirmButton). */
  confirmText?: string;
  /** "Yes, archive". */
  confirmLabel?: string;
  disabled?: boolean;
  title?: string;
}) {
  const { busy, error, submit } = useSubmit();
  return (
    <span className="inline-flex flex-col items-start gap-1">
      {confirmText ? (
        <ConfirmButton
          question={confirmText}
          confirmLabel={confirmLabel ?? "Yes"}
          onConfirm={() => void submit(url, method, body)}
          disabled={busy || disabled}
          title={title}
          className={secondary}
        >
          {busy ? "Working…" : children}
        </ConfirmButton>
      ) : (
        <button type="button" className={secondary} disabled={busy || disabled} title={title} onClick={() => void submit(url, method, body)}>
          {busy ? "Working…" : children}
        </button>
      )}
      <FormMessage>{error}</FormMessage>
    </span>
  );
}

/** OPS-8: turn down a pending refund. A reason is required; it is shown on the refund row and kept in the audit log. */
export function RejectRefundButton({ refundId, refundNumber, disabled, title }: { refundId: string; refundNumber: string; disabled?: boolean; title?: string }) {
  const { busy, error, submit } = useSubmit();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) {
    return (
      <button type="button" className={secondary} disabled={disabled} title={title} onClick={() => setOpen(true)}>
        Reject
      </button>
    );
  }
  return (
    <form
      className="flex flex-col items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void submit(`/api/finance/refunds/${refundId}/reject`, "POST", { reason });
      }}
    >
      <label className={label} htmlFor={`reject-${refundId}`}>Reason for rejecting {refundNumber}</label>
      <input id={`reject-${refundId}`} className={input} required maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      <span className="flex gap-2">
        <button type="submit" className={secondary} disabled={busy || !reason.trim()}>
          {busy ? "Working…" : "Reject refund"}
        </button>
        <button type="button" className={secondary} disabled={busy} onClick={() => setOpen(false)}>
          Cancel
        </button>
      </span>
      <FormMessage>{error}</FormMessage>
    </form>
  );
}

export type FeePlanRow = {
  id: string;
  name: string;
  description: string | null;
  amount: number;
  currency: string;
  frequency: string;
  status: string;
};

export function FeePlanForm({ plan, onDone }: { plan?: FeePlanRow; onDone?: () => void }) {
  const { busy, error, submit } = useSubmit();
  const [form, setForm] = useState({
    name: plan?.name ?? "",
    description: plan?.description ?? "",
    amount: plan ? String(plan.amount) : "",
    frequency: plan?.frequency ?? "MONTHLY",
  });

  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault();
        const amount = Number(form.amount);
        const ok = await submit(
          plan ? `/api/finance/fee-plans/${plan.id}` : "/api/finance/fee-plans",
          plan ? "PUT" : "POST",
          { ...form, amount }
        );
        if (ok) {
          if (!plan) setForm({ name: "", description: "", amount: "", frequency: "MONTHLY" });
          onDone?.();
        }
      }}
    >
      <div>
        <label className={label} htmlFor={`fp-name-${plan?.id ?? "new"}`}>Name</label>
        <input id={`fp-name-${plan?.id ?? "new"}`} className={input} required value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className={label} htmlFor={`fp-amount-${plan?.id ?? "new"}`}>Amount</label>
        <input id={`fp-amount-${plan?.id ?? "new"}`} className={input} required type="number" min="0.01" step="0.01"
          value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
      </div>
      <div>
        <label className={label} htmlFor={`fp-freq-${plan?.id ?? "new"}`}>Frequency</label>
        <select id={`fp-freq-${plan?.id ?? "new"}`} className={input} value={form.frequency}
          onChange={(e) => setForm({ ...form, frequency: e.target.value })}>
          {FREQUENCIES.map((f) => <option key={f} value={f}>{f.replace("_", " ")}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor={`fp-desc-${plan?.id ?? "new"}`}>Description</label>
        <input id={`fp-desc-${plan?.id ?? "new"}`} className={input} value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div className="sm:col-span-2 flex items-center gap-3">
        <button type="submit" className={primary} disabled={busy}>
          {busy ? "Saving…" : plan ? "Save plan" : "Create plan"}
        </button>
        {onDone && <button type="button" className={secondary} onClick={onDone}>Cancel</button>}
        <FormMessage>{error}</FormMessage>
      </div>
    </form>
  );
}

export function EditFeePlan({ plan }: { plan: FeePlanRow }) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return <button type="button" className={secondary} onClick={() => setOpen(true)}>Edit</button>;
  }
  return (
    <div className="mt-3 w-full">
      <FeePlanForm plan={plan} onDone={() => setOpen(false)} />
    </div>
  );
}

type Line = { description: string; quantity: string; unitPrice: string };
const blankLine = (): Line => ({ description: "", quantity: "1", unitPrice: "" });

export function InvoiceForm({
  students,
  feePlans,
}: {
  students: { id: string; name: string }[];
  feePlans: FeePlanRow[];
}) {
  const { busy, error, submit } = useSubmit();
  const [studentId, setStudentId] = useState("");
  const [feePlanId, setFeePlanId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tax, setTax] = useState("0");
  const [notes, setNotes] = useState("");
  const [sendNow, setSendNow] = useState(false);
  const [lines, setLines] = useState<Line[]>([blankLine()]);

  const subtotal = lines.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);

  function applyPlan(id: string) {
    setFeePlanId(id);
    const plan = feePlans.find((p) => p.id === id);
    if (plan) setLines([{ description: plan.name, quantity: "1", unitPrice: String(plan.amount) }]);
  }

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await submit("/api/finance/invoices", "POST", {
          studentId,
          feePlanId: feePlanId || undefined,
          dueDate,
          tax: Number(tax) || 0,
          notes: notes || undefined,
          status: sendNow ? "SENT" : "DRAFT",
          lineItems: lines.map((l) => ({
            description: l.description,
            quantity: Number(l.quantity),
            unitPrice: Number(l.unitPrice),
          })),
        });
        if (ok) {
          setStudentId(""); setFeePlanId(""); setDueDate(""); setTax("0"); setNotes("");
          setSendNow(false); setLines([blankLine()]);
        }
      }}
    >
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={label} htmlFor="inv-student">Student</label>
          <select id="inv-student" className={input} required value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Select a student…</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="inv-plan">Fee plan (optional)</label>
          <select id="inv-plan" className={input} value={feePlanId} onChange={(e) => applyPlan(e.target.value)}>
            <option value="">Custom line items</option>
            {feePlans.filter((p) => p.status === "ACTIVE").map((p) => (
              <option key={p.id} value={p.id}>{p.name} — {money(p.amount, p.currency)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="inv-due">Due date</label>
          <input id="inv-due" type="date" className={input} required value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className={label}>Line items</legend>
        {lines.map((line, i) => (
          <div key={i} className="grid gap-2 grid-cols-12 items-end">
            <input aria-label={`Line ${i + 1} description`} className={`${input} col-span-6`} placeholder="Description" required
              value={line.description} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, description: e.target.value } : l))} />
            <input aria-label={`Line ${i + 1} quantity`} className={`${input} col-span-2`} type="number" min="1" step="1" required
              value={line.quantity} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, quantity: e.target.value } : l))} />
            <input aria-label={`Line ${i + 1} unit price`} className={`${input} col-span-3`} type="number" min="0" step="0.01" placeholder="Unit price" required
              value={line.unitPrice} onChange={(e) => setLines(lines.map((l, j) => j === i ? { ...l, unitPrice: e.target.value } : l))} />
            <button type="button" className={`${secondary} col-span-1`} aria-label={`Remove line ${i + 1}`}
              disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
        <button type="button" className={secondary} onClick={() => setLines([...lines, blankLine()])}>Add line</button>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-3 items-end">
        <div>
          <label className={label} htmlFor="inv-tax">Tax</label>
          <input id="inv-tax" type="number" min="0" step="0.01" className={input} value={tax} onChange={(e) => setTax(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="inv-notes">Notes</label>
          <input id="inv-notes" className={input} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm text-ink-2 dark:text-gray-300">
          <input type="checkbox" checked={sendNow} onChange={(e) => setSendNow(e.target.checked)} />
          Send immediately (otherwise saved as draft)
        </label>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm text-ink-2 dark:text-gray-300">
          Total: <strong>{money(subtotal + (Number(tax) || 0))}</strong>
        </span>
        <button type="submit" className={primary} disabled={busy}>{busy ? "Creating…" : "Create invoice"}</button>
        <FormMessage>{error}</FormMessage>
      </div>
    </form>
  );
}

export function PaymentForm({ invoiceId, balance }: { invoiceId: string; balance: number }) {
  const { busy, error, submit } = useSubmit();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({ amount: String(balance), method: "CARD", paymentDate: today, reference: "", notes: "" });

  return (
    <form
      className="grid gap-3 sm:grid-cols-5 items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        await submit("/api/finance/payments", "POST", {
          invoiceId,
          amount: Number(form.amount),
          method: form.method,
          paymentDate: form.paymentDate,
          reference: form.reference || undefined,
          notes: form.notes || undefined,
        });
      }}
    >
      <div>
        <label className={label} htmlFor="pay-amount">Amount (max {money(balance)})</label>
        <input id="pay-amount" type="number" min="0.01" max={balance} step="0.01" className={input} required
          value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
      </div>
      <div>
        <label className={label} htmlFor="pay-method">Method</label>
        <select id="pay-method" className={input} value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
          {METHODS.map((m) => <option key={m} value={m}>{m.replace("_", " ")}</option>)}
        </select>
      </div>
      <div>
        <label className={label} htmlFor="pay-date">Date</label>
        <input id="pay-date" type="date" className={input} required value={form.paymentDate}
          onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} />
      </div>
      <div>
        <label className={label} htmlFor="pay-ref">Reference</label>
        <input id="pay-ref" className={input} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} />
      </div>
      <button type="submit" className={primary} disabled={busy}>{busy ? "Recording…" : "Record payment"}</button>
      <div className="sm:col-span-5"><FormMessage>{error}</FormMessage></div>
    </form>
  );
}

export function RefundForm({ paymentId, refundable }: { paymentId: string; refundable: number }) {
  const { busy, error, submit } = useSubmit();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ amount: "", reason: "", refundMethod: "ORIGINAL_METHOD" });

  if (!open) {
    return (
      <button type="button" className={secondary} disabled={refundable <= 0} onClick={() => setOpen(true)}
        title={refundable <= 0 ? "Nothing left to refund on this payment" : undefined}>
        Request refund
      </button>
    );
  }

  return (
    <form
      className="mt-2 grid gap-2 sm:grid-cols-4 items-end"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await submit("/api/finance/refunds", "POST", {
          paymentId,
          amount: Number(form.amount),
          reason: form.reason,
          refundMethod: form.refundMethod,
        });
        if (ok) setOpen(false);
      }}
    >
      <div>
        <label className={label} htmlFor={`ref-amt-${paymentId}`}>Amount (max {money(refundable)})</label>
        <input id={`ref-amt-${paymentId}`} type="number" min="0.01" max={refundable} step="0.01" className={input} required
          value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <label className={label} htmlFor={`ref-reason-${paymentId}`}>Reason</label>
        <input id={`ref-reason-${paymentId}`} className={input} required value={form.reason}
          onChange={(e) => setForm({ ...form, reason: e.target.value })} />
      </div>
      <div className="flex gap-2">
        <button type="submit" className={primary} disabled={busy}>{busy ? "Sending…" : "Submit"}</button>
        <button type="button" className={secondary} onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <div className="sm:col-span-4"><FormMessage>{error}</FormMessage></div>
    </form>
  );
}
