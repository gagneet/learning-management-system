// @featuretrace:demo-seed — R2-11: the assessor's seeded work: one scan past the SLA, a point on the turnaround chart every week,
// flagged items routed to the assessor, a sat Level Test, and a real PDF for the preview.
// Layer: test
// Data flow: prisma/seed-assessor-work.ts with an in-memory db → counts; pure tables → markOwner / turnaroundSummary (centre-scoped)
// Related: prisma/seed-assessor-work.ts, lib/marking/ownership.ts, lib/marking/turnaround.ts
import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { FLAGGED_RELEASE, RELEASED_MARKS, WAITING_PAPER_HOURS, demoScanPdf, seedAssessorWork } from "@/prisma/seed-assessor-work";
import { markOwner } from "@/lib/marking/ownership";
import { turnaroundSummary } from "@/lib/marking/turnaround";
import { SLA_HOURS } from "@/lib/marking/queue";
import { sniffPaperType } from "@/lib/tutoring/paper";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

describe("the tables", () => {
  it("positive: exactly one waiting scan is past the 48 h SLA, and paper is the assessor's", () => {
    expect(WAITING_PAPER_HOURS.filter((h) => h > SLA_HOURS)).toHaveLength(1);
    expect(markOwner({ kind: "PAPER", flagged: false }, true)).toBe("ASSESSOR");
    expect(markOwner({ kind: "LESSON", flagged: true }, true)).toBe("ASSESSOR"); // the flagged lesson and homework
  });
  it("positive: released marks put a point on at least four of the last five weekly bars, whatever day the seed runs", () => {
    for (let d = 0; d < 7; d++) {
      const now = new Date(Date.UTC(2026, 11, 7 + d, 6));
      const marks = RELEASED_MARKS.map(([days, hours]) => {
        const releasedAt = new Date(now.getTime() - days * DAY);
        return { releasedAt, submittedAt: new Date(releasedAt.getTime() - hours * HOUR), markerId: "a" };
      });
      const s = turnaroundSummary(marks, "a", now);
      expect(s.weeks.slice(-5).filter((w) => w.medianHours !== null).length, now.toISOString()).toBeGreaterThanOrEqual(4);
      expect(s.breaches).toBeGreaterThan(0);
    }
    expect(RELEASED_MARKS[FLAGGED_RELEASE]).toBeDefined();
  });
  it("edge: the demo scan is a PDF the upload rules accept", () => {
    expect(sniffPaperType(demoScanPdf(["Fractions (worksheet)"]))?.mime).toBe("application/pdf");
  });
});

describe("seedAssessorWork", () => {
  const now = new Date("2026-12-09T08:00:00Z");
  const fake = () => {
    let id = 0;
    const created: Record<string, unknown[]> = { paperWork: [], workMark: [], homeworkAssignment: [], agePromotionAttempt: [] };
    const create = (k: string) => vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      created[k].push(data);
      return { id: `${k}-${++id}`, studentId: data.studentId };
    });
    const enrolments = Array.from({ length: 80 }, (_, i) => ({ id: `e${i}`, studentId: `s${i}`, session: { endTime: new Date(now.getTime() - (2 + i * 12) * HOUR) } }));
    const db = {
      user: { findFirst: vi.fn(async () => ({ id: "assessor" })) },
      studentSessionEnrollment: { findMany: vi.fn(async () => enrolments) },
      paperWork: { create: create("paperWork") },
      workMark: { create: create("workMark") },
      homeworkAssignment: { create: create("homeworkAssignment") },
      agePromotionAttempt: { create: create("agePromotionAttempt") },
      ageLessonCompletion: { findFirst: vi.fn(async () => ({ id: "lc1", studentId: "s1", completedAt: now, lesson: { subject: "ENGLISH", strandArea: null, title: "Main idea" }, placement: { placedById: "t1" } })) },
      studentAgeAssessment: {
        findFirst: vi.fn(async () => ({ studentId: "s2", placedById: "t1", currentAgeId: "age9" })),
        findMany: vi.fn(async () => [{ id: "pl3", studentId: "s3", subject: "ENGLISH", currentAgeId: "age9" }]),
      },
      exercise: { findFirst: vi.fn(async () => ({ id: "ex1", maxScore: 10 })) },
      agePromotionTest: { findFirst: vi.fn(async () => ({ id: "lt9", totalMarks: 20 })) },
    };
    return { db, created };
  };

  it("positive: 7 items for the assessor (4 scans, 2 flagged, 1 test), 8 released marks, 3 flagged in moderation; scans on disk", async () => {
    process.env.UPLOAD_DIR = await mkdtemp(path.join(os.tmpdir(), "seed-assessor-"));
    const { db, created } = fake();
    const r = await seedAssessorWork(db as never, { centreId: "c1", now });
    expect(r).toEqual({ queued: 7, pastSla: 1, released: 8, flagged: 3 });
    const papers = created.paperWork as { createdAt: Date; markedAt?: Date; storageKey: string }[];
    expect(papers.filter((p) => !p.markedAt).map((p) => (now.getTime() - p.createdAt.getTime()) / HOUR)).toEqual([...WAITING_PAPER_HOURS]);
    const marks = created.workMark as { status: string; moderation: boolean; kind: string }[];
    expect(marks.filter((m) => m.status === "RELEASED")).toHaveLength(8);
    expect(marks.filter((m) => m.moderation).map((m) => `${m.kind}:${m.status}`)).toEqual(["PAPER:RELEASED", "LESSON:DRAFT", "HOMEWORK:DRAFT"]);
    expect(created.agePromotionAttempt[0]).toMatchObject({ outcome: "PENDING", centreId: "c1", promotionTestId: "lt9" });
    expect((await readFile(path.join(process.env.UPLOAD_DIR, "paper", papers[0].storageKey))).subarray(0, 5).toString()).toBe("%PDF-");
    delete process.env.UPLOAD_DIR;
  });
  it("negative: a centre with no assessor gets nothing (the work would all be the tutor's)", async () => {
    const { db, created } = fake();
    db.user.findFirst.mockResolvedValueOnce(null as never);
    expect(await seedAssessorWork(db as never, { centreId: "c1", now })).toEqual({ queued: 0, pastSla: 0, released: 0, flagged: 0 });
    expect(created.paperWork).toHaveLength(0);
  });
});
