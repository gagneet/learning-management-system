// @featuretrace:tutoring-workspace — "My session" (template E): the signed-in student's own plan; any other enrolment is a 404.
// Layer: frontend
// Data flow: auth() → loadStudentWorkspace(own enrolment only) + studentContext (tier) → StudentWorkspace (centre-scoped)
// Related: lib/tutoring/workspace.ts
//          components/tutoring/StudentWorkspace.tsx
//          lib/student-context.ts
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import StudentWorkspace from "@/components/tutoring/StudentWorkspace";
import { loadStudentWorkspace } from "@/lib/tutoring/workspace";
import { studentContext } from "@/lib/student-context";
import { PageBody } from "@/components/templates";
import PageCrumb from "@/components/navigation/PageCrumb";

export default async function StudentSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const { sessionId } = await params;
  const [ws, ctx] = await Promise.all([loadStudentWorkspace(prisma, user, sessionId), studentContext(user)]);
  if (!ws) notFound();

  return (
    <PageBody audience={ctx.audience} className="mx-auto w-full max-w-[1360px]" width="full">
      <PageCrumb label={ws.session.title} />
      <StudentWorkspace ws={ws} />
    </PageBody>
  );
}
