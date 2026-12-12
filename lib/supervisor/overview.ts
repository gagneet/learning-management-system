// @featuretrace:supervisor-analytics — Loads the centre overview (KPIs, progress, revenue, tutors, backlog, risk) for one
// period. Shared by the page and the CSV export so both show the same numbers under the same rules.
// Money from invoices/payments (D5: finance roles, or a supervisor whose centre allows it), attendance from attendance
// records, tutor load from sessions, marking backlog from submitted work, risk from the assessment-risk signals.
// Layer: service
// Data flow: session + period → periodRanges (centre timezone) → Prisma (centre-scoped) → lib/supervisor-analytics → SupervisorView
// Related: app/dashboard/supervisor/page.tsx, app/dashboard/supervisor/export/route.ts, lib/supervisor/export.ts
import { dayRangeInZone, zonedParts } from "@/lib/academic/timezone";
import { expectedSchoolYear, isHolidaySpan } from "@/lib/academic/school-terms";
import { isOverdue, UNPAID_STATUSES } from "@/lib/finance/display";
import { levelKey, levelsWithoutTest } from "@/lib/academic/promotion-readiness-db";
import { canViewCentreMoney } from "@/lib/supervisor-money";
import type { Prisma } from "@prisma/client";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { EFFECTIVE_GROUP_SIZE } from "@/lib/tutoring/capacity";
import {
  attendanceRateFromCounts,
  attendanceWeeks,
  compactAud,
  countDelta,
  levelGap,
  markingBacklog,
  mergeRisk,
  percentDelta,
  periodRanges,
  pointsDelta,
  progressByYear,
  revenueBuckets,
  subjectWord,
  sumIntoBuckets,
  tutorUtilisation,
  type BacklogItem,
  type Period,
  type Range,
  type RiskSignal,
  METRIC_HINT,
} from "@/lib/supervisor-analytics";
import type { Kpi, SupervisorView } from "@/app/dashboard/supervisor/SupervisorAnalyticsView";
import { decimalAge } from "@/lib/profile-rules";

const BASE = "/dashboard/supervisor";

/** Roles that may open the centre overview (and its export). */
export const OVERVIEW_ROLES: readonly string[] = ["CENTER_SUPERVISOR", "CENTER_ADMIN", "FINANCE_ADMIN", "SUPER_ADMIN"];
const DAY = 24 * 60 * 60 * 1000;
const yearName = (n: number) => (n === 0 ? "Foundation" : `Year ${n}`);
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const minutesOf = (s: { duration: number | null; startTime: Date; endTime: Date | null }) =>
  s.duration ?? (s.endTime ? Math.max(0, Math.round((s.endTime.getTime() - s.startTime.getTime()) / 60000)) : 60);

export async function loadSupervisorOverview(session: Session, period: Period): Promise<SupervisorView> {
  const { user } = session;
  // D5: dollar figures only for roles that can open the fee pages they link to
  // …or a supervisor whose centre turned on supervisorCanSeeMoney (lib/supervisor-money.ts).
  const canSeeMoney = await canViewCentreMoney(session);
  const isFinance = user.role === "FINANCE_ADMIN";
  // Same roles /admin/users and the placement page admit; finance sees counts without links.
  const managesUsers = ["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR"].includes(user.role);

  // SUPER_ADMIN sees every centre; everyone else only their own
  const centre: { centreId?: string } = user.role === "SUPER_ADMIN" ? {} : { centreId: user.centerId ?? "none" };
  const userCentre: Prisma.UserWhereInput = user.role === "SUPER_ADMIN" ? {} : { centerId: user.centerId ?? "none" };

  const [tz, home] = await Promise.all([
    centreTimezone(user.centerId),
    // R2-4: the centre's school terms (Center.settings.terms); a super admin's "All centres" uses their home centre's.
    user.centerId ? prisma.center.findUnique({ where: { id: user.centerId }, select: { settings: true } }) : null,
  ]);
  const settings = home?.settings ?? null;
  const now = new Date();
  const calendarYear = zonedParts(now, tz).year;
  const ranges = periodRanges(period, now, tz, settings);
  const { current, previous } = ranges;
  const inRange = (r: Range) => ({ gte: r.start, lt: r.end });
  const sessionsIn = (r: Range): Prisma.SessionWhereInput => ({ ...centre, startTime: inRange(r), status: { not: "CANCELLED" } });

  const [
    activeNow, activePrev, sessionsNow, attendanceNow, attendancePrev, masteredNow, masteredPrev,
    tutors, students, unplaced, submittedLessons, unmarkedPaper, submittedHomework, pendingRefunds, unpaidCount,
  ] = await Promise.all([
    // P-M7: counted in the database; each student once however many sessions they had
    prisma.user.count({ where: { studentSessionEnrollments: { some: { session: sessionsIn(current) } } } }),
    prisma.user.count({ where: { studentSessionEnrollments: { some: { session: sessionsIn(previous) } } } }),
    prisma.session.findMany({
      where: sessionsIn(current),
      select: { tutorId: true, duration: true, startTime: true, endTime: true, _count: { select: { studentEnrollments: true } } },
    }),
    prisma.attendanceRecord.groupBy({ by: ["status"], where: { session: sessionsIn(current) }, _count: true }),
    prisma.attendanceRecord.groupBy({ by: ["status"], where: { session: sessionsIn(previous) }, _count: true }),
    prisma.ageLessonCompletion.count({ where: { ...centre, status: "MARKED", gradedAt: inRange(current) } }),
    prisma.ageLessonCompletion.count({ where: { ...centre, status: "MARKED", gradedAt: inRange(previous) } }),
    prisma.user.findMany({ where: { ...userCentre, role: "TEACHER" }, select: { id: true, name: true }, orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: { ...userCentre, role: "STUDENT" },
      select: {
        id: true,
        name: true,
        dateOfBirth: true,
        foundationYear: true,
        studentAgeAssessments: {
          where: { status: { not: "ARCHIVED" } },
          select: { subject: true, currentAge: { select: { ageYear: true, ageMonth: true } }, placedBy: { select: { name: true } } },
        },
      },
    }),
    prisma.user.findMany({
      where: { ...userCentre, role: "STUDENT", studentAgeAssessments: { none: { status: "ACTIVE" } } },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
    // Marking backlog: the same three kinds of work as the tutor marking queue
    prisma.ageLessonCompletion.findMany({
      where: { ...centre, status: "SUBMITTED" },
      select: { completedAt: true, updatedAt: true, placement: { select: { placedById: true } } },
    }),
    prisma.paperWork.findMany({
      where: { ...centre, markedAt: null },
      select: { createdAt: true, enrollment: { select: { session: { select: { tutorId: true } } } } },
    }),
    prisma.homeworkAssignment.findMany({
      where: { ...centre, status: "SUBMITTED" },
      select: { submittedAt: true, updatedAt: true, assignedById: true },
    }),
    prisma.refund.count({ where: { ...centre, status: "PENDING" } }),
    prisma.invoice.count({ where: { ...centre, status: { in: [...UNPAID_STATUSES] } } }),
  ]);

  // ── KPIs ────────────────────────────────────────────────────────────────────
  const seats = sessionsNow.reduce((a, s) => a + s._count.studentEnrollments, 0);
  const groupNow = sessionsNow.length ? seats / sessionsNow.length : null;
  const above = sessionsNow.filter((s) => s._count.studentEnrollments > EFFECTIVE_GROUP_SIZE).length;
  const rateNow = attendanceRateFromCounts(attendanceNow);
  const ratePrev = attendanceRateFromCounts(attendancePrev);
  const usersHref = (role: "STUDENT" | "TEACHER") => (managesUsers ? `/admin/users?role=${role}` : undefined);

  const academicKpis: Kpi[] = [
    {
      label: "Active students",
      hint: METRIC_HINT.activeStudents(ranges.thisLabel),
      value: String(activeNow),
      delta: countDelta(activeNow, activePrev, ranges.vsLabel),
      href: usersHref("STUDENT"),
    },
    { label: "Attendance", value: rateNow === null ? "—" : `${Math.round(rateNow)}%`, delta: pointsDelta(rateNow, ratePrev, ranges.vsLabel) },
    {
      label: "Avg group size",
      value: groupNow === null ? "—" : groupNow.toFixed(1),
      icon: "users",
      delta:
        groupNow === null
          ? null
          : above > 0
            ? { text: `${above} session${above === 1 ? "" : "s"} above ${EFFECTIVE_GROUP_SIZE}`, tone: "warn" }
            : { text: `None above ${EFFECTIVE_GROUP_SIZE}`, tone: "up" },
    },
    // R2-14: these are marked level lessons at any score, so they are not called "mastered".
    {
      label: "Lessons marked",
      hint: METRIC_HINT.lessonsMarked(ranges.thisLabel),
      value: new Intl.NumberFormat("en-AU").format(masteredNow),
      delta: percentDelta(masteredNow, masteredPrev, ranges.vsLabel),
    },
  ];

  let moneyKpis: Kpi[];
  let revenue: SupervisorView["revenue"] = null;
  if (canSeeMoney) {
    const buckets = revenueBuckets(period, now, tz);
    const since = new Date(Math.min(buckets[0].start.getTime(), previous.start.getTime()));
    const [payments, unpaid] = await Promise.all([
      prisma.payment.findMany({ where: { ...centre, paymentDate: { gte: since } }, select: { amount: true, paymentDate: true } }),
      prisma.invoice.findMany({ where: { ...centre, status: { in: [...UNPAID_STATUSES] } }, select: { balance: true, dueDate: true, status: true } }),
    ]);
    // Decimal isn't serialisable (and not a number): convert once here
    const paid = payments.map((p) => ({ at: p.paymentDate, amount: p.amount.toNumber() }));
    const owed = unpaid.map((i) => ({ at: i.dueDate, amount: i.balance.toNumber() }));
    const [revNow] = sumIntoBuckets([current], paid);
    const [revPrev] = sumIntoBuckets([previous], paid);
    const outstanding = owed.reduce((a, o) => a + o.amount, 0);
    // R2-3: by the centre's day, the same rule as the fees chart and "Overdue" filter
    const todayStart = dayRangeInZone(now, tz).start;
    const overdue = unpaid.filter((i) => isOverdue({ status: i.status, balance: i.balance.toNumber(), dueDate: i.dueDate }, todayStart)).length;
    const collected = sumIntoBuckets(buckets, paid);
    // Outstanding stacks on the month it falls due (earlier/later dues on the edge columns), so the bars add up to the KPI.
    const outstandingBy = sumIntoBuckets(buckets, owed, true);
    revenue = {
      buckets: buckets.map((b, i) => ({ label: b.label, collected: collected[i], outstanding: outstandingBy[i] })),
      overdueInvoices: overdue,
    };
    moneyKpis = [
      {
        label: `Revenue, ${ranges.thisLabel}`,
        value: compactAud(revNow),
        delta: percentDelta(revNow, revPrev, ranges.vsLabel),
        href: "/dashboard/supervisor/transactions",
      },
      {
        label: "Outstanding",
        value: compactAud(outstanding),
        icon: "alert",
        delta: overdue > 0 ? { text: `${overdue} invoice${overdue === 1 ? "" : "s"} overdue`, tone: "warn" } : { text: "None overdue", tone: "up" },
        href: "/dashboard/supervisor/fees",
      },
    ];
  } else {
    moneyKpis = [
      { label: "Tutors", value: String(tutors.length), delta: null, href: usersHref("TEACHER") },
      { label: "Unpaid invoices", value: String(unpaidCount), delta: null },
    ];
  }
  const kpis = isFinance ? [...moneyKpis, ...academicKpis] : [...academicKpis, ...moneyKpis];

  // ── Progress vs level ──────────────────────────────────────────────────────
  const progress = progressByYear(
    students.map((s) => ({ dob: s.dateOfBirth, foundationYear: s.foundationYear, levels: s.studentAgeAssessments.map((p) => p.currentAge) })),
    now,
    tz,
  );

  // ── Tutors and marking backlog ─────────────────────────────────────────────
  const backlogItems: BacklogItem[] = [
    ...submittedLessons.map((c) => ({ submittedAt: c.completedAt ?? c.updatedAt, tutorId: c.placement.placedById })),
    ...unmarkedPaper.map((p) => ({ submittedAt: p.createdAt, tutorId: p.enrollment.session.tutorId })),
    ...submittedHomework.map((h) => ({ submittedAt: h.submittedAt ?? h.updatedAt, tutorId: h.assignedById })),
  ];
  const toMark = new Map<string, number>();
  for (const it of backlogItems) if (it.tutorId) toMark.set(it.tutorId, (toMark.get(it.tutorId) ?? 0) + 1);
  const tutorRows = tutorUtilisation(
    tutors.map((t) => ({
      id: t.id,
      name: t.name ?? "Tutor",
      sessions: sessionsNow.filter((s) => s.tutorId === t.id).map((s) => ({ students: s._count.studentEnrollments, minutes: minutesOf(s) })),
      toMark: toMark.get(t.id) ?? 0,
    })),
  );

  // ── At-risk students (not for finance: they can't open the assessment pages) ─
  let risk: SupervisorView["risk"] = null;
  if (!isFinance) {
    const [noProgress, needsRevision, promotionOverdue, recentAttendance, overdueCatchups] = await Promise.all([
      // The same signals as /dashboard/supervisor/assessment-risk
      prisma.studentAgeAssessment.findMany({
        where: { ...centre, status: { in: ["ACTIVE", "PROMOTION_PENDING"] }, lessonsCompleted: 0, placedAt: { lt: new Date(now.getTime() - 14 * DAY) } },
        select: { studentId: true, subject: true, placedBy: { select: { name: true } } },
      }),
      prisma.ageLessonCompletion.findMany({
        where: { ...centre, status: "NEEDS_REVISION" },
        select: { studentId: true, lesson: { select: { subject: true } } },
      }),
      // Every ready placement: overdue after 7 days, or flagged at once when its level has no test (R2-1)
      prisma.studentAgeAssessment.findMany({
        where: { ...centre, readyForPromotion: true, status: "PROMOTION_PENDING" },
        select: { studentId: true, subject: true, centreId: true, currentAgeId: true, updatedAt: true, placedBy: { select: { name: true } } },
      }),
      prisma.attendanceRecord.findMany({
        where: { ...centre, session: { startTime: { gte: new Date(now.getTime() - 56 * DAY), lte: now } } },
        select: { studentId: true, status: true, session: { select: { startTime: true, tutor: { select: { name: true } } } } },
      }),
      prisma.catchUpPackage.findMany({
        where: { ...centre, status: "OVERDUE" },
        select: { studentId: true, session: { select: { tutor: { select: { name: true } } } } },
      }),
    ]);
    const byId = new Map(students.map((s) => [s.id, s]));
    const signals: RiskSignal[] = [];
    const add = (studentId: string, reason: string, tutor: string | null) => {
      const s = byId.get(studentId);
      if (s) signals.push({ studentId, name: s.name ?? "Student", reason: capitalise(reason), tutor });
    };
    for (const s of students) {
      const age = decimalAge(s.dateOfBirth, now, tz);
      if (age === null) continue;
      for (const p of s.studentAgeAssessments) {
        const gap = levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth);
        if (gap <= -2) add(s.id, `${Math.abs(gap).toFixed(1)} yrs behind in ${subjectWord(p.subject)}`, p.placedBy.name);
      }
    }
    for (const p of noProgress) add(p.studentId, `no ${subjectWord(p.subject)} lessons in 14+ days`, p.placedBy.name);
    for (const c of needsRevision) add(c.studentId, `${subjectWord(c.lesson.subject)} lesson needs revision`, null);
    const noTest = await levelsWithoutTest(promotionOverdue);
    for (const p of promotionOverdue) {
      if (noTest.has(levelKey(p))) add(p.studentId, `ready in ${subjectWord(p.subject)}, but no test for this level`, p.placedBy.name);
      else if (p.updatedAt.getTime() < now.getTime() - 7 * DAY) add(p.studentId, `${subjectWord(p.subject)} promotion test overdue`, p.placedBy.name);
    }
    const attendanceBy = new Map<string, { at: Date; status: string; tutor: string | null }[]>();
    for (const a of recentAttendance) {
      const list = attendanceBy.get(a.studentId) ?? [];
      list.push({ at: a.session.startTime, status: a.status, tutor: a.session.tutor.name });
      attendanceBy.set(a.studentId, list);
    }
    const latestTutor = (id: string) =>
      [...(attendanceBy.get(id) ?? [])].sort((a, b) => b.at.getTime() - a.at.getTime())[0]?.tutor ?? null;
    for (const [studentId, list] of attendanceBy) {
      const missed = list.filter((r) => r.status === "ABSENT").length;
      if (missed >= 2) add(studentId, `missed ${missed} sessions`, latestTutor(studentId));
    }
    for (const c of overdueCatchups) add(c.studentId, "catch-up overdue", c.session.tutor.name);

    const merged = mergeRisk(signals);
    const all = merged.map((r) => {
        const s = byId.get(r.studentId);
        const year = expectedSchoolYear(s?.dateOfBirth ?? null, s?.foundationYear, calendarYear);
        return {
          ...r,
          tutor: r.tutor ?? latestTutor(r.studentId),
          year: year === null ? null : yearName(year),
          weeks: attendanceWeeks(attendanceBy.get(r.studentId) ?? [], now, 8, (a, b) => isHolidaySpan(settings, tz, a, b)),
          href: managesUsers ? `/dashboard/tutor/students/${r.studentId}/assessment` : null,
        };
      });
    risk = { total: merged.length, href: "/dashboard/supervisor/assessment-risk", rows: all.slice(0, 5), all };
  }

  const centreName = user.role === "SUPER_ADMIN" ? "All centres" : (user.centerName ?? "Centre");
  const view: SupervisorView = {
    base: BASE,
    eyebrow: `${centreName} · ${ranges.label}${ranges.defaultTerms ? " (default NSW dates)" : ""}`,
    period,
    financeFirst: isFinance,
    kpis,
    // OPS-8: the banner links to Transactions, so only someone who can open it sees the count.
    pendingRefunds: canSeeMoney ? pendingRefunds : 0,
    progress,
    revenue,
    tutors: tutorRows,
    tutorsHref: usersHref("TEACHER") ?? null,
    backlog: markingBacklog(backlogItems, now),
    risk,
    unplaced: { students: unplaced.map((s) => ({ id: s.id, name: s.name ?? "Student", email: s.email })), canPlace: managesUsers },
  };
  return view;
}
