// @featuretrace:demo-seed — R2-13: `npm run seed:check`, a read-only check that the seeded demo does not contradict itself.
// Layer: script
// Data flow: DATABASE_URL (refused for lms_production unless SEED_CHECK_ALLOW_PROD=1) → findMany only → pure checks → report,
//            exit 1 on any problem (global: every centre)
// Related: prisma/seed.ts, prisma/seed-guard.ts, prisma/seed-demo-term.ts, prisma/seed-demo-extras.ts, lib/tutoring/plan.ts
// Tests: tests/api/seed-check.test.ts
//
// Pure checks are exported for the tests; the database is only opened when the file is run directly.
import { zonedParts } from "../lib/academic/timezone";
import { unmarkedCentres } from "../prisma/seed-guard";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** The database name in a postgres URL ("lms_production"), or null. */
export function databaseName(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return decodeURIComponent(new URL(url).pathname.replace(/^\//, "")) || null;
  } catch {
    return null;
  }
}

/** Why the check will not run, or null. Read-only, but never pointed at production by accident. */
export function refusal(env: Record<string, string | undefined>): string | null {
  if (!env.DATABASE_URL) return "DATABASE_URL is not set.";
  if (databaseName(env.DATABASE_URL) === "lms_production" && env.SEED_CHECK_ALLOW_PROD !== "1") {
    return "DATABASE_URL points at lms_production. Run against a seeded test database, or set SEED_CHECK_ALLOW_PROD=1.";
  }
  return null;
}

/** "Foundation" → 0, "Year 7" → 7, anything else null. */
export function yearNumber(australianYear: string | null | undefined): number | null {
  if (!australianYear) return null;
  if (/^foundation$/i.test(australianYear.trim())) return 0;
  const m = /^year\s+(\d+)$/i.exec(australianYear.trim());
  return m ? Number(m[1]) : null;
}

/** The year range a class name promises ("Years 5–7", "Foundation to Year 2"), or null when it is named by time. */
export function yearRange(name: string): [number, number] | null {
  const m = /\b(Foundation|Years?\s+(\d+))\s*(?:–|—|-|to)\s*(?:Years?\s+)?(\d+)\b/i.exec(name);
  if (!m) return null;
  return [m[2] ? Number(m[2]) : 0, Number(m[3])];
}

export interface Problem {
  check: string;
  detail: string;
}

export function parentProblems(students: { name: string; centerId: string | null; parent: { role: string; centerId: string | null } | null }[]): Problem[] {
  return students
    .filter((s) => !s.parent || s.parent.role !== "PARENT" || s.parent.centerId !== s.centerId)
    .map((s) => ({ check: "parent", detail: `${s.name} has no parent account in their centre` }));
}

/** A member is inside the range when any of their placement levels is (a group mixes subjects). Unplaced members pass. */
export function classLevelProblems(classes: { name: string; members: { name: string; levels: number[] }[] }[]): Problem[] {
  const out: Problem[] = [];
  for (const c of classes) {
    const range = yearRange(c.name);
    if (!range) continue;
    for (const m of c.members) {
      if (m.levels.length === 0 || m.levels.some((l) => l >= range[0] && l <= range[1])) continue;
      out.push({ check: "class level", detail: `"${c.name}" has ${m.name} at ${m.levels.map((l) => (l === 0 ? "Foundation" : `Year ${l}`)).join(" / ")}` });
    }
  }
  return out;
}

/** A line that names a month ("… - February 2026") must name the invoice's own month in the centre's zone. */
export function invoiceMonthProblems(invoices: { invoiceNumber: string; issueDate: Date; timeZone: string; lines: string[] }[]): Problem[] {
  const named = new RegExp(`\\b(${MONTHS.join("|")})\\s+(\\d{4})\\b`);
  const out: Problem[] = [];
  for (const inv of invoices) {
    const p = zonedParts(inv.issueDate, inv.timeZone);
    const own = `${MONTHS[p.month]} ${p.year}`;
    for (const line of inv.lines) {
      const m = named.exec(line);
      if (m && `${m[1]} ${m[2]}` !== own) out.push({ check: "invoice month", detail: `${inv.invoiceNumber} (${own}): "${line}"` });
    }
  }
  return out;
}

/** Every level and subject with lessons has an active Level Test. */
export function levelTestProblems(lessonLevels: { ageId: string; label: string; subject: string }[], tests: { ageId: string; subject: string }[]): Problem[] {
  const has = new Set(tests.map((t) => `${t.ageId}|${t.subject}`));
  const seen = new Set<string>();
  return lessonLevels
    .filter((l) => {
      const k = `${l.ageId}|${l.subject}`;
      if (seen.has(k) || has.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((l) => ({ check: "level test", detail: `${l.subject} at ${l.label} has no Level Test` }));
}

/** A student's plan: whole five minutes per item, adding up to the session. */
export function planProblems(plans: { session: string; minutes: number; student: string; items: number[] }[]): Problem[] {
  return plans
    .filter((p) => p.items.length > 0 && (p.items.some((m) => m % 5 !== 0) || p.items.reduce((a, b) => a + b, 0) !== p.minutes))
    .map((p) => ({ check: "plan minutes", detail: `"${p.session}" (${p.minutes} min), ${p.student}: ${p.items.join(" / ")}` }));
}

async function main(): Promise<number> {
  await import("dotenv/config");
  const why = refusal(process.env);
  if (why) {
    console.error(`seed:check refused: ${why}`);
    return 2;
  }
  const { prisma } = await import("../lib/prisma");
  try {
    const centreRows = await prisma.center.findMany({ select: { id: true, name: true, slug: true, timezone: true, settings: true } });
    const centres = new Map(centreRows.map((c) => [c.id, c.timezone]));
    const [students, placements, cohorts, sessions, invoices, lessons, tests, plans] = await Promise.all([
      prisma.user.findMany({ where: { role: "STUDENT" }, select: { id: true, name: true, centerId: true, parent: { select: { role: true, centerId: true } } } }),
      prisma.studentAgeAssessment.findMany({ select: { studentId: true, currentAge: { select: { australianYear: true } } } }),
      prisma.classCohort.findMany({ select: { name: true, members: { where: { status: "ACTIVE" }, select: { studentId: true } } } }),
      prisma.session.findMany({ select: { title: true, studentEnrollments: { select: { studentId: true } } } }),
      prisma.invoice.findMany({ select: { invoiceNumber: true, issueDate: true, centreId: true, lineItems: { select: { description: true } } } }),
      prisma.ageAssessmentLesson.findMany({ where: { isActive: true, subject: { in: ["ENGLISH", "MATHEMATICS"] } }, select: { assessmentAgeId: true, subject: true, assessmentAge: { select: { displayLabel: true } } } }),
      prisma.agePromotionTest.findMany({ where: { isActive: true }, select: { assessmentAgeId: true, subject: true } }),
      prisma.studentSessionEnrollment.findMany({
        where: { planItems: { some: {} } },
        select: {
          student: { select: { name: true } },
          session: { select: { title: true, duration: true, startTime: true, endTime: true } },
          planItems: { select: { plannedMinutes: true } },
        },
      }),
    ]);
    const name = new Map(students.map((s) => [s.id, s.name]));
    const levels = new Map<string, number[]>();
    for (const p of placements) {
      const y = yearNumber(p.currentAge.australianYear);
      if (y !== null) levels.set(p.studentId, [...(levels.get(p.studentId) ?? []), y]);
    }
    const member = (id: string) => ({ name: name.get(id) ?? id, levels: levels.get(id) ?? [] });
    const byTitle = new Map<string, Set<string>>();
    for (const s of sessions) for (const e of s.studentEnrollments) byTitle.set(s.title, (byTitle.get(s.title) ?? new Set()).add(e.studentId));

    const problems = [
      // OPS-14: a centre without the demo mark stops `npm run db:seed`.
      ...unmarkedCentres(centreRows).map((c) => ({ check: "unmarked centre", detail: `"${c.name}" (${c.slug}) is not a demo centre; the seed will refuse to run` })),
      ...parentProblems(students),
      ...classLevelProblems([
        ...cohorts.map((c) => ({ name: c.name, members: c.members.map((m) => member(m.studentId)) })),
        ...[...byTitle].map(([title, ids]) => ({ name: title, members: [...ids].map(member) })),
      ]),
      ...invoiceMonthProblems(invoices.map((i) => ({
        invoiceNumber: i.invoiceNumber, issueDate: i.issueDate, timeZone: centres.get(i.centreId) ?? "Australia/Sydney", lines: i.lineItems.map((l) => l.description),
      }))),
      ...levelTestProblems(
        lessons.map((l) => ({ ageId: l.assessmentAgeId, label: l.assessmentAge.displayLabel, subject: l.subject })),
        tests.map((t) => ({ ageId: t.assessmentAgeId, subject: t.subject })),
      ),
      ...planProblems(plans.map((p) => ({
        session: p.session.title, student: p.student.name,
        minutes: p.session.duration ?? (p.session.endTime ? Math.round((p.session.endTime.getTime() - p.session.startTime.getTime()) / 60_000) : 0),
        items: p.planItems.map((i) => i.plannedMinutes),
      }))),
    ];
    for (const p of problems) console.log(`✗ ${p.check}: ${p.detail}`);
    console.log(problems.length === 0 ? "✓ seed:check: no contradictions" : `seed:check: ${problems.length} problem(s)`);
    return problems.length === 0 ? 0 : 1;
  } finally {
    await prisma.$disconnect();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main()
    .then((code) => process.exit(code))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}
