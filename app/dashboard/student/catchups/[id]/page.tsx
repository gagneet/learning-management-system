import { auth } from "@/lib/auth";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import CatchUpDetail from "@/components/catchups/CatchUpDetail";
import CatchUpControls from "@/components/catchups/CatchUpControls";

export default async function StudentCatchUpPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { id } = await params;
  const pkg = await prisma.catchUpPackage.findFirst({
    where: { id, studentId: user.id },
    include: { session: { select: { title: true, startTime: true } } },
  });
  if (!pkg) notFound();

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">
      <Header
        user={{ name: user.name!, email: user.email!, role: user.role }}
        title="Catch-Up"
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard/student" },
          { label: "Catch-Ups", href: "/dashboard/student/catchups" },
          { label: pkg.session.title },
        ]}
      />
      <main className="container mx-auto px-4 py-8 flex-1 max-w-3xl space-y-6">
        <CatchUpDetail
          sessionTitle={pkg.session.title}
          missedAt={pkg.session.startTime}
          status={pkg.status}
          dueDate={pkg.dueDate}
          slaDueAt={null}
          completedAt={pkg.completedAt}
          notes={pkg.notes}
          resources={pkg.resources}
        />
        <CatchUpControls id={pkg.id} status={pkg.status} isStaff={false} notes={pkg.notes} resources={pkg.resources} />
      </main>
    </div>
  );
}
