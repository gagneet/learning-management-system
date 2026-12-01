// @featuretrace:tutoring-workspace — "My session": the signed-in student's own plan; any other enrolment is a 404.
// Layer: frontend
// Data flow: auth() → loadStudentWorkspace(own enrolment only) → StudentWorkspace (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          components/tutoring/StudentWorkspace.tsx
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StudentWorkspace from "@/components/tutoring/StudentWorkspace";
import { loadStudentWorkspace } from "@/lib/tutoring/workspace";
import PageCrumb from "@/components/navigation/PageCrumb";

export default async function StudentSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { sessionId } = await params;
  const ws = await loadStudentWorkspace(prisma, user, sessionId);
  if (!ws) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
      <PageCrumb label={ws.session.title} />
      <main id="main-content" className="container mx-auto flex-1 px-4 py-8">
        <StudentWorkspace ws={ws} />
      </main>
    </div>
  );
}
