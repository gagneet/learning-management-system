// @featuretrace:payment-instructions — One invoice for a parent: what is owing, the items and receipts, and how to pay it with
// the invoice number as the reference (from Centre Settings). Another family's invoice is a 404.
// Layer: frontend
// Data flow: auth (PARENT) → loadParentInvoice (own children only) → readPaymentInstructions(invoice centre) → howToPay (centre-scoped)
// Related: lib/parent-invoice.ts
//          lib/payment-instructions.ts
//          app/dashboard/parent/payments/page.tsx
// Tests: tests/api/payment-instructions.test.ts
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { loadParentInvoice } from "@/lib/parent-invoice";
import { howToPay, readPaymentInstructions } from "@/lib/payment-instructions";
import { dayRangeInZone, DEFAULT_TIMEZONE } from "@/lib/academic/timezone";
import { invoiceDisplay, isOverdue, UNPAID_STATUSES } from "@/lib/finance/display";
import { card, money, num, shortDate, statusClass, statusLabel, td, th } from "@/components/finance/format";
import { PageBody } from "@/components/templates";

const OWING = new Set<string>(UNPAID_STATUSES);
const H2 = "text-[17px] font-semibold text-ink dark:text-white";
const ROWS = "[&_tr]:border-t [&_tr]:border-line-soft dark:[&_tr]:border-gray-700";

export default async function ParentInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user.role !== "PARENT") redirect("/dashboard");
  const { id } = await params;
  const inv = await loadParentInvoice(session.user.id, id);
  if (!inv) notFound();

  const tz = inv.timeZone ?? DEFAULT_TIMEZONE;
  const owing = OWING.has(inv.status) && inv.balance > 0;
  // R2-3: overdue by the centre's day, never a stored status
  const todayStart = dayRangeInZone(new Date(), tz).start;
  const display = invoiceDisplay(inv, todayStart);
  const late = isOverdue(inv, todayStart);
  const ways = owing ? howToPay(readPaymentInstructions(inv.centreSettings), inv.number) : [];

  return (
    <PageBody audience="student" width="doc">
      <Link href="/dashboard/parent/payments" className="text-sm font-medium text-[#3A3190] underline-offset-4 hover:underline dark:text-indigo-300">
        All invoices
      </Link>
      <header className="flex flex-col gap-1">
        <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">{inv.childName}</p>
        <h1 className="flex flex-wrap items-center gap-3 text-[30px] font-semibold tracking-[-0.02em] text-ink dark:text-white">
          Invoice {inv.number}
          <span className={statusClass(display.key)}>{display.label}</span>
        </h1>
        <p className="text-sm text-ink-2 dark:text-gray-300">
          Issued {shortDate(inv.issueDate, tz)} · {late ? "Was due" : "Due"} {shortDate(inv.dueDate, tz)}
        </p>
      </header>

      <section className={`${card} flex flex-col gap-2 px-5 py-4`} aria-labelledby="owing">
        <h2 id="owing" className={H2}>{owing ? `To pay ${money(inv.balance)}` : "Nothing to pay on this invoice"}</h2>
        <p className="text-sm text-ink-2 dark:text-gray-300">
          Total {money(inv.total)}
          {inv.paid > 0 && ` · Paid so far ${money(inv.paid)}`}
        </p>
      </section>

      {owing && (
        <section className={`${card} flex flex-col gap-4 px-5 py-4`} aria-labelledby="how-to-pay">
          {ways.length > 0 ? (
            <>
              <h2 id="how-to-pay" className={H2}>How to pay</h2>
              <p className="text-sm text-ink-2 dark:text-gray-300">Use the invoice number {inv.number} as the reference so the centre can match your payment.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {ways.map((w) => (
                  <div key={w.method} className="flex flex-col gap-1.5 rounded-xl bg-paper px-4 py-3 dark:bg-gray-900">
                    <h3 className="text-sm font-semibold text-ink dark:text-white">{w.method}</h3>
                    <dl className="flex flex-col gap-1 text-sm">
                      {w.lines.map((l) => (
                        <div key={`${l.label}-${l.value}`} className="flex flex-wrap gap-x-2">
                          {l.label && <dt className="text-ink-2 dark:text-gray-300">{l.label}</dt>}
                          <dd className={l.label ? "font-mono text-ink dark:text-white" : "text-ink dark:text-gray-100"}>{l.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p id="how-to-pay" className="text-sm text-ink-2 dark:text-gray-300">
              Ask the centre how to pay this invoice, and quote {inv.number}.
            </p>
          )}
        </section>
      )}

      <section className={`${card} grid gap-6 px-5 py-4 md:grid-cols-2`}>
        <table className="w-full">
          <caption className="mb-1 text-left font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Items</caption>
          <thead>
            <tr><th scope="col" className={th}>Description</th><th scope="col" className={th}>Qty</th><th scope="col" className={`${th} ${num}`}>Amount</th></tr>
          </thead>
          <tbody className={ROWS}>
            {inv.items.map((l) => (
              <tr key={l.id}>
                <td className={td}>{l.description}</td>
                <td className={td}>{l.quantity}</td>
                <td className={`${td} ${num}`}>{money(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <table className="w-full">
          <caption className="mb-1 text-left font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Receipts</caption>
          <thead>
            <tr><th scope="col" className={th}>Date</th><th scope="col" className={th}>Method</th><th scope="col" className={`${th} ${num}`}>Amount</th></tr>
          </thead>
          <tbody className={ROWS}>
            {inv.payments.length === 0 && <tr><td className={td} colSpan={3}>No payments yet.</td></tr>}
            {inv.payments.map((p) => (
              <tr key={p.id}>
                <td className={td}>
                  {shortDate(p.date, tz)}
                  {p.reference && <span className="block font-mono text-[11px] text-ink-3 dark:text-gray-400">Ref {p.reference}</span>}
                </td>
                <td className={td}>{statusLabel(p.method)}</td>
                <td className={`${td} ${num}`}>{money(p.amount)}</td>
              </tr>
            ))}
            {inv.refunds.map((r) => (
              <tr key={r.id}>
                <td className={td}>{shortDate(r.date, tz)}</td>
                <td className={td}>Refund</td>
                <td className={`${td} ${num}`}>−{money(r.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </PageBody>
  );
}
