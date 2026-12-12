import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import CatchUpDetail from "@/components/catchups/CatchUpDetail";
import CatchUpControls from "@/components/catchups/CatchUpControls";
import PageCrumb from "@/components/navigation/PageCrumb";
import { centreTimezone } from "@/lib/academic/route-helpers";

const STAFF_ROLES = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "TEACHER"];

export default async function TutorCatchUpPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (!STAFF_ROLES.includes(user.role)) redirect("/dashboard");

  const { id } = await params;
  // Same scope as PATCH /api/catchups/[id]: own centre; teachers only for sessions they tutor.
  const pkg = await prisma.catchUpPackage.findFirst({
    where: {
      id,
      ...(user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId }),
      ...(user.role === "TEACHER" ? { session: { tutorId: user.id } } : {}),
    },
    include: {
      student: { select: { id: true, name: true } },
      session: { select: { title: true, startTime: true } },
    },
  });
  if (!pkg) notFound();
  // The package's own centre (a super admin sees every centre).
  const timeZone = await centreTimezone(pkg.centreId);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <PageCrumb label={pkg.student.name} />
      <main id="main-content" className="scroll-mt-20 container mx-auto px-4 py-8 flex-1 max-w-3xl space-y-6">
        <CatchUpDetail
          studentName={pkg.student.name}
          sessionTitle={pkg.session.title}
          missedAt={pkg.session.startTime}
          status={pkg.status}
          dueDate={pkg.dueDate}
          slaDueAt={pkg.slaDueAt}
          completedAt={pkg.completedAt}
          notes={pkg.notes}
          resources={pkg.resources}
          timeZone={timeZone}
        />
        <CatchUpControls id={pkg.id} status={pkg.status} isStaff notes={pkg.notes} resources={pkg.resources} />
        <Link href={`/dashboard/tutor/students/${pkg.student.id}`} className="inline-block text-blue-600 dark:text-blue-400 hover:underline">
          View {pkg.student.name}&apos;s profile →
        </Link>
      </main>
    </div>
  );
}
