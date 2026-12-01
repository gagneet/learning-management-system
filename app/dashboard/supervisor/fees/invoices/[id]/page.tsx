import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import Header from "@/components/Header";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";
import { ActionButton, PaymentForm, RefundForm } from "@/components/finance/FinanceForms";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL)) redirect("/dashboard");

  const { user } = session;
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: {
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

  const canPay =
    hasPermission(session, Permissions.FINANCE_PAYMENT_CREATE) &&
    ["SENT", "PARTIAL", "OVERDUE"].includes(invoice.status) &&
    invoice.balance.gt(0);
  const canRefund = hasPermission(session, Permissions.FINANCE_REFUND_REQUEST);
  const canSend = hasPermission(session, Permissions.FINANCE_INVOICE_CREATE) && invoice.status === "DRAFT";

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title={`Invoice ${invoice.invoiceNumber}`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Fees & Invoices", href: "/dashboard/supervisor/fees" },
          { label: invoice.invoiceNumber },
        ]}
      />

      <main className="container mx-auto px-4 py-8 flex-1 space-y-6">
        <Link href="/dashboard/supervisor/fees" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
          ← Back to invoices
        </Link>

        <section className={`${card} p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{invoice.invoiceNumber}</h1>
              <p className="text-gray-600 dark:text-gray-400">
                {invoice.studentAccount.student.name} · {invoice.studentAccount.student.email}
              </p>
              {invoice.feePlan && <p className="text-sm text-gray-500">Fee plan: {invoice.feePlan.name}</p>}
            </div>
            <div className="flex items-center gap-3">
              <span className={statusClass(invoice.status)}>{invoice.status}</span>
              {canSend && (
                <ActionButton url={`/api/finance/invoices/${invoice.id}`} method="PATCH" body={{ status: "SENT" }}>
                  Send invoice
                </ActionButton>
              )}
            </div>
          </div>
          <dl className="mt-6 grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm">
            {[
              ["Issued", shortDate(invoice.issueDate)],
              ["Due", shortDate(invoice.dueDate)],
              ["Total", money(invoice.total.toNumber())],
              ["Paid", money(invoice.paidAmount.toNumber())],
              ["Balance", money(invoice.balance.toNumber())],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-gray-500 dark:text-gray-400">{k}</dt>
                <dd className="font-semibold text-gray-900 dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
          {invoice.notes && <p className="mt-4 text-sm text-gray-600 dark:text-gray-400">Notes: {invoice.notes}</p>}
        </section>

        <section className={card} aria-labelledby="lines-heading">
          <h2 id="lines-heading" className="p-6 pb-3 text-lg font-bold text-gray-900 dark:text-white">Line items</h2>
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr><th className={th}>Description</th><th className={th}>Qty</th><th className={th}>Unit price</th><th className={th}>Amount</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {invoice.lineItems.map((l) => (
                <tr key={l.id}>
                  <td className={td}>{l.description}</td>
                  <td className={td}>{l.quantity}</td>
                  <td className={td}>{money(l.unitPrice.toNumber())}</td>
                  <td className={td}>{money(l.amount.toNumber())}</td>
                </tr>
              ))}
              <tr><td className={td} colSpan={3}>Subtotal</td><td className={td}>{money(invoice.subtotal.toNumber())}</td></tr>
              <tr><td className={td} colSpan={3}>Tax</td><td className={td}>{money(invoice.tax.toNumber())}</td></tr>
              <tr><td className={`${td} font-bold`} colSpan={3}>Total</td><td className={`${td} font-bold`}>{money(invoice.total.toNumber())}</td></tr>
            </tbody>
          </table>
        </section>

        {canPay && (
          <section className={`${card} p-6`} aria-labelledby="pay-heading">
            <h2 id="pay-heading" className="text-lg font-bold text-gray-900 dark:text-white mb-4">Record a payment</h2>
            <PaymentForm invoiceId={invoice.id} balance={invoice.balance.toNumber()} />
          </section>
        )}

        <section className={card} aria-labelledby="payments-heading">
          <h2 id="payments-heading" className="p-6 pb-3 text-lg font-bold text-gray-900 dark:text-white">Payments &amp; refunds</h2>
          {invoice.payments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-gray-500">No payments recorded.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {invoice.payments.map((p) => {
                // Matches the API's rule: REJECTED refunds don't count against the payment.
                const committed = p.refunds
                  .filter((r) => r.status !== "REJECTED")
                  .reduce((s, r) => s.add(r.amount), new Prisma.Decimal(0));
                const refundable = p.amount.sub(committed).toNumber();
                return (
                  <li key={p.id} className="p-6">
                    <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
                      <span className="font-semibold text-gray-900 dark:text-white">{money(p.amount.toNumber())}</span>
                      <span>{p.method.replace("_", " ")}</span>
                      <span>{shortDate(p.paymentDate)}</span>
                      {p.reference && <span>Ref: {p.reference}</span>}
                      <span className="text-gray-500">recorded by {p.recordedBy.name}</span>
                      {canRefund && <span className="ml-auto"><RefundForm paymentId={p.id} refundable={refundable} /></span>}
                    </div>
                    {p.refunds.length > 0 && (
                      <ul className="mt-3 ml-4 space-y-1 text-sm">
                        {p.refunds.map((r) => (
                          <li key={r.id} className="flex flex-wrap items-center gap-3 text-gray-600 dark:text-gray-400">
                            <span>{r.refundNumber}</span>
                            <span>{money(r.amount.toNumber())}</span>
                            <span className={statusClass(r.status)}>{r.status}</span>
                            <span>{r.reason}</span>
                            <span className="text-gray-500">requested by {r.requestedBy.name}</span>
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
      </main>
    </div>
  );
}
