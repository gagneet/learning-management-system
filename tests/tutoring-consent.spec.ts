// @featuretrace:tutoring-consent — E2E: a parent allows and withdraws a permission for their child; the ledger keeps both.
// Layer: test
// Data flow: parent browser → /dashboard/parent/permissions → POST /api/v1/consents → GuardianConsent
// Related: components/tutoring/ConsentSettings.tsx
//          app/dashboard/parent/permissions/page.tsx
import { test, expect } from "@playwright/test";
import { prisma } from "@/lib/prisma";
import { login } from "./helpers/login";

test.describe("TC-9 parent permissions", () => {
  const startedAt = new Date();
  let child: { id: string; name: string | null } | null = null;

  test.beforeAll(async () => {
    child = await prisma.user.findFirst({ where: { parent: { email: "parent1@lms.com" }, role: "STUDENT" }, select: { id: true, name: true }, orderBy: { name: "asc" } });
  });

  test.afterAll(async () => {
    if (!child) return;
    // Put the child's recording consent back as it was before the test.
    const before = await prisma.guardianConsent.findFirst({ where: { studentId: child.id, kind: "RECORDING", recordedAt: { lt: startedAt } }, orderBy: { recordedAt: "desc" } });
    await prisma.guardianConsent.deleteMany({ where: { studentId: child.id, kind: "RECORDING", recordedAt: { gte: startedAt } } });
    if (before) await prisma.guardianConsent.update({ where: { id: before.id }, data: { withdrawnAt: before.withdrawnAt && before.withdrawnAt < startedAt ? before.withdrawnAt : null } });
  });

  test("a parent switches recordings off and on again for a child", async ({ page }) => {
    expect(child, "seed must give parent1@ a child").toBeTruthy();
    await login(page, "parent1");
    await page.goto("/dashboard/parent/permissions");
    const toggle = page.getByRole("switch", { name: `Session recordings for ${child!.name}` });
    const start = (await toggle.getAttribute("aria-checked")) === "true";

    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", String(!start), { timeout: 15_000 });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-checked", String(start), { timeout: 15_000 });

    const rows = await prisma.guardianConsent.findMany({ where: { studentId: child!.id, kind: "RECORDING", recordedAt: { gte: startedAt } } });
    expect(rows.map((r) => r.granted).sort()).toEqual([false, true]);
  });
});
