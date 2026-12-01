"use client";

import Link from "next/link";
import { CollapsibleSection } from "@/components/dashboard/CollapsibleSection";
import { ActionCardsSection } from "@/components/dashboard/ActionCardsSection";
import { StatTile } from "@/components/ui/Card";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";
import type { Role } from "@prisma/client";

export interface SupervisorDashboardData {
  userRole: string;
  canSeeMoney: boolean;
  centerName?: string;
  finance: { outstanding: number; outstandingInvoices: number; paidThisMonth: number; pendingRefunds: number };
  studentsCount: number;
  tutorsCount: number;
  unplacedStudents: { id: string; name: string; email: string }[];
  attendanceTrends: {
    id: string;
    title: string;
    tutorName: string;
    date: string;
    attended: number;
    totalExpected: number;
    rate: number;
  }[];
  overallAttendanceRate: number;
  tutorStats: { id: string; name: string; sessionsThisMonth: number; studentSeatsThisMonth: number }[];
  recentPayments: { id: string; amount: number; method: string; date: string; invoiceNumber: string; studentName: string }[];
}

const aud = (n: number): string => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
const th = "px-4 py-3 text-left text-xs font-medium uppercase text-gray-700 dark:text-gray-300";
const td = "px-4 py-3 text-sm text-gray-700 dark:text-gray-300";

export function SupervisorDashboardClient({ data }: { data: SupervisorDashboardData }) {
  const { finance, attendanceTrends, tutorStats, recentPayments, unplacedStudents } = data;
  // Same roles as /dashboard/tutor/students/[id]/assessment — finance admins see the list without links.
  const canPlace = ["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"].includes(data.userRole);
  // Same roles /admin/users admits; finance sees the counts without a link.
  const usersHref = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(data.userRole) ? "/admin/users" : undefined;
  const actionCards = getActionCardsForRole(data.userRole as Role, { pendingTransactionsCount: finance.pendingRefunds });

  return (
    <>
      <CollapsibleSection title="Quick Actions" icon="🚀" defaultExpanded={true} persistKey="supervisor-actions">
        <ActionCardsSection actions={actionCards} columns={3} />
      </CollapsibleSection>

      <CollapsibleSection title="Centre at a glance" icon="📊" defaultExpanded={true} persistKey="supervisor-metrics">
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Students" value={String(data.studentsCount)} href={usersHref} valueClassName="text-blue-600 dark:text-blue-400" />
          <StatTile label="Tutors" value={String(data.tutorsCount)} href={usersHref} valueClassName="text-green-600 dark:text-green-400" />
          {data.canSeeMoney ? (
            <>
              <StatTile
                label={`Outstanding (${finance.outstandingInvoices} invoices)`}
                value={aud(finance.outstanding)}
                href="/dashboard/supervisor/fees"
                valueClassName="text-orange-600 dark:text-orange-400"
              />
              <StatTile label="Paid this month" value={aud(finance.paidThisMonth)} href="/dashboard/supervisor/transactions" valueClassName="text-emerald-600 dark:text-emerald-400" />
            </>
          ) : (
            <StatTile label="Unpaid invoices" value={String(finance.outstandingInvoices)} valueClassName="text-orange-600 dark:text-orange-400" />
          )}
        </div>
        {finance.pendingRefunds > 0 && (
          <p className="mt-4 text-sm text-amber-800 dark:text-amber-300">
            {finance.pendingRefunds} refund request(s) waiting for approval —{" "}
            <Link href="/dashboard/supervisor/governance/approvals" className="underline">review</Link>
          </p>
        )}

        {unplacedStudents.length > 0 && (
          <div className="mt-6 rounded-lg border border-yellow-200 bg-yellow-50 p-6 dark:border-yellow-800 dark:bg-yellow-900/20">
            <h3 className="mb-2 text-lg font-bold text-yellow-900 dark:text-yellow-200">Students without a level placement</h3>
            <p className="mb-4 text-sm text-yellow-800 dark:text-yellow-300">
              They get generic session plans until a tutor places them at a level after a diagnostic assessment.
            </p>
            <ul className="space-y-1 text-sm">
              {unplacedStudents.map((s) => (
                <li key={s.id} className="text-gray-900 dark:text-white">
                  {canPlace ? (
                    <Link
                      href={`/dashboard/tutor/students/${s.id}/assessment`}
                      className="inline-flex min-h-11 items-center gap-2 font-semibold text-blue-800 underline dark:text-blue-200"
                    >
                      {s.name}
                    </Link>
                  ) : (
                    s.name
                  )}{" "}
                  <span className="text-gray-700 dark:text-gray-300">{s.email}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CollapsibleSection>

      <CollapsibleSection
        title="Attendance"
        icon="📅"
        badge={attendanceTrends.length ? `${data.overallAttendanceRate.toFixed(0)}%` : undefined}
        defaultExpanded={false}
        persistKey="supervisor-attendance"
      >
        {attendanceTrends.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700">
                <tr>
                  <th className={th}>Session</th>
                  <th className={th}>Tutor</th>
                  <th className={th}>Date</th>
                  <th className={th}>Present</th>
                  <th className={th}>Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {attendanceTrends.map((t) => (
                  <tr key={t.id}>
                    <td className={td}>{t.title}</td>
                    <td className={td}>{t.tutorName}</td>
                    <td className={td}>{new Date(t.date).toLocaleDateString("en-AU")}</td>
                    <td className={td}>{t.attended} / {t.totalExpected}</td>
                    <td className={`${td} font-semibold ${t.rate >= 80 ? "text-green-700 dark:text-green-400" : t.rate >= 60 ? "text-yellow-700 dark:text-yellow-400" : "text-red-700 dark:text-red-400"}`}>
                      {t.rate.toFixed(0)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-4 py-4 text-center text-gray-600 dark:text-gray-400">No completed sessions yet.</p>
        )}
      </CollapsibleSection>

      <CollapsibleSection title="Tutors this month" icon="👩‍🏫" defaultExpanded={false} persistKey="supervisor-tutors">
        <div className="mt-4 overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className={th}>Tutor</th>
                <th className={th}>Sessions</th>
                <th className={th}>Student places</th>
                <th className={th}>Average group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {tutorStats.map((t) => (
                <tr key={t.id}>
                  <td className={td}>{t.name}</td>
                  <td className={td}>{t.sessionsThisMonth}</td>
                  <td className={td}>{t.studentSeatsThisMonth}</td>
                  <td className={td}>{t.sessionsThisMonth ? (t.studentSeatsThisMonth / t.sessionsThisMonth).toFixed(1) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleSection>

      {data.canSeeMoney && (
      <CollapsibleSection title="Recent payments" icon="💳" defaultExpanded={false} persistKey="supervisor-payments">
          {recentPayments.length ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className={th}>Date</th>
                    <th className={th}>Student</th>
                    <th className={th}>Invoice</th>
                    <th className={th}>Method</th>
                    <th className={th}>Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {recentPayments.map((p) => (
                    <tr key={p.id}>
                      <td className={td}>{new Date(p.date).toLocaleDateString("en-AU")}</td>
                      <td className={td}>{p.studentName}</td>
                      <td className={td}>{p.invoiceNumber}</td>
                      <td className={td}>{p.method.replace(/_/g, " ").toLowerCase()}</td>
                      <td className={`${td} font-semibold`}>{aud(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-4 py-4 text-center text-gray-600 dark:text-gray-400">No payments recorded yet.</p>
          )}
        </CollapsibleSection>
      )}
    </>
  );
}
