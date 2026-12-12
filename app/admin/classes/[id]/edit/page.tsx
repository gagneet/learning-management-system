// @featuretrace:admin-screens — R2-12: edit a class: one h1 (the class name), its details and "Students in this class".
// Layer: router
// Data flow: auth() (admins, centre-scoped) → class + members, the centre's tutors and students → EditClassForm + StudentManagement
// Related: app/admin/classes/[id]/edit/EditClassForm.tsx, app/admin/classes/[id]/edit/StudentManagement.tsx
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PageBody } from "@/components/templates";
import { PageHeader } from "@/components/ui/PageHeader";
import { EditClassForm } from "./EditClassForm";
import { StudentManagement } from "./StudentManagement";

export default async function EditClassPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!hasPermission(session, Permissions.CLASS_UPDATE)) {
    redirect("/dashboard");
  }

  const [classData, teachers, students] = await Promise.all([
    prisma.classCohort.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            student: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
      },
    }),
    prisma.user.findMany({
      where: {
        centerId: user.centerId,
        role: "TEACHER",
        deactivatedAt: null,
      },
      select: { id: true, name: true },
    }),
    prisma.user.findMany({
      where: {
        centerId: user.centerId,
        role: "STUDENT",
        deactivatedAt: null,
      },
      select: { id: true, name: true, email: true },
    }),
  ]);

  if (!classData || (user.role !== "SUPER_ADMIN" && classData.centreId !== user.centerId)) {
    notFound();
  }

  const card = "rounded-card border border-line bg-white p-6 dark:border-gray-700 dark:bg-gray-800";
  return (
    <PageBody>
      <PageHeader eyebrow="Edit class" title={classData.name} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <section aria-labelledby="details-title" className={card}>
          <h2 id="details-title" className="mb-6 text-lg font-semibold text-ink dark:text-white">Class details</h2>
          <EditClassForm classData={classData} teachers={teachers} />
        </section>
        <section aria-labelledby="students-title" className={card}>
          <h2 id="students-title" className="mb-6 text-lg font-semibold text-ink dark:text-white">Students in this class</h2>
          <StudentManagement classId={id} currentMembers={classData.members} allStudents={students} />
        </section>
      </div>
    </PageBody>
  );
}
