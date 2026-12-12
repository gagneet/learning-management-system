// @featuretrace:people — R2-5a/b: a person's page: details, family links, starting levels; for staff: role (upward → approval),
// hand over sessions and marking; deactivate.
// Layer: frontend
// AUD-security-10: staff can't change a password-holder's email (read-only field); a super admin gets Password reset (any centre).
// Data flow: session + id → prisma.user (same centre unless SUPER_ADMIN, read-only then) → PeopleForms (centre-scoped; the reset is global)
// Related: app/admin/users/PeopleForms.tsx, app/api/v1/people/[id]/route.ts, app/api/v1/families/[id]/students/route.ts
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { FAMILY_MANAGERS, FAMILY_ROLES, schoolYearOf, schoolYearWord } from "@/lib/people";
import { roleLabel } from "@/lib/navigation";
import { FormPage, FormSection } from "@/components/templates";
import { RoleChip } from "@/components/ui/RoleChip";
import PageCrumb from "@/components/navigation/PageCrumb";
import { ActiveToggle, AddStudentForm, EditPersonForm, HandoverForm, InviteButton, ResetButton, RoleForm } from "../PeopleForms";
import { accountBlock, canAssignRole, isStaffRole, roleChangeOf, STAFF_MANAGERS, STAFF_ROLES } from "@/lib/staff";
import { heldWork } from "@/lib/staff-db";
import { ownPasswordSet } from "@/lib/people-db";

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
      id: true, name: true, email: true, phone: true, role: true, centerId: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true, createdAt: true, passwordChangedAt: true,
      center: { select: { name: true } },
      parent: { select: { id: true, name: true } },
      children: { select: { id: true, name: true, dateOfBirth: true, foundationYear: true, deactivatedAt: true }, orderBy: { name: "asc" } },
    },
  });
  if (!p || (p.centerId !== user.centerId && user.role !== "SUPER_ADMIN")) notFound();

  const tz = await centreTimezone(p.centerId);
  const todayKey = dayKeyInZone(new Date(), tz);
  const thisYear = Number(todayKey.slice(0, 4));
  // Families in your own centre are edited here (centre admin, supervisor); staff by a centre admin (R2-5b), a centre admin's
  // role and account by a super admin; another centre is read-only (the centre comes from your sign-in).
  const sameCentre = p.centerId === user.centerId;
  const isStaff = isStaffRole(p.role);
  const staffManager = STAFF_MANAGERS.includes(user.role as Role);
  const peerAdmin = p.role === "CENTER_ADMIN" && user.role !== "SUPER_ADMIN" && p.id !== user.id;
  const editable = sameCentre && !peerAdmin && ((FAMILY_ROLES as readonly string[]).includes(p.role) || (isStaff && staffManager));
  const accountControl = editable;
  const kind = p.role === "PARENT" ? "PARENT" : p.role === "STUDENT" ? "STUDENT" : "STAFF";
  const now = new Date();
  const staffTools = isStaff && accountControl && p.id !== user.id;
  const [held, pendingRole, colleagues] = staffTools
    ? await Promise.all([
        heldWork(prisma, p.id, p.centerId, now),
        prisma.approvalRequest.findFirst({
          where: { type: "ROLE_CHANGE", resourceType: "User", resourceId: p.id, status: "PENDING", expiresAt: { gt: now } },
          select: { requestedByName: true, metadata: true },
        }),
        prisma.user.findMany({
          where: { centerId: p.centerId, deactivatedAt: null, id: { not: p.id }, role: { in: ["TEACHER", "ASSESSOR", "CENTER_SUPERVISOR", "CENTER_ADMIN"] } },
          select: { id: true, name: true, role: true },
          orderBy: { name: "asc" },
        }),
      ])
    : [null, null, []];
  // R2-5c: the latest invitation, for "Send invitation" / "Send a new link" (the reset) and its state.
  const lastInvite = accountControl && p.id !== user.id
    ? await prisma.invitation.findFirst({ where: { userId: p.id }, orderBy: { createdAt: "desc" }, select: { createdAt: true, expiresAt: true, usedAt: true } })
    : null;
  // A-M1: once they have their own password, a new link goes to their email only.
  const superAdmin = user.role === "SUPER_ADMIN";
  const passwordSet = (accountControl || superAdmin) && p.id !== user.id ? await ownPasswordSet(p) : false;
  // AUD-security-10: only a super admin changes the email of someone who has their own password.
  const emailLocked = passwordSet && !superAdmin;
  const canReset = superAdmin && passwordSet && !p.deactivatedAt && !accountBlock({ id: user.id, role: user.role as Role }, p);
  const pendingMove = pendingRole ? roleChangeOf(pendingRole.metadata) : null;
  const roleOptions = STAFF_ROLES.filter((r) => r === p.role || canAssignRole(user.role as Role, r)).map((r) => ({ value: r, label: roleLabel(r) }));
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
            emailLocked={emailLocked}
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
        <FormSection title="Add a student" description="When the parent first signs in (from their invitation), their home asks them to choose photo and recording permissions for each child.">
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

      {staffTools && (
        <FormSection title="Role" as="section" description="Moving someone down applies at once. Moving them up waits for another admin's approval.">
          {pendingMove && (
            <p role="status" className="text-sm text-ink dark:text-white">
              Waiting for approval: {roleLabel(pendingMove.from)} → {roleLabel(pendingMove.to)} (asked by {pendingRole?.requestedByName}).
            </p>
          )}
          {!p.deactivatedAt && <RoleForm personId={p.id} current={p.role} roles={roleOptions} />}
        </FormSection>
      )}

      {staffTools && held && (held.sessions > 0 || held.marking > 0) && (
        <FormSection title="Hand over" as="section" description="Before they leave, move their upcoming sessions and the marking they have opened to colleagues. Sessions that clash with the colleague's own stay put and are named.">
          <HandoverForm
            personId={p.id}
            sessions={held.sessions}
            marking={held.marking}
            tutors={colleagues.filter((c) => c.role !== "ASSESSOR")}
            markers={colleagues}
          />
        </FormSection>
      )}

      {accountControl && p.id !== user.id && !p.deactivatedAt && (
        <FormSection
          title="Sign-in"
          as="section"
          description={passwordSet
            ? "They have their own password. A new link (to reset a forgotten password) is emailed to them only, never shown here; it stops any older link working. While this site doesn't send email, they can't be sent one."
            : "They choose their own password from an invitation link (it works once, for 7 days). Sending a new link stops any older link working."}
        >
          {lastInvite && (
            <p className="text-sm text-ink-2 dark:text-gray-300">
              {lastInvite.usedAt
                ? `Password set from an invitation on ${formatInZone(lastInvite.usedAt, tz, "date")}.`
                : lastInvite.expiresAt > now
                  ? `Invitation sent ${formatInZone(lastInvite.createdAt, tz, "date")}; it works until ${formatInZone(lastInvite.expiresAt, tz, "date")}.`
                  : `The last invitation (${formatInZone(lastInvite.createdAt, tz, "date")}) has expired or was replaced.`}
            </p>
          )}
          <InviteButton personId={p.id} name={p.name} again={!!lastInvite} passwordSet={passwordSet} />
        </FormSection>
      )}

      {canReset && (
        <FormSection
          title="Password reset"
          as="section"
          description="For a person who has forgotten their password while this site doesn't send email. The link is shown to you once; give it to them yourself. It stops any older link working, is recorded in the audit log, and they are told in the app."
        >
          <ResetButton personId={p.id} name={p.name} />
        </FormSection>
      )}

      {accountControl && p.id !== user.id && (
        <FormSection title="Account" as="section" description="Deactivating stops sign-in and removes them from pickers. Nothing is deleted.">
          <ActiveToggle personId={p.id} name={p.name} active={!p.deactivatedAt} />
        </FormSection>
      )}
    </FormPage>
  );
}
