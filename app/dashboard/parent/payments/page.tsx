import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import { card, money, shortDate, statusClass, td, th } from "@/components/finance/format";

export default async function ParentPaymentsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  // Only the parent's own children, and only invoices that have been issued (not drafts).
  const children = await prisma.user.findMany({
    where: { parentId: user.id, role: "STUDENT" },
    select: {
      id: true,
      name: true,
      studentAccount: {
        select: {
          invoices: {
            where: { status: { not: "DRAFT" } },
            orderBy: { issueDate: "desc" },
            include: {
              lineItems: { orderBy: { order: "asc" } },
              payments: { orderBy: { paymentDate: "desc" }, select: { id: true, amount: true, method: true, paymentDate: true, reference: true } },
            },
          },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title="Billing & Payments"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard/parent" }, { label: "Billing & Payments" }]}
      />

      <main className="container mx-auto px-4 py-8 flex-1 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Billing &amp; Payments</h1>
          <p className="text-gray-600 dark:text-gray-400">Invoices and payment history for your children</p>
        </div>

        {children.length === 0 && <p className="text-gray-600 dark:text-gray-400">No children are linked to your account.</p>}

        {children.map((child) => {
          const invoices = child.studentAccount?.invoices ?? [];
          // Outstanding = what is actually owed on issued invoices (drafts aren't billed yet).
          const outstanding = invoices
            .filter((i) => i.status !== "CANCELLED")
            .reduce((s, i) => s + i.balance.toNumber(), 0);
          return (
            <section key={child.id} className={card} aria-labelledby={`child-${child.id}`}>
              <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-2">
                <h2 id={`child-${child.id}`} className="text-xl font-bold text-gray-900 dark:text-white">{child.name}</h2>
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Outstanding: <strong>{money(outstanding)}</strong>
                </span>
              </div>
              {invoices.length === 0 ? (
                <p className="p-6 text-sm text-gray-500">No invoices yet.</p>
              ) : (
                <ul className="divide-y divide-gray-100 dark:divide-gray-700">
                  {invoices.map((inv) => (
                    <li key={inv.id} className="p-6">
                      <details>
                        <summary className="cursor-pointer flex flex-wrap items-center gap-4 text-sm text-gray-700 dark:text-gray-300">
                          <span className="font-semibold text-gray-900 dark:text-white">{inv.invoiceNumber}</span>
                          <span>Issued {shortDate(inv.issueDate)}</span>
                          <span>Due {shortDate(inv.dueDate)}</span>
                          <span>Total {money(inv.total.toNumber())}</span>
                          <span>Balance {money(inv.balance.toNumber())}</span>
                          <span className={statusClass(inv.status)}>{inv.status}</span>
                        </summary>
                        <div className="mt-4 grid gap-6 md:grid-cols-2">
                          <table className="w-full text-left">
                            <caption className="text-left text-xs font-semibold text-gray-500 uppercase mb-1">Items</caption>
                            <thead><tr><th className={th}>Description</th><th className={th}>Qty</th><th className={th}>Amount</th></tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                              {inv.lineItems.map((l) => (
                                <tr key={l.id}>
                                  <td className={td}>{l.description}</td>
                                  <td className={td}>{l.quantity}</td>
                                  <td className={td}>{money(l.amount.toNumber())}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <table className="w-full text-left">
                            <caption className="text-left text-xs font-semibold text-gray-500 uppercase mb-1">Payments</caption>
                            <thead><tr><th className={th}>Date</th><th className={th}>Method</th><th className={th}>Amount</th></tr></thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                              {inv.payments.length === 0 && <tr><td className={td} colSpan={3}>No payments yet.</td></tr>}
                              {inv.payments.map((p) => (
                                <tr key={p.id}>
                                  <td className={td}>{shortDate(p.paymentDate)}</td>
                                  <td className={td}>{p.method.replace("_", " ")}</td>
                                  <td className={td}>{money(p.amount.toNumber())}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </main>
    </div>
  );
}
