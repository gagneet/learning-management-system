// @featuretrace:centre-time — E2E (WF-1): one session shows the same start time on the register, the student's session page and
// My Sessions, with the server on UTC and the browser in India.
// Layer: test
// Data flow: seeded LIVE session (teacher@lms.com) → register header · /dashboard/student/session/[id] · /dashboard/student/sessions (centre-scoped)
// Related: lib/academic/timezone.ts (formatInZone)
//          app/dashboard/tutor/attendance/[sessionId]/page.tsx
//          components/tutoring/StudentWorkspace.tsx
//          app/dashboard/student/sessions/page.tsx
//          tasks/archive/workflow/WF-1-centre-time-everywhere.md
// Run with the server on UTC: TZ=UTC npx playwright test tests/centre-time.spec.ts (the browser zone is set below).
import { test, expect } from "./helpers/test";
import { prisma } from "@/lib/prisma";
import { formatInZone } from "@/lib/academic/timezone";
import { settled } from "./helpers/settled";
import { login, USERS } from "./helpers/login";

type StudentKey = "student" | "student2" | "student3" | "student4";
const STUDENTS: StudentKey[] = ["student", "student2", "student3", "student4"];

// A device in India: unzoned client formatting would show 10:55 am for a 4:25 pm Sydney session.
test.use({ timezoneId: "Asia/Kolkata" });

test("one session shows the centre's start time on every screen", async ({ browser }) => {
  const enrolment = await prisma.studentSessionEnrollment.findFirst({
    where: { student: { email: { in: STUDENTS.map((k) => USERS[k][0]) } }, session: { status: "LIVE", tutor: { email: USERS.teacher[0] } } },
    select: { student: { select: { email: true } }, session: { select: { id: true, startTime: true, centre: { select: { timezone: true } } } } },
  });
  expect(enrolment, "seed must give teacher@ a LIVE session with a demo student: run npm run db:seed").toBeTruthy();
  if (!enrolment) return;
  const { id, startTime, centre } = enrolment.session;
  // "4:25 pm": compare without the space ICU may put before am/pm.
  const expected = formatInZone(startTime, centre.timezone, "time").replace(/\s/g, "");
  const squash = (s: string) => s.replace(/\s/g, "");
  const who = STUDENTS.find((k) => USERS[k][0] === enrolment.student.email) ?? "student";

  const tutor = await browser.newPage();
  await login(tutor, "teacher");
  await tutor.goto(`/dashboard/tutor/attendance/${id}`);
  await settled(tutor); // a page from browser.newPage() has no settling goto
  expect(squash(await tutor.locator("body").innerText())).toContain(expected);
  await tutor.close();

  const student = await browser.newPage();
  await login(student, who);
  await student.goto(`/dashboard/student/session/${id}`);
  await settled(student);
  expect(squash(await student.locator("body").innerText())).toContain(expected);
  await student.goto("/dashboard/student/sessions");
  await settled(student);
  expect(squash(await student.locator("body").innerText())).toContain(expected);
  await student.close();
});
