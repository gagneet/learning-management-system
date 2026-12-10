// @featuretrace:lesson-plans — The student's online lesson (LP-3), from a plan item (?item=) or the level's lesson page; no plan → straight to the Quick Check.
// Layer: frontend
// Data flow: auth() (student) → loadStudentLesson (own level or own plan item, own centre) → studentView(plan) only → StudentLessonClient (centre-scoped)
// Related: lib/curriculum/student-lesson-db.ts
//          app/dashboard/student/lessons/[lessonId]/StudentLessonClient.tsx
//          components/tutoring/StudentWorkspace.tsx
// Tests: tests/api/student-lesson-page.test.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { studentView } from "@/lib/curriculum/lesson-plan";
import { loadStudentLesson } from "@/lib/curriculum/student-lesson-db";
import { studentContext } from "@/lib/student-context";
import { ENDED_FOR_STUDENT } from "@/lib/tutoring/session-end";
import PageCrumb from "@/components/navigation/PageCrumb";
import StudentLessonClient from "./StudentLessonClient";

export default async function StudentLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ lessonId: string }>;
  searchParams: Promise<{ item?: string }>;
}) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const [{ lessonId }, { item: itemParam }] = await Promise.all([params, searchParams]);
  const found = await loadStudentLesson(user, lessonId, itemParam ?? null);
  if (!found) redirect("/dashboard/student/assessment");

  const { item, placementId, lesson } = found;
  const backHref = item
    ? `/dashboard/student/session/${item.sessionId}`
    : placementId
      ? `/dashboard/student/assessment/${placementId}/lesson/${lesson.id}`
      : "/dashboard/student/assessment";
  // From a plan item the Quick Check is filed under the session; from the level page it leads back to the lesson page.
  const quickCheckHref = found.quickCheckId
    ? `/dashboard/student/exercises/${found.quickCheckId}?${item ? `enrollment=${item.enrollmentId}` : `back=${encodeURIComponent(backHref)}`}`
    : null;
  // Read, but don't submit, when the session isn't running or the tutor finished it for this student.
  const readOnlyNote = item && !item.canWork ? (item.ended ? `${ENDED_FOR_STUDENT} You can still read the lesson.` : "Your session isn't running, so you can read the lesson but not hand anything in.") : null;
  const openQuickCheck = readOnlyNote ? null : quickCheckHref;

  if (!found.plan) redirect(openQuickCheck ?? backHref);

  const { tier } = await studentContext(user);
  return (
    <>
      <PageCrumb label={lesson.title} />
      <StudentLessonClient
        lessonId={lessonId}
        title={lesson.title}
        subject={lesson.subject}
        plan={studentView(found.plan)}
        tier={tier}
        itemId={item?.id ?? null}
        quickCheckHref={openQuickCheck}
        readOnlyNote={readOnlyNote}
        backHref={backHref}
      />
    </>
  );
}
