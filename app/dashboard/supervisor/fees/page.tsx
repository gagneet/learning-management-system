// @featuretrace:list-toolkit — Fees: invoice list with status chips, search, sortable Due/Balance and pages (UX-7b; replaces take 200).
// Layer: frontend
// Data flow: searchParams → parseListParams(INVOICES_SPEC) → invoicesWhere (centre) → table
// Related: lib/list-specs.ts, components/list/*
import Link from "next/link";
import { redirect } from "next/navigation";
import { InvoiceStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission, Permissions } from "@/lib/rbac";
import { listHref, listState, parseListParams, type SearchParams } from "@/lib/list-params";
import { INVOICES_SPEC, invoicesWhere } from "@/lib/list-specs";
import ListToolbar from "@/components/list/ListToolbar";
import Pager from "@/components/list/Pager";
import EmptyState from "@/components/list/EmptyState";
import SortHeader from "@/components/list/SortHeader";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";
import { ActionButton, EditFeePlan, FeePlanForm, InvoiceForm } from "@/components/finance/FinanceForms";

const STATUSES = Object.values(InvoiceStatus);
const BASE = "/dashboard/supervisor/fees";
const ORDER = {
  created: (d: "asc" | "desc") => [{ createdAt: d }],
  due: (d: "asc" | "desc") => [{ dueDate: d }],
  balance: (d: "asc" | "desc") => [{ balance: d }, { dueDate: "asc" as const }],
};

export default async function FeesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.FINANCE_INVOICE_VIEW_ALL)) redirect("/dashboard");

  const { user } = session;
  const centreId = user.centerId;
  const canManagePlans = hasPermission(session, Permissions.FINANCE_FEE_PLAN_CREATE);
  const canInvoice = hasPermission(session, Permissions.FINANCE_INVOICE_CREATE);

  const p = parseListParams(await searchParams, INVOICES_SPEC);
  const { current, filtered, stateKey } = listState(p, INVOICES_SPEC);
  const statusFilter = p.filters.status as InvoiceStatus | undefined;
  const where = invoicesWhere(centreId, p);

  const [feePlans, invoices, students, total] = await Promise.all([
    prisma.feePlan.findMany({
      where: { centreId },
      include: { _count: { select: { invoices: true } } },
      orderBy: [{ status: "asc" }, { name: "asc" }],
    }),
    prisma.invoice.findMany({
      where,
      include: { studentAccount: { include: { student: { select: { name: true } } } } },
      orderBy: ORDER[p.sort](p.dir),
      skip: p.skip,
      take: p.take,
    }),
    canInvoice
      ? prisma.user.findMany({
          where: { centerId: centreId, role: "STUDENT" },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
        })
      : Promise.resolve([]),
    prisma.invoice.count({ where }),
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

      <main className="container mx-auto px-4 py-8 flex-1 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Fees &amp; Invoices</h1>
            <p className="text-gray-600 dark:text-gray-400">Fee plans, invoicing and balances for your centre</p>
          </div>
          <Link href="/dashboard/supervisor/transactions" className="inline-flex min-h-11 items-center text-blue-700 dark:text-blue-300 font-medium underline">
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
                  href={listHref(BASE, { ...current, status: undefined }, s ? { status: s } : {})}
                  aria-current={statusFilter === s ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center px-3 rounded-full border ${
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
          <div className="p-6 pb-0">
            <ListToolbar
              id="invoices"
              label="Invoices"
              searchLabel="Search invoice number or student"
              stateKey={stateKey}
              clearHref={BASE}
              filtered={filtered}
              total={total}
              noun={["invoice", "invoices"]}
              selects={[]}
            >
              {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
              {current.sort && <input type="hidden" name="sort" value={current.sort} />}
              {current.dir && <input type="hidden" name="dir" value={current.dir} />}
            </ListToolbar>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full text-left">
              <caption className="sr-only">Invoices. Column headers with links sort the table.</caption>
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className={th}>Invoice</th>
                  <th className={th}>Student</th>
                  <SortHeader label="Due" sortKey="due" sort={p.sort} dir={p.dir} base={BASE} current={current} className={th} />
                  <th className={th}>Total</th>
                  <SortHeader label="Balance" sortKey="balance" sort={p.sort} dir={p.dir} base={BASE} current={current} defaultDir="desc" className={th} />
                  <th className={th}>Status</th>
                  <th className={th}><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {invoices.length === 0 && (
                  <tr><td className={td} colSpan={7}><EmptyState filtered={filtered} clearHref={BASE} none="No invoices yet." /></td></tr>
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
          <div className="px-6 pb-6">
            <Pager base={BASE} current={current} page={p.page} total={total} pageSize={p.take} />
          </div>
        </section>
      </main>
    </div>
  );
}
