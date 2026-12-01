import Link from "next/link";
import { redirect } from "next/navigation";
import { InvoiceStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import Header from "@/components/Header";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";
import { ActionButton, EditFeePlan, FeePlanForm, InvoiceForm } from "@/components/finance/FinanceForms";

const STATUSES = Object.values(InvoiceStatus);

export default async function FeesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL)) redirect("/dashboard");

  const { user } = session;
  const centreId = user.centerId;
  const canManagePlans = hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE);
  const canInvoice = hasPermission(session, Permissions.FINANCE_INVOICE_CREATE);

  const { status } = await searchParams;
  const statusFilter = STATUSES.includes(status as InvoiceStatus) ? (status as InvoiceStatus) : undefined;

  const [feePlans, invoices, students] = await Promise.all([
    prisma.feePlan.findMany({
      where: { centreId },
      include: { _count: { select: { invoices: true } } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.invoice.findMany({
      where: { centreId, ...(statusFilter ? { status: statusFilter } : {}) },
      include: { studentAccount: { include: { student: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    canInvoice
      ? prisma.user.findMany({
          where: { centerId: centreId, role: "STUDENT" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
  ]);

  const planRows = feePlans.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    amount: p.amount.toNumber(),
    currency: p.currency,
    frequency: p.frequency,
    status: p.status,
    invoiceCount: p._count.invoices,
  }));

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title="Fees & Invoices"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Fees & Invoices" }]}
      />

      <main className="container mx-auto px-4 py-8 flex-1 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Fees &amp; Invoices</h1>
            <p className="text-gray-600 dark:text-gray-400">Fee plans, invoicing and balances for your centre</p>
          </div>
          <Link href="/dashboard/supervisor/transactions" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">
            Payments &amp; refunds →
          </Link>
        </div>

        <section className={card} aria-labelledby="plans-heading">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700">
            <h2 id="plans-heading" className="text-xl font-bold text-gray-900 dark:text-white">Fee plans</h2>
          </div>
          {planRows.length === 0 ? (
            <p className="p-6 text-sm text-gray-500">No fee plans yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-700">
              {planRows.map((p) => (
                <li key={p.id} className="p-4 flex flex-wrap items-center gap-4">
                  <div className="flex-1 min-w-[12rem]">
                    <div className="font-semibold text-gray-900 dark:text-white">{p.name}</div>
                    <div className="text-sm text-gray-500">
                      {money(p.amount, p.currency)} · {p.frequency.replace("_", " ")} · {p.invoiceCount} invoice(s)
                      {p.description ? ` · ${p.description}` : ""}
                    </div>
                  </div>
                  <span className={statusClass(p.status)}>{p.status}</span>
                  {canManagePlans && (
                    <>
                      <EditFeePlan plan={p} />
                      <ActionButton
                        url={`/api/finance/fee-plans/${p.id}`}
                        method="PUT"
                        body={{ status: p.status === "ACTIVE" ? "ARCHIVED" : "ACTIVE" }}
                        confirmText={p.status === "ACTIVE" ? `Archive "${p.name}"? It can no longer be used for new invoices.` : undefined}
                      >
                        {p.status === "ACTIVE" ? "Archive" : "Reactivate"}
                      </ActionButton>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManagePlans && (
            <div className="p-6 border-t border-gray-100 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">New fee plan</h3>
              <FeePlanForm />
            </div>
          )}
        </section>

        {canInvoice && (
          <section className={`${card} p-6`} aria-labelledby="new-invoice-heading">
            <h2 id="new-invoice-heading" className="text-xl font-bold text-gray-900 dark:text-white mb-4">New invoice</h2>
            <InvoiceForm students={students} feePlans={planRows} />
          </section>
        )}

        <section className={card} aria-labelledby="invoices-heading">
          <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-3">
            <h2 id="invoices-heading" className="text-xl font-bold text-gray-900 dark:text-white mr-auto">Invoices</h2>
            <nav aria-label="Filter invoices by status" className="flex flex-wrap gap-2 text-sm">
              {[undefined, ...STATUSES].map((s) => (
                <Link
                  key={s ?? "all"}
                  href={s ? `/dashboard/supervisor/fees?status=${s}` : "/dashboard/supervisor/fees"}
                  aria-current={statusFilter === s ? "page" : undefined}
                  className={`px-3 py-1 rounded-full border ${
                    statusFilter === s
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300"
                  }`}
                >
                  {s ?? "All"}
                </Link>
              ))}
            </nav>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className={th}>Invoice</th>
                  <th className={th}>Student</th>
                  <th className={th}>Due</th>
                  <th className={th}>Total</th>
                  <th className={th}>Balance</th>
                  <th className={th}>Status</th>
                  <th className={th}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {invoices.length === 0 && (
                  <tr><td className={td} colSpan={7}>No invoices{statusFilter ? ` with status ${statusFilter}` : ""}.</td></tr>
                )}
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className={td}>
                      <Link href={`/dashboard/supervisor/fees/invoices/${inv.id}`} className="font-medium text-blue-600 dark:text-blue-400 hover:underline">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className={td}>{inv.studentAccount.student.name}</td>
                    <td className={td}>{shortDate(inv.dueDate)}</td>
                    <td className={td}>{money(inv.total.toNumber())}</td>
                    <td className={td}>{money(inv.balance.toNumber())}</td>
                    <td className={td}><span className={statusClass(inv.status)}>{inv.status}</span></td>
                    <td className={td}>
                      {canInvoice && inv.status === "DRAFT" && (
                        <ActionButton url={`/api/finance/invoices/${inv.id}`} method="PATCH" body={{ status: "SENT" }}>
                          Send
                        </ActionButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
