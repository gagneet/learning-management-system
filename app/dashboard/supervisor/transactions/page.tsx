import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasAnyPermission, hasPermission, Permissions } from "@/lib/rbac";
import Header from "@/components/Header";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";
import { ActionButton } from "@/components/finance/FinanceForms";

export default async function TransactionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasAnyPermission(session, [Permissions.FINANCE_PAYMENT_VIEW, Permissions.FINANCE_REFUND_VIEW])) {
    redirect("/dashboard");
  }

  const { user } = session;
  const centreId = user.centerId;
  const canViewPayments = hasPermission(session, Permissions.FINANCE_PAYMENT_VIEW);
  const canViewRefunds = hasPermission(session, Permissions.FINANCE_REFUND_VIEW);
  const canApprove = hasPermission(session, Permissions.FINANCE_REFUND_APPROVE);

  const [payments, refunds] = await Promise.all([
    canViewPayments
      ? prisma.payment.findMany({
          where: { centreId },
          include: {
            invoice: { select: { id: true, invoiceNumber: true, studentAccount: { select: { student: { select: { name: true } } } } } },
            recordedBy: { select: { name: true } },
          },
          orderBy: { paymentDate: "desc" },
          take: 200,
        })
      : Promise.resolve([]),
    canViewRefunds
      ? prisma.refund.findMany({
          where: { centreId },
          include: {
            payment: { select: { invoice: { select: { id: true, invoiceNumber: true, studentAccount: { select: { student: { select: { name: true } } } } } } } },
            requestedBy: { select: { id: true, name: true } },
            approvedBy: { select: { name: true } },
          },
          orderBy: [{ status: "asc" }, { createdAt: "desc" }],
          take: 200,
        })
      : Promise.resolve([]),
  ]);

  const pendingCount = refunds.filter((r) => r.status === "PENDING").length;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title="Payments & Refunds"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Payments & Refunds" }]}
      />

      <main className="container mx-auto px-4 py-8 flex-1 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Payments &amp; Refunds</h1>
            <p className="text-gray-600 dark:text-gray-400">
              {pendingCount > 0 ? `${pendingCount} refund request(s) awaiting approval` : "No refunds awaiting approval"}
            </p>
          </div>
          <Link href="/dashboard/supervisor/fees" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">
            Fees &amp; invoices →
          </Link>
        </div>

        {canViewRefunds && (
          <section className={card} aria-labelledby="refunds-heading">
            <h2 id="refunds-heading" className="p-6 pb-3 text-xl font-bold text-gray-900 dark:text-white">Refunds</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className={th}>Refund</th><th className={th}>Invoice</th><th className={th}>Student</th>
                    <th className={th}>Amount</th><th className={th}>Reason</th><th className={th}>Requested</th>
                    <th className={th}>Status</th><th className={th}><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {refunds.length === 0 && <tr><td className={td} colSpan={8}>No refunds.</td></tr>}
                  {refunds.map((r) => {
                    const ownRequest = r.requestedBy.id === user.id;
                    return (
                      <tr key={r.id}>
                        <td className={td}>{r.refundNumber}</td>
                        <td className={td}>
                          <Link href={`/dashboard/supervisor/fees/invoices/${r.payment.invoice.id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                            {r.payment.invoice.invoiceNumber}
                          </Link>
                        </td>
                        <td className={td}>{r.payment.invoice.studentAccount.student.name}</td>
                        <td className={td}>{money(r.amount.toNumber())}</td>
                        <td className={td}>{r.reason}</td>
                        <td className={td}>{r.requestedBy.name} · {shortDate(r.createdAt)}</td>
                        <td className={td}>
                          <span className={statusClass(r.status)}>{r.status}</span>
                          {r.approvedBy && <div className="text-xs text-gray-500 mt-1">by {r.approvedBy.name}</div>}
                        </td>
                        <td className={td}>
                          {canApprove && r.status === "PENDING" && (
                            <ActionButton
                              url={`/api/finance/refunds/${r.id}/approve`}
                              disabled={ownRequest}
                              title={ownRequest ? "You can't approve your own refund request" : undefined}
                              confirmText={`Approve refund ${r.refundNumber} for ${money(r.amount.toNumber())}?`}
                            >
                              Approve
                            </ActionButton>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {canViewPayments && (
          <section className={card} aria-labelledby="payments-heading">
            <h2 id="payments-heading" className="p-6 pb-3 text-xl font-bold text-gray-900 dark:text-white">Payments</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 dark:bg-gray-900">
                  <tr>
                    <th className={th}>Date</th><th className={th}>Invoice</th><th className={th}>Student</th>
                    <th className={th}>Amount</th><th className={th}>Method</th><th className={th}>Reference</th><th className={th}>Recorded by</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                  {payments.length === 0 && <tr><td className={td} colSpan={7}>No payments.</td></tr>}
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className={td}>{shortDate(p.paymentDate)}</td>
                      <td className={td}>
                        <Link href={`/dashboard/supervisor/fees/invoices/${p.invoice.id}`} className="text-blue-600 dark:text-blue-400 hover:underline">
                          {p.invoice.invoiceNumber}
                        </Link>
                      </td>
                      <td className={td}>{p.invoice.studentAccount.student.name}</td>
                      <td className={td}>{money(p.amount.toNumber())}</td>
                      <td className={td}>{p.method.replace("_", " ")}</td>
                      <td className={td}>{p.reference ?? "—"}</td>
                      <td className={td}>{p.recordedBy.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
