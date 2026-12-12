// @featuretrace:finance-display — Invoice (template H): a printable document (bill-to, dates, line items, totals, payments and
// refunds); staff actions (send, record payment, request refund) are hidden when printing.
// Layer: frontend
// Data flow: auth (FINANCE_INVOICE_VIEW_ALL) → invoice (centre-checked) → Decimal → numbers → DocPage
// Related: components/templates/DocPage.tsx, components/finance/FinanceForms.tsx, components/finance/format.ts
import { invoiceDisplay, UNPAID_STATUSES } from "@/lib/finance/display";
import { dayRangeInZone } from "@/lib/academic/timezone";
import { canViewCentreMoney } from "@/lib/supervisor-money";
import { notFound, redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { money, num, shortDate, statusClass, statusLabel, td, th } from "@/components/finance/format";
import { ActionButton, PaymentForm, RefundForm } from "@/components/finance/FinanceForms";
import PageCrumb from "@/components/navigation/PageCrumb";
import { DocPage } from "@/components/templates";
import { PrintButton } from "@/components/ui/PrintButton";

const LABEL = "font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!(await canViewCentreMoney(session))) redirect("/dashboard");

  const { user } = session;
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
      centre: { select: { name: true } },
      studentAccount: { include: { student: { select: { name: true, email: true } } } },
      feePlan: { select: { name: true } },
      lineItems: { orderBy: { order: "asc" } },
      payments: {
        orderBy: { paymentDate: "desc" },
        include: {
          recordedBy: { select: { name: true } },
          refunds: { orderBy: { createdAt: "desc" }, include: { requestedBy: { select: { name: true } } } },
        },
      },
    },
  });

  if (!invoice || (user.role !== "SUPER_ADMIN" && invoice.centreId !== user.centerId)) notFound();
  const tz = await centreTimezone(invoice.centreId);
  // R2-3: overdue by the centre's day
  const display = invoiceDisplay({ status: invoice.status, balance: invoice.balance.toNumber(), dueDate: invoice.dueDate }, dayRangeInZone(new Date(), tz).start);

  const canPay =
    hasPermission(session, Permissions.FINANCE_PAYMENT_CREATE) &&
    (UNPAID_STATUSES as readonly string[]).includes(invoice.status) &&
    invoice.balance.gt(0);
  const canRefund = hasPermission(session, Permissions.FINANCE_REFUND_REQUEST);
  const canSend = hasPermission(session, Permissions.FINANCE_INVOICE_CREATE) && invoice.status === "DRAFT";

  return (
    <>
      <PageCrumb label={invoice.invoiceNumber} />
      <DocPage
        eyebrow={`Invoice · ${invoice.centre.name}`}
        title={invoice.invoiceNumber}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <span className={statusClass(display.key)}>{display.label}</span>
            Issued {shortDate(invoice.issueDate, tz)} · Due {shortDate(invoice.dueDate, tz)}
          </span>
        }
        actions={
          <>
            {canSend && (
              <ActionButton url={`/api/finance/invoices/${invoice.id}`} method="PATCH" body={{ status: "SENT" }}>
                Send invoice
              </ActionButton>
            )}
            <PrintButton />
          </>
        }
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className={LABEL}>Bill to</p>
            <p className="mt-1 font-semibold">{invoice.studentAccount.student.name}</p>
            <p className="text-sm text-ink-2 dark:text-gray-300">{invoice.studentAccount.student.email}</p>
            {invoice.feePlan && <p className="text-sm text-ink-2 dark:text-gray-300">Fee plan: {invoice.feePlan.name}</p>}
          </div>
          <dl className="grid grid-cols-3 gap-4 text-sm sm:text-right">
            {[
              ["Total", money(invoice.total.toNumber())],
              ["Paid", money(invoice.paidAmount.toNumber())],
              ["Balance", money(invoice.balance.toNumber())],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className={LABEL}>{k}</dt>
                <dd className="mt-1 text-lg font-semibold tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section aria-labelledby="lines-heading">
          <h2 id="lines-heading">Line items</h2>
          <div className="relative mt-2 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="lines-heading">
            <table className="w-full min-w-[420px]">
              <thead className="border-b border-line dark:border-gray-600">
                <tr>
                  <th scope="col" className={th}>Description</th>
                  <th scope="col" className={`${th} ${num}`}>Qty</th>
                  <th scope="col" className={`${th} ${num}`}>Unit price</th>
                  <th scope="col" className={`${th} ${num}`}>Amount</th>
                </tr>
              </thead>
              <tbody className="[&_tr]:border-b [&_tr]:border-line-soft dark:[&_tr]:border-gray-700">
                {invoice.lineItems.map((l) => (
                  <tr key={l.id}>
                    <td className={td}>{l.description}</td>
                    <td className={`${td} ${num}`}>{l.quantity}</td>
                    <td className={`${td} ${num}`}>{money(l.unitPrice.toNumber())}</td>
                    <td className={`${td} ${num}`}>{money(l.amount.toNumber())}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr><th scope="row" className={`${td} text-right font-normal`} colSpan={3}>Subtotal</th><td className={`${td} ${num}`}>{money(invoice.subtotal.toNumber())}</td></tr>
                <tr><th scope="row" className={`${td} text-right font-normal`} colSpan={3}>Tax</th><td className={`${td} ${num}`}>{money(invoice.tax.toNumber())}</td></tr>
                <tr className="border-t-2 border-ink dark:border-gray-300">
                  <th scope="row" className={`${td} text-right font-semibold`} colSpan={3}>Total</th>
                  <td className={`${td} ${num} font-semibold`}>{money(invoice.total.toNumber())}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          {invoice.notes && <p className="mt-3 text-sm text-ink-2 dark:text-gray-300">Notes: {invoice.notes}</p>}
        </section>

        <section aria-labelledby="payments-heading">
          <h2 id="payments-heading">Payments &amp; refunds</h2>
          {invoice.payments.length === 0 ? (
            <p className="mt-2 text-sm text-ink-2 dark:text-gray-300">No payments recorded.</p>
          ) : (
            <ul className="mt-2 divide-y divide-line-soft dark:divide-gray-700">
              {invoice.payments.map((p) => {
                // Matches the API's rule: REJECTED refunds don't count against the payment.
                const committed = p.refunds
                  .filter((r) => r.status !== "REJECTED")
                  .reduce((s, r) => s.add(r.amount), new Prisma.Decimal(0));
                const refundable = p.amount.sub(committed).toNumber();
                return (
                  <li key={p.id} className="py-3">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      <span className="font-semibold tabular-nums">{money(p.amount.toNumber())}</span>
                      <span>{statusLabel(p.method)}</span>
                      <span className="font-mono text-xs">{shortDate(p.paymentDate, tz)}</span>
                      {p.reference && <span className="font-mono text-xs">Ref {p.reference}</span>}
                      <span className="text-ink-2 dark:text-gray-300">recorded by {p.recordedBy.name}</span>
                      {canRefund && <span className="ml-auto print:hidden"><RefundForm paymentId={p.id} refundable={refundable} /></span>}
                    </div>
                    {p.refunds.length > 0 && (
                      <ul className="ml-4 mt-2 flex flex-col gap-1 text-sm">
                        {p.refunds.map((r) => (
                          <li key={r.id} className="flex flex-wrap items-center gap-3 text-ink-2 dark:text-gray-300">
                            <span className="font-mono text-xs">{r.refundNumber}</span>
                            <span className="tabular-nums">{money(r.amount.toNumber())}</span>
                            <span className={statusClass(r.status)}>{statusLabel(r.status)}</span>
                            <span>{r.reason}</span>
                            <span>requested by {r.requestedBy.name}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {canPay && (
          <section aria-labelledby="pay-heading" className="rounded-xl border border-line bg-paper p-4 print:hidden dark:border-gray-700 dark:bg-gray-900">
            <h2 id="pay-heading" className="!mt-0 mb-3">Record a payment</h2>
            <PaymentForm invoiceId={invoice.id} balance={invoice.balance.toNumber()} />
          </section>
        )}
      </DocPage>
    </>
  );
}
