// @featuretrace:mastery-rules — DB side: the organisation's band, a centre's rules, and each student's (server only; the rules themselves are in mastery-rules.ts).
// Layer: service
// Data flow: PlatformSetting "masteryRules" (global) + Center.settings + AcademicProfile.masteryRules → rules per student (centre-scoped)
// Related: lib/tutoring/mastery-rules.ts, lib/tutoring/wrap-up-load.ts
// Table: PlatformSetting, Center, AcademicProfile
// Tests: tests/api/mastery-rules.test.ts
import { prisma } from "@/lib/prisma";
import { centreRules, PLATFORM_KEY, readOrgRules, readOverride, studentRules, type Bands, type MasteryRules } from "@/lib/tutoring/mastery-rules";

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

export async function orgMasteryRules(): Promise<Bands> {
  const row = await prisma.platformSetting.findUnique({ where: { key: PLATFORM_KEY }, select: { value: true } });
  return readOrgRules(row?.value ?? null);
}

/** The organisation's bands, the centre's stored value and the rules that apply in the centre. */
export async function centreMasteryRules(centreId: string): Promise<{ org: Bands; own: Partial<MasteryRules>; rules: MasteryRules }> {
  const [org, centre] = await Promise.all([
    orgMasteryRules(),
    prisma.center.findUnique({ where: { id: centreId }, select: { settings: true } }),
  ]);
  const own = readOverride(asRecord(centre?.settings ?? null)?.masteryRules);
  return { org, own, rules: centreRules(org, own) };
}

/** The rules for each of these students in this centre. */
export async function masteryRulesFor(centreId: string, studentIds: string[]): Promise<Map<string, MasteryRules>> {
  const [{ org, rules }, profiles] = await Promise.all([
    centreMasteryRules(centreId),
    prisma.academicProfile.findMany({ where: { userId: { in: studentIds } }, select: { userId: true, masteryRules: true } }),
  ]);
  const own = new Map(profiles.map((p) => [p.userId, readOverride(p.masteryRules)]));
  return new Map(studentIds.map((id) => [id, studentRules(org, rules, own.get(id) ?? {})]));
}
