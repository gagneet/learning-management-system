// @featuretrace:admin-screens — R2-12: super admin Home in the AetherLearn style: centres with counts, health, things waiting
// for a decision across centres, recent admin sign-ins, then the role's action cards. Pure view: no hooks, no data fetching.
// Layer: frontend
// Data flow: app/dashboard/page.tsx (Prisma, every centre) → SuperAdminHomeProps → this view (global)
// Related: app/dashboard/page.tsx, components/ui/Card.tsx, components/dashboard/ActionCardsSection.tsx
// Tests: tests/api/admin-screens.test.ts
import Link from "next/link";
import { PageBody, DataTable, TD, TH } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/Card";
import { Banner } from "@/components/ui/Banner";
import { ActionCardsSection, type ActionCard } from "@/components/dashboard/ActionCardsSection";
import { label } from "@/components/tickets/ticketUi";
import { roleLabel } from "@/lib/navigation";

export interface SuperAdminHomeProps {
  version: string;
  dbOk: boolean;
  centres: { id: string; name: string; students: number; tutors: number; classes: number }[];
  /** Newest first; `when` already in the sign-in's centre time. */
  signIns: { id: string; name: string; email: string; role: string; centre: string; when: string; success: boolean }[];
  /** Pending approvals in every centre, oldest first. */
  decisions: { id: string; type: string; centre: string; requestedBy: string; age: string }[];
  /** Published courses with no lessons (R2-12 row 6). */
  emptyPublished: number;
  actions: ActionCard[];
}

const APPROVALS = "/dashboard/supervisor/governance/approvals";
const H2 = "text-lg font-semibold text-ink dark:text-white";
const LINK = "text-[13px] font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300";
const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

export function SuperAdminHome({ version, dbOk, centres, signIns, decisions, emptyPublished, actions }: SuperAdminHomeProps) {
  const students = centres.reduce((a, c) => a + c.students, 0);
  const tutors = centres.reduce((a, c) => a + c.tutors, 0);
  const waiting = decisions.length + (emptyPublished > 0 ? 1 : 0);

  return (
    <PageBody>
      <PageHeader eyebrow={`All centres · Version ${version}`} title="Platform overview" description="Every centre at a glance: who is here, what is waiting for you, and who signed in." />

      {!dbOk && <Banner tone="danger" title="Database unreachable.">Figures on this page may be missing until it is back.</Banner>}

      <section aria-label="Key figures" className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-5">
        <StatTile label="Centres" value={centres.length} />
        <StatTile label="Students" value={students} href="/admin/users?role=STUDENT" />
        <StatTile label="Tutors" value={tutors} href="/admin/users?role=TEACHER" />
        <StatTile label="Waiting for a decision" value={waiting} href={decisions.length > 0 ? APPROVALS : undefined} tone={waiting > 0 ? "alert" : "default"} />
        <StatTile label="Database" value={dbOk ? "Connected" : "Unreachable"} tone={dbOk ? "default" : "alert"} delta={`Version ${version}`} />
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section aria-labelledby="centres-title" className="flex flex-col gap-3">
          <h2 id="centres-title" className={H2}>Centres</h2>
          {centres.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">No centres yet.</p>
          ) : (
            <DataTable caption="Centres with their students, tutors and classes" minWidth={420}>
              <thead>
                <tr>
                  <th scope="col" className={TH}>Centre</th>
                  <th scope="col" className={`${TH} text-right`}>Students</th>
                  <th scope="col" className={`${TH} text-right`}>Tutors</th>
                  <th scope="col" className={`${TH} text-right`}>Classes</th>
                </tr>
              </thead>
              <tbody>
                {centres.map((c) => (
                  <tr key={c.id}>
                    <th scope="row" className={`${TD} text-left font-medium`}>{c.name}</th>
                    <td className={`${TD} text-right font-mono`}>{c.students}</td>
                    <td className={`${TD} text-right font-mono`}>{c.tutors}</td>
                    <td className={`${TD} text-right font-mono`}>{c.classes}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </section>

        <section aria-labelledby="decisions-title" className="flex flex-col gap-3">
          <div className="flex items-baseline gap-3">
            <h2 id="decisions-title" className={`${H2} flex-1`}>Needs a decision</h2>
            <Link href={APPROVALS} className={LINK}>All approvals</Link>
          </div>
          {waiting === 0 ? (
            <p className="rounded-card border border-line bg-white px-5 py-4 text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">Nothing is waiting for a decision.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line-soft rounded-card border border-line bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800">
              {decisions.map((d) => (
                <li key={d.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-3 text-sm">
                  <Link href={`${APPROVALS}?id=${d.id}`} className="font-semibold text-ink underline-offset-4 hover:underline dark:text-white">
                    {label(d.type)}
                  </Link>
                  <span className="flex-1 text-ink-2 dark:text-gray-300">
                    {d.centre} · asked by {d.requestedBy}
                  </span>
                  <span className="font-mono text-xs text-ink-3 dark:text-gray-400">{d.age} ago</span>
                </li>
              ))}
              {emptyPublished > 0 && (
                <li className="flex flex-wrap items-baseline gap-x-3 px-5 py-3 text-sm">
                  <Link href="/admin/courses?status=PUBLISHED" className="font-semibold text-ink underline-offset-4 hover:underline dark:text-white">
                    {n(emptyPublished, "published course")} with no lessons
                  </Link>
                  <span className="text-ink-2 dark:text-gray-300">Add lessons or move to draft</span>
                </li>
              )}
            </ul>
          )}
        </section>
      </div>

      <section aria-labelledby="signins-title" className="flex flex-col gap-3">
        <div className="flex items-baseline gap-3">
          <h2 id="signins-title" className={`${H2} flex-1`}>Recent admin sign-ins</h2>
          <Link href="/admin/login-logs" className={LINK}>All sign-ins</Link>
        </div>
        {signIns.length === 0 ? (
          <p className="text-sm text-ink-2 dark:text-gray-300">No admin sign-ins yet.</p>
        ) : (
          <DataTable caption="Recent admin sign-ins" minWidth={640}>
            <thead>
              <tr>
                <th scope="col" className={TH}>Who</th>
                <th scope="col" className={TH}>Role</th>
                <th scope="col" className={TH}>Centre</th>
                <th scope="col" className={TH}>When</th>
                <th scope="col" className={TH}>Result</th>
              </tr>
            </thead>
            <tbody>
              {signIns.map((s) => (
                <tr key={s.id}>
                  <td className={TD}>
                    <span className="font-medium">{s.name}</span>
                    <span className="block text-xs text-ink-3 dark:text-gray-400">{s.email}</span>
                  </td>
                  <td className={TD}>{roleLabel(s.role)}</td>
                  <td className={TD}>{s.centre}</td>
                  <td className={`${TD} whitespace-nowrap`}>{s.when}</td>
                  <td className={TD}>{s.success ? "Signed in" : <span className="font-medium text-[#9B2A20] dark:text-red-300">Failed</span>}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </section>

      <section aria-labelledby="actions-title" className="flex flex-col">
        <h2 id="actions-title" className={H2}>Quick Actions</h2>
        <ActionCardsSection actions={actions} columns={3} />
      </section>
    </PageBody>
  );
}
