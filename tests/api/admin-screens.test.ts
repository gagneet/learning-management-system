// @featuretrace:admin-screens — R2-12: admin screens in the AetherLearn style and wording.
// Layer: test
// Data flow: tests → parseYearRange · class routes · publishBlock · PATCH /api/v1/courses/[id] · crumbsFor · analyticsScope ·
//            measureRows · weekSlots/weeklyPattern · SuperAdminHome · app/admin source scans (centre-scoped)
import type { Mock } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { parseYearRange, SCHOOL_YEARS } from "@/lib/admin/class-years";
import { publishBlock } from "@/lib/admin/course-publish";
import { analyticsScope, measureRows } from "@/lib/admin/system-analytics";
import { weekSlots, weeklyPattern } from "@/lib/admin/week-calendar";
import { crumbsFor } from "@/lib/navigation";
import { approvalsWhere, APPROVALS_SPEC } from "@/lib/list-specs";
import { parseListParams } from "@/lib/list-params";
import { POST as createClass } from "@/app/api/academic/classes/route";
import { PATCH as editClass } from "@/app/api/academic/classes/[id]/route";
import { PATCH as editCourse } from "@/app/api/v1/courses/[id]/route";
import { SuperAdminHome } from "@/app/dashboard/SuperAdminHome";
import SessionCloseSettingsForm from "@/components/tutoring/SessionCloseSettingsForm";
import MasteryRulesForm from "@/components/tutoring/MasteryRulesForm";
import { CLOSE_LIMITS } from "@/lib/tutoring/close-settings";

vi.mock("@/lib/auth", () => ({ auth: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }));
vi.mock("@/lib/audit", () => ({ auditCreate: vi.fn(), auditUpdate: vi.fn() }));
vi.mock("@/lib/tutoring/session-capacity", () => ({ loadTutoringSettings: vi.fn(async () => ({})) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    classCohort: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    course: { findUnique: vi.fn(), update: vi.fn() },
    lesson: { count: vi.fn() },
  },
}));

const m = <T>(fn: T) => fn as unknown as Mock;
const as = (role: string, centerId = "c1") => m(auth).mockResolvedValue({ user: { id: "u1", name: role, email: "u@x", role, centerId } });
const req = (body: unknown, method = "POST") => new NextRequest("http://localhost/api", { method, body: JSON.stringify(body) });
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

beforeEach(() => {
  vi.clearAllMocks();
  m(prisma.user.findUnique).mockResolvedValue({ centerId: "c1", role: "TEACHER" });
  m(prisma.classCohort.create).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "k1", ...data }));
  m(prisma.classCohort.update).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "k1", ...data }));
  m(prisma.course.update).mockImplementation(async ({ data }: { data: Record<string, unknown> }) => ({ id: "co1", ...data }));
});

describe("class years (row 4)", () => {
  it("Foundation to Year 12, Foundation = 0", () => {
    expect(SCHOOL_YEARS[0]).toEqual({ value: 0, label: "Foundation" });
    expect(SCHOOL_YEARS.at(-1)).toEqual({ value: 12, label: "Year 12" });
  });
  it("blank is no limit; numbers and numeric strings parse", () => {
    expect(parseYearRange("", null)).toEqual({ ok: true, from: null, to: null });
    expect(parseYearRange("0", 6)).toEqual({ ok: true, from: 0, to: 6 });
    expect(parseYearRange(4, 4)).toEqual({ ok: true, from: 4, to: 4 });
  });
  it("negative: From Year after To Year, or outside Foundation–Year 12, is refused", () => {
    expect(parseYearRange(7, 3)).toEqual({ ok: false, error: "From Year must be the same as or before To Year." });
    expect(parseYearRange(13, null)).toMatchObject({ ok: false });
    expect(parseYearRange(2.5, null)).toMatchObject({ ok: false });
  });
  const body = { name: "Maths 5", subject: "Maths", startDate: "2027-01-27", teacherId: "t1", maxCapacity: 5 };
  it("negative: creating a class with From Year > To Year → 400 with the reason, nothing saved", async () => {
    as("CENTER_ADMIN");
    const res = await createClass(req({ ...body, gradeMin: 7, gradeMax: 3 }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("From Year must be the same as or before To Year.");
    expect(prisma.classCohort.create).not.toHaveBeenCalled();
  });
  it("positive: a valid range is stored", async () => {
    as("CENTER_ADMIN");
    const res = await createClass(req({ ...body, gradeMin: "0", gradeMax: "2" }));
    expect(res.status).toBe(201);
    expect(m(prisma.classCohort.create).mock.calls[0][0].data).toMatchObject({ gradeMin: 0, gradeMax: 2 });
  });
  it("negative: editing only To Year below the stored From Year is refused", async () => {
    as("CENTER_ADMIN");
    m(prisma.classCohort.findUnique).mockResolvedValue({ centreId: "c1", gradeMin: 6, gradeMax: 8 });
    const res = await editClass(req({ gradeMax: 4 }, "PATCH"), ctx("k1"));
    expect(res.status).toBe(400);
    expect(prisma.classCohort.update).not.toHaveBeenCalled();
  });
});

describe("publishing a course needs a lesson (row 6)", () => {
  it("publishBlock: only publishing an empty course is blocked", () => {
    expect(publishBlock("PUBLISHED", 0)).toMatch(/at least one lesson/);
    expect(publishBlock("PUBLISHED", 3)).toBeNull();
    expect(publishBlock("DRAFT", 0)).toBeNull();
  });
  it("negative: PATCH status PUBLISHED with no lessons → 400 with the reason, not saved", async () => {
    as("CENTER_ADMIN");
    m(prisma.course.findUnique).mockResolvedValue({ id: "co1", centerId: "c1", status: "DRAFT", title: "Calculus" });
    m(prisma.lesson.count).mockResolvedValue(0);
    const res = await editCourse(req({ status: "PUBLISHED" }, "PATCH"), ctx("co1"));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/at least one lesson/);
    expect(prisma.course.update).not.toHaveBeenCalled();
  });
  it("positive: with a lesson it publishes and is audited", async () => {
    as("CENTER_ADMIN");
    m(prisma.course.findUnique).mockResolvedValue({ id: "co1", centerId: "c1", status: "DRAFT", title: "Calculus" });
    m(prisma.lesson.count).mockResolvedValue(2);
    const res = await editCourse(req({ status: "PUBLISHED" }, "PATCH"), ctx("co1"));
    expect(res.status).toBe(200);
    expect(m(prisma.course.update).mock.calls[0][0]).toMatchObject({ where: { id: "co1" }, data: { status: "PUBLISHED" } });
    expect(auditUpdate).toHaveBeenCalled();
  });
  it("negative: another centre's course, a tutor, or a bad status are refused", async () => {
    m(prisma.course.findUnique).mockResolvedValue({ id: "co1", centerId: "c2", status: "DRAFT", title: "Calculus" });
    m(prisma.lesson.count).mockResolvedValue(2);
    as("CENTER_ADMIN");
    expect((await editCourse(req({ status: "PUBLISHED" }, "PATCH"), ctx("co1"))).status).toBe(403);
    as("TEACHER");
    expect((await editCourse(req({ status: "PUBLISHED" }, "PATCH"), ctx("co1"))).status).toBe(403);
    as("SUPER_ADMIN");
    expect((await editCourse(req({ status: "LIVE" }, "PATCH"), ctx("co1"))).status).toBe(400);
    expect(prisma.course.update).not.toHaveBeenCalled();
  });
});

describe("role-aware breadcrumb (row 8)", () => {
  const trail = (path: string, role: string) => crumbsFor(path, role, {}).map((c) => `${c.label}=${c.href}`);
  it("positive: a supervisor's student profile goes back to the supervisor's student list", () => {
    expect(trail("/dashboard/tutor/students/s1", "CENTER_SUPERVISOR")).toEqual([
      "Home=/dashboard/supervisor",
      "Students=/admin/users?role=STUDENT",
      "Student=/dashboard/tutor/students/s1",
    ]);
    expect(trail("/dashboard/tutor/students/s1/assessment", "CENTER_ADMIN")[1]).toBe("Students=/admin/users?role=STUDENT");
  });
  it("a tutor still goes back to My Students", () => {
    expect(trail("/dashboard/tutor/students/s1", "TEACHER")[1]).toBe("My Students=/dashboard/tutor/students");
  });
});

describe("system analytics (row 7)", () => {
  const centres = [{ id: "c1", name: "Main" }, { id: "c2", name: "North" }];
  it("edge: a super admin with no centre picked sees every centre", () => {
    expect(analyticsScope("SUPER_ADMIN", "c1", undefined, centres)).toEqual({ centreIds: null, picked: null, label: "All centres" });
    expect(analyticsScope("SUPER_ADMIN", "c1", "nope", centres)).toEqual({ centreIds: null, picked: null, label: "All centres" });
    expect(analyticsScope("SUPER_ADMIN", "c1", "c2", centres)).toEqual({ centreIds: ["c2"], picked: "c2", label: "North" });
  });
  it("negative: a centre admin can't pick another centre", () => {
    expect(analyticsScope("CENTER_ADMIN", "c1", "c2", centres)).toEqual({ centreIds: ["c1"], picked: "c1", label: "Main" });
  });
  it("measures per centre and in total: active students, sessions delivered, attendance, lessons marked, time to mark", () => {
    const t = (h: number) => new Date(Date.UTC(2026, 11, 1, h));
    const { rows, total } = measureRows(centres, {
      enrolments: [{ centreId: "c1", studentId: "a" }, { centreId: "c1", studentId: "b" }, { centreId: "c2", studentId: "c" }],
      delivered: [{ centreId: "c1" }, { centreId: "c1" }],
      attendance: [{ centreId: "c1", status: "PRESENT" }, { centreId: "c1", status: "ABSENT" }],
      marked: [{ centreId: "c1", completedAt: t(0), gradedAt: t(10) }, { centreId: "c2", completedAt: t(0), gradedAt: t(30) }, { centreId: "c2", completedAt: null, gradedAt: t(1) }],
    });
    expect(rows[0]).toMatchObject({ name: "Main", activeStudents: 2, sessionsDelivered: 2, attendance: 50, lessonsMarked: 1, hoursToMark: 10 });
    expect(rows[1]).toMatchObject({ name: "North", activeStudents: 1, sessionsDelivered: 0, attendance: null, lessonsMarked: 2, hoursToMark: 30 });
    expect(total).toMatchObject({ activeStudents: 3, sessionsDelivered: 2, attendance: 50, lessonsMarked: 3, hoursToMark: 20 });
  });
});

describe("class schedule from its sessions (row 5)", () => {
  const tz = "Australia/Sydney";
  // Mon 30 Nov 2026 16:30 Sydney = 05:30 UTC; Wed 2 Dec 16:30 likewise.
  const sessions = [
    { id: "s1", startTime: new Date("2026-11-30T05:30:00Z"), endTime: new Date("2026-11-30T06:30:00Z"), duration: null },
    { id: "s2", startTime: new Date("2026-12-02T05:30:00Z"), endTime: null, duration: 45 },
    { id: "s3", startTime: new Date("2026-12-07T05:30:00Z"), endTime: null, duration: 60 },
  ];
  it("puts the class's real sessions on the week, in the centre's time", () => {
    const days = weekSlots([], "2026-11-30", sessions, tz);
    expect(days[0].slots).toEqual([{ ruleId: "session-s1", start: "16:30", end: "17:30", durationMin: 60 }]);
    expect(days[2].slots.map((s) => `${s.start}–${s.end}`)).toEqual(["16:30–17:15"]);
    expect(days.flatMap((d) => d.slots)).toHaveLength(2); // s3 is next week
  });
  it("names the weekly pattern (Monday first)", () => {
    expect(weeklyPattern(sessions, tz)).toEqual(["Mon 16:30", "Wed 16:30"]);
    expect(weeklyPattern([], tz)).toEqual([]);
  });
});

describe("super admin Home (row 1)", () => {
  const props = {
    version: "2.1.0",
    dbOk: true,
    centres: [{ id: "c1", name: "Main Campus", students: 40, tutors: 5, classes: 6 }],
    signIns: [{ id: "l1", name: "Ana", email: "a@x", role: "CENTER_ADMIN", centre: "Main Campus", when: "Tue 8 Dec, 4:30 pm", success: true }],
    decisions: [{ id: "ap1", type: "ROLE_CHANGE", centre: "Main Campus", requestedBy: "Ana", age: "3 h" }],
    emptyPublished: 1,
    actions: [],
  };
  it("one h1, centres with counts, sign-ins, health and decisions; no emoji, no 'center'", () => {
    const html = renderToStaticMarkup(h(SuperAdminHome, props));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Main Campus");
    expect(html).toContain("Ana");
    expect(html).toContain("Role change");
    expect(html).toContain("Connected");
    expect(html).toContain("2.1.0");
    expect(html).toMatch(/1 published course/);
    expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(html.replace(/<[^>]*>/g, " ")).not.toMatch(/\bcenters?\b/i);
  });
  it("edge: database unreachable shows in words", () => {
    expect(renderToStaticMarkup(h(SuperAdminHome, { ...props, dbOk: false }))).toContain("Unreachable");
  });
});

describe("decisions across centres (row 1)", () => {
  it("a super admin's approvals list has no centre filter; a centre's is its own", () => {
    const p = parseListParams({}, APPROVALS_SPEC);
    expect(approvalsWhere(undefined, p).centreId).toBeUndefined();
    expect(approvalsWhere("c1", p).centreId).toBe("c1");
  });
});

describe("Centre Settings shows the inherited value (row 9)", () => {
  it("an empty centre box shows the platform value as its placeholder", () => {
    const html = renderToStaticMarkup(h(SessionCloseSettingsForm, { limits: CLOSE_LIMITS, scope: "centre", initial: {}, organisation: { reopenMinutes: 5, wrapUpDays: 7 } }));
    expect(html).toContain('placeholder="Platform: 5"');
    expect(html).toContain('placeholder="Platform: 7"');
  });
  it("the pass mark box says Platform: 70%", () => {
    const band = { passMark: { min: 70, max: 90 }, timeFactor: { min: 1, max: 2 } };
    const html = renderToStaticMarkup(h(MasteryRulesForm, { scope: "centre", initial: {}, band, standard: { passMark: 70, timeFactor: 1 } }));
    expect(html).toContain('placeholder="Platform: 70%"');
  });
});

// ── Acceptance scans ─────────────────────────────────────────────────────────
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });
const ADMIN = files("app/admin");

describe("admin wording and headings (acceptance)", () => {
  it("negative: no admin page says teacher, grade or center in visible text", () => {
    const bad = ADMIN.flatMap((f) => {
      const src = readFileSync(f, "utf8");
      const text = [
        ...[...src.matchAll(/>([^<>{}]*)</g)].map((x) => x[1]),
        // Visible string props (labels, titles, placeholders, descriptions).
        ...[...src.matchAll(/\b(?:label|title|description|placeholder|searchLabel|none|eyebrow|aria-label)=["{]`?"?([^"`}]*)/g)].map((x) => x[1]),
      ];
      return text.filter((t) => /\b(teachers?|grades?|centers?)\b/i.test(t)).map((t) => `${f}: ${t.trim()}`);
    });
    expect(bad).toEqual([]);
  });

  // Templates that render the page's h1 (PageHeader inside ListPage/FormPage/AnalyticsPage; RecordHeader; DocPage).
  const H1_TEMPLATES = ["ListPage", "FormPage", "AnalyticsPage", "RecordHeader", "DocPage", "PageHeader"];
  it("every admin page has exactly one h1 source (its template, its own <h1>, or one local component's)", () => {
    const pages = ADMIN.filter((f) => f.endsWith("page.tsx"));
    expect(pages.length).toBeGreaterThan(10);
    const report = pages.map((f) => {
      const src = readFileSync(f, "utf8");
      const local = [...src.matchAll(/from "\.\/([^"]+)"/g)].map((x) => join(dirname(f), `${x[1]}.tsx`));
      const sources = [
        ...H1_TEMPLATES.filter((t) => new RegExp(`<${t}\\b`).test(src)),
        ...(src.match(/<h1\b/g) ?? []).map(() => "h1"),
        ...local.flatMap((l) => (readFileSync(l, "utf8").match(/<h1\b/g) ?? []).map(() => l)),
      ];
      return { f, sources: sources.length };
    });
    expect(report.filter((r) => r.sources !== 1)).toEqual([]);
  });
});
