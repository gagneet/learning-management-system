// @featuretrace:people — R2-5a: a person's page: details (editable for a family in your centre), family links, starting levels, deactivate.
// Layer: frontend
// Data flow: session + id → prisma.user (same centre unless SUPER_ADMIN, read-only then) → PeopleForms (centre-scoped)
// Related: app/admin/users/PeopleForms.tsx, app/api/v1/people/[id]/route.ts, app/api/v1/families/[id]/students/route.ts
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { dayKey } from "@/lib/student-home";
import { FAMILY_MANAGERS, FAMILY_ROLES, schoolYearOf, schoolYearWord } from "@/lib/people";
import { roleLabel } from "@/lib/navigation";
import { FormPage, FormSection } from "@/components/templates";
import { RoleChip } from "@/components/ui/RoleChip";
import PageCrumb from "@/components/navigation/PageCrumb";
import { ActiveToggle, AddStudentForm, EditPersonForm } from "../PeopleForms";

const link = "font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300";

export default async function PersonPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!FAMILY_MANAGERS.includes(user.role as Role)) redirect("/dashboard");
  const { id } = await params;
  const { added } = await searchParams;

  const p = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true, name: true, email: true, phone: true, role: true, centerId: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true, createdAt: true,
      center: { select: { name: true } },
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true }, orderBy: { name: "asc" } },
    },
  });
  if (!p || (p.centerId !== user.centerId && user.role !== "SUPER_ADMIN")) notFound();

  const tz = await centreTimezone(p.centerId);
  const todayKey = dayKey(new Date(), tz);
  const thisYear = Number(todayKey.slice(0, 4));
  // Families in your own centre are edited here; staff are R2-5b; another centre is read-only (the centre comes from your sign-in).
  const editable = p.centerId === user.centerId && (FAMILY_ROLES as readonly string[]).includes(p.role);
  const kind = p.role === "PARENT" ? "PARENT" : "STUDENT";
  const year = schoolYearOf(p.foundationYear, thisYear);
  const dob = p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null;

  return (
    <FormPage
      eyebrow={<Link href="/admin/users" className={link}>Users</Link>}
      title={p.name}
      description={
        <span className="inline-flex flex-wrap items-center gap-2">
          <RoleChip role={p.role} />
          {p.deactivatedAt ? <span className="text-ink-2 dark:text-gray-300">Deactivated {formatInZone(p.deactivatedAt, tz, "date")}</span> : null}
          <span className="text-ink-2 dark:text-gray-300">{p.center.name}</span>
        </span>
      }
    >
      <PageCrumb label={p.name} />
      {added === "family" && (
        <p role="status" className="rounded-card border border-line bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800">
          Family added. Add their children below.
        </p>
      )}

      <FormSection title="Details">
        {editable ? (
          <EditPersonForm
            personId={p.id}
            kind={kind}
            todayKey={todayKey}
            values={{ name: p.name, email: p.email, phone: p.phone, dateOfBirth: dob, schoolYear: year }}
          />
        ) : (
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-ink-2 dark:text-gray-300">Email</dt><dd>{p.email}</dd>
            <dt className="text-ink-2 dark:text-gray-300">Role</dt><dd>{roleLabel(p.role)}</dd>
            {p.phone && (<><dt className="text-ink-2 dark:text-gray-300">Phone</dt><dd>{p.phone}</dd></>)}
            {dob && (<><dt className="text-ink-2 dark:text-gray-300">Date of birth</dt><dd>{formatInZone(p.dateOfBirth, "UTC", "date")}</dd></>)}
            <dt className="text-ink-2 dark:text-gray-300">Added</dt><dd>{formatInZone(p.createdAt, tz, "date")}</dd>
          </dl>
        )}
      </FormSection>

      {p.role === "PARENT" && (
        <FormSection title="Children" as="section">
          {p.children.length === 0 ? (
            <p className="text-sm text-ink-2 dark:text-gray-300">No children yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {p.children.map((c) => {
                const y = schoolYearOf(c.foundationYear, thisYear);
                return (
                  <li key={c.id} className="text-sm">
                    <Link href={`/admin/users/${c.id}`} className={link}>{c.name}</Link>
                    <span className="text-ink-2 dark:text-gray-300">
                      {y !== null ? ` · ${schoolYearWord(y)}` : ""}
                      {c.deactivatedAt ? " · deactivated" : ""}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </FormSection>
      )}
      {p.role === "PARENT" && editable && !p.deactivatedAt && (
        <FormSection title="Add a student" description="The parent gives consents (photos, recording) on their Permissions page once they can sign in.">
          <AddStudentForm parentId={p.id} todayKey={todayKey} />
        </FormSection>
      )}

      {p.role === "STUDENT" && (
        <FormSection title="Family and levels" as="section">
          <p className="text-sm">
            {p.parent ? (<>Parent: <Link href={`/admin/users/${p.parent.id}`} className={link}>{p.parent.name}</Link></>) : "No parent linked."}
          </p>
          {p.centerId === user.centerId && !p.deactivatedAt && (
            <p className="text-sm">
              <Link href={`/dashboard/tutor/students/${p.id}/checks`} className={link}>Set starting levels with a Starting Point Check</Link>
            </p>
          )}
        </FormSection>
      )}

      {editable && p.id !== user.id && (
        <FormSection title="Account" as="section" description="Deactivating stops sign-in and removes them from pickers. Nothing is deleted.">
          <ActiveToggle personId={p.id} name={p.name} active={!p.deactivatedAt} />
        </FormSection>
      )}
    </FormPage>
  );
}
