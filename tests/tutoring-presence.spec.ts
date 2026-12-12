// @featuretrace:tutoring-presence — E2E: a student in a LIVE session reports JOIN, and active time is recorded.
// Layer: test
// Data flow: student browser → PresenceReporter → POST /api/academic/sessions/presence (centre-scoped)
// Related: components/tutoring/PresenceReporter.tsx
//          app/dashboard/student/layout.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

test.describe("TC-3 presence", () => {
  let sessionId: string | null = null;
  let previousStatus: "SCHEDULED" | "COMPLETED" | "CANCELLED" | "LIVE" = "SCHEDULED";

  test.beforeAll(async () => {
    // The seed already has student@lms.com in a live session (prisma/seed-demo-extras.ts); use it, else make one live.
    const enrolment =
      (await prisma.studentSessionEnrollment.findFirst({
        where: { student: { email: "student@lms.com" }, session: { status: "LIVE" } },
        select: { session: { select: { id: true, status: true } } },
        orderBy: { session: { startTime: "desc" } },
      })) ??
      (await prisma.studentSessionEnrollment.findFirst({
        where: { student: { email: "student@lms.com" }, session: { status: "SCHEDULED" } },
        select: { session: { select: { id: true, status: true } } },
      }));
    if (!enrolment) return;
    sessionId = enrolment.session.id;
    previousStatus = enrolment.session.status;
    if (previousStatus !== "LIVE") await prisma.session.update({ where: { id: sessionId }, data: { status: "LIVE" } });
  });

  test.afterAll(async () => {
    if (sessionId) await prisma.session.update({ where: { id: sessionId }, data: { status: previousStatus } });
  });

  test("student page sends JOIN for the live enrolment", async ({ page }) => {
    test.setTimeout(120_000);
    expect(sessionId, "seed must give student@ a live or scheduled session").toBeTruthy();
    const join = page.waitForRequest(
      (r) => r.url().endsWith("/api/academic/sessions/presence") && r.postDataJSON()?.event === "JOIN",
      { timeout: 60_000 },
    );
    await login(page, "student");
    const req = await join;
    expect(req.postDataJSON().sessionId).toBe(sessionId);
    expect((await req.response())?.status()).toBe(200);
  });
});
