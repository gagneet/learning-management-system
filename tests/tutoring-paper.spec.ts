// @featuretrace:tutoring-paper — E2E: the tutor photographs a student's paper work in focus mode, marks it, and the file stays private.
// Layer: test
// Data flow: tutor browser → console focus → POST /api/academic/paper-work → PATCH mark; labels page → QR tags (centre-scoped)
// Related: components/tutoring/PaperUpload.tsx
//          components/tutoring/PaperMarkForm.tsx
//          app/dashboard/tutor/sessions/[id]/labels/page.tsx
import { rmSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { paperFilePath, uploadDir } from "@/lib/tutoring/paper";
import { CONSENT_POLICY_VERSION } from "@/lib/tutoring/consent";
import { login } from "./helpers/login";

// 1×1 transparent PNG.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64");

test.describe.configure({ mode: "serial" });

test.describe("TC-8 paper work", () => {
  let sessionId: string | null = null;
  let enrollmentId = "";
  let paperId = "";
  let consentId: string | null = null;
  const startedAt = new Date();

  test.beforeAll(async () => {
    const e = await prisma.studentSessionEnrollment.findFirst({
      where: { session: { tutor: { email: "teacher@lms.com" }, status: "SCHEDULED" }, student: { parentId: { not: null } } },
      select: { id: true, sessionId: true, centreId: true, student: { select: { id: true, parentId: true } } },
      orderBy: { session: { startTime: "asc" } },
    });
    sessionId = e?.sessionId ?? null;
    enrollmentId = e?.id ?? "";
    // Photos need the parent's WORK_PHOTOS consent (TC-9); give it for this run if the seed hasn't.
    if (e && !(await prisma.guardianConsent.findFirst({ where: { studentId: e.student.id, kind: "WORK_PHOTOS", granted: true, withdrawnAt: null, policyVersion: CONSENT_POLICY_VERSION } }))) {
      consentId = (
        await prisma.guardianConsent.create({
          data: { centreId: e.centreId, studentId: e.student.id, guardianId: e.student.parentId!, kind: "WORK_PHOTOS", granted: true, policyVersion: CONSENT_POLICY_VERSION },
        })
      ).id;
    }
  });

  test.afterAll(async () => {
    const rows = await prisma.paperWork.findMany({ where: { enrollmentId, createdAt: { gte: startedAt } }, select: { id: true, storageKey: true } });
    for (const r of rows) rmSync(paperFilePath(uploadDir(), r.storageKey), { force: true });
    await prisma.paperWork.deleteMany({ where: { id: { in: rows.map((r) => r.id) } } });
    if (consentId) await prisma.guardianConsent.delete({ where: { id: consentId } });
  });

  test("tutor uploads a photo in focus mode; the assessor marks it", async ({ page }) => {
    expect(sessionId, "seed must give teacher@ a scheduled session").toBeTruthy();
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/sessions/${sessionId}/live?focus=${enrollmentId}`);
    const focus = page.getByRole("region", { name: /^Focus on / });
    await focus.getByLabel(/^Photo of .*paper work$/).setInputFiles({ name: "sheet.png", mimeType: "image/png", buffer: PNG });
    await focus.getByRole("button", { name: "Upload" }).click();

    const card = focus.getByTestId("paper-work").first();
    await expect(card).toBeVisible({ timeout: 15_000 });
    paperId = (await prisma.paperWork.findFirst({ where: { enrollmentId, createdAt: { gte: startedAt } }, select: { id: true } }))!.id;

    // WF-11: Main Campus has an assessor, so paper work is theirs to mark ; the tutor's card says so.
    await expect(card).toContainText("The assessor marks paper work at your centre.");
    await expect(card.getByRole("button", { name: "Save mark" })).toHaveCount(0);

    const res = await page.request.get(`/api/academic/paper-work/${paperId}/file`);
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toBe("private, no-store");
  });

  test("the tutor's mark is refused; the assessor's is saved", async ({ page }) => {
    expect(paperId, "needs the upload from the previous test").toBeTruthy();
    const mark = { data: { score: 7, maxScore: 10, feedback: "Neat working" } };
    await login(page, "teacher");
    expect((await page.request.patch(`/api/academic/paper-work/${paperId}`, mark)).status()).toBeGreaterThanOrEqual(400);
    await page.context().clearCookies();
    await login(page, "assessor");
    expect((await page.request.patch(`/api/academic/paper-work/${paperId}`, mark)).status()).toBe(200);
    await expect.poll(async () => (await prisma.paperWork.findUnique({ where: { id: paperId } }))?.score).toBe(7);
  });

  test("another tutor cannot open the file", async ({ page }) => {
    expect(paperId, "needs the upload from the previous test").toBeTruthy();
    await login(page, "teacher2");
    expect((await page.request.get(`/api/academic/paper-work/${paperId}/file`)).status()).toBe(404);
  });

  test("labels page prints a QR tag for each student", async ({ page }) => {
    expect(sessionId, "seed must give teacher@ a scheduled session").toBeTruthy();
    await login(page, "teacher");
    await page.goto(`/dashboard/tutor/sessions/${sessionId}/labels`);
    const first = page.getByTestId("paper-label").first();
    await expect(first).toContainText(/AE-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+/);
    await expect(first.locator("svg")).toBeVisible();
  });
});
