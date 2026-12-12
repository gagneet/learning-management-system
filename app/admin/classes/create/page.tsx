// @featuretrace:p7-admin — New class (template F): the create form with the group-size warning inline next to the field.
// Layer: router
// Data flow: auth() (admins) → tutors in the centre → CreateClassForm → POST /api/academic/classes
// Related: app/admin/classes/create/CreateClassForm.tsx, components/tutoring/GroupSizeWarning.tsx
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { FormPage } from "@/components/templates";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import { CreateClassForm } from "./CreateClassForm";

export default async function CreateClassPage() {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.CLASS_CREATE)) {
    redirect("/dashboard");
  }

  // Fetch teachers for the center
  const teachers = await prisma.user.findMany({
    where: { centerId: user.centerId, role: "TEACHER", deactivatedAt: null },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <FormPage eyebrow={user.centerName} title="New class" description={`A class cohort with its tutor, dates and group size. Keep groups at ${EFFECTIVE_GROUP_SIZE} or fewer.`}>
      <CreateClassForm teachers={teachers} />
    </FormPage>
  );
}
