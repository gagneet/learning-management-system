// @featuretrace:people — R2-5b: "Add staff" page: the roles offered are the ones the caller may give.
// Layer: frontend
// Data flow: session (centre admin / super admin) → canAssignRole → NewStaffForm → POST /api/v1/staff (centre-scoped)
// Related: app/admin/users/PeopleForms.tsx, lib/staff.ts
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { roleLabel } from "@/lib/navigation";
import { canAssignRole, STAFF_MANAGERS, STAFF_ROLES } from "@/lib/staff";
import { FormPage, FormSection } from "@/components/templates";
import { NewStaffForm } from "../../PeopleForms";

export default async function NewStaffPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const role = session.user.role as Role;
  if (!STAFF_MANAGERS.includes(role)) redirect("/admin/users");
  const todayKey = dayKeyInZone(new Date(), await centreTimezone(session.user.centerId));
  const roles = STAFF_ROLES.filter((r) => canAssignRole(role, r)).map((r) => ({ value: r, label: roleLabel(r) }));
  return (
    <FormPage eyebrow={session.user.centerName} title="Add staff member" description="They set their own password from an invitation link.">
      <FormSection title="Staff member">
        <NewStaffForm todayKey={todayKey} roles={roles} />
      </FormSection>
    </FormPage>
  );
}
