// @featuretrace:parent-overview — Parent dashboard for the selected child (header switcher / in-page pills, al_child cookie).
// Levels are turned into Year levels here (levelLabel FAMILY), so no assessment age is serialised; no XP or ranks.
// @featuretrace:payment-instructions — The payments card opens the soonest unpaid invoice: "Pay now" only with the centre's instructions set.
// @featuretrace:user-guides — GD-3: mounts the parent's first-visit tour (User.accessibilitySettings.tourSeenAt, else localStorage).
// Layer: frontend
// Data flow: auth → parent's children → selectedChild(cookie) → Prisma (that child only) + starsForStudent → lib/parent-overview (levelStory, termFigure) + payLabel → ParentDashboardView (centre-scoped)
// R2-5c: a first-sign-in card leads to Permissions while a child has no photo/recording decision (childrenAwaitingConsent).
// Related: lib/parent-overview.ts
//          lib/parent-child.ts
//          app/dashboard/parent/ParentDashboardView.tsx
//          app/dashboard/parent/ChildPills.tsx
import { daysPastDue, UNPAID_STATUSES } from "@/lib/finance/display";
import { levelProgress, nextStepText } from "@/lib/academic/promotion-readiness";
import { withLessonsRequired } from "@/lib/academic/promotion-readiness-db";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone, zonedParts } from "@/lib/academic/route-helpers";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { levelLabel } from "@/lib/tutoring/levels";
import { starsForStudent } from "@/lib/rewards/load";
import { canJoinOnline, isAbsent, noticeLabel } from "@/lib/absences";
import { recentAttendance } from "@/lib/parent-sessions";
import { catchUpLine } from "@/lib/parent-session";
import { levelGap, periodRanges } from "@/lib/supervisor-analytics";
import { expectedSchoolYear } from "@/lib/academic/school-terms";
import { dayRangeInZone, formatInZone } from "@/lib/academic/timezone";
import { payLabel, readPaymentInstructions } from "@/lib/payment-instructions";
import {
  CHANGE_WORDS,
  dayLabel,
  expectedByTerm,
  latestChange,
  levelByTerm,
  levelStory,
  modeLabel,
  progressTag,
  relativeDay,
  subjectName,
  termFigure,
  termPoints,
  whenLabel,
  yearAxis,
  yearName,
} from "@/lib/parent-overview";
import { ParentDashboardView, type ParentView } from "./ParentDashboardView";
import Link from "next/link";
import { primaryButton } from "@/components/templates";
import { childrenAwaitingConsent } from "@/lib/tutoring/consent";
import GuidedTour from "@/components/guides/GuidedTour";
import { PARENT_TOUR, tourSeen } from "@/lib/tours";
import { ageInYears, decimalAge } from "@/lib/profile-rules";

const AVATARS = ["#0E7C86", "#2F62B8", "#A23B7A", "#2E7D4F"]; // white initials at ≥ 4.5:1
const PRESENT = ["PRESENT", "LATE"] as const;
const MARKED = ["PRESENT", "LATE", "ABSENT", "EXCUSED"] as const;
const DONE = ["SUBMITTED", "GRADED", "RETURNED"] as const;
const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";
const first = (name: string) => name.split(" ")[0] || name;
const aud = (n: number) => n.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
const PAGE = "flex-1 scroll-mt-20 px-4 pb-10 pt-8 sm:px-10";

export default async function ParentDashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const [children, jar, tz, centre, me] = await Promise.all([
    prisma.user.findMany({
      where: { parentId: user.id, role: "STUDENT" },
      select: { id: true, name: true, dateOfBirth: true, foundationYear: true },
      orderBy: { name: "asc" },
    }),
    cookies(),
    centreTimezone(user.centerId),
    // How families pay (WF-12) and the centre's school terms (R2-4)
    prisma.center.findUnique({ where: { id: user.centerId }, select: { settings: true } }),
    prisma.user.findUnique({ where: { id: user.id }, select: { accessibilitySettings: true } }),
  ]);
  const child = selectedChild(children, jar.get(CHILD_COOKIE)?.value);
  const tour = (
    <GuidedTour role="PARENT" stops={PARENT_TOUR} userId={user.id} seen={tourSeen(me?.accessibilitySettings)} live={false} home="/dashboard/parent" />
  );

  if (!child) {
    return (
      <main id="main-content" className={PAGE}>
        {tour}
        <h1 className="text-2xl font-semibold text-ink dark:text-white">No children linked</h1>
        <p className="mt-2 text-ink-2 dark:text-gray-300">Please contact your centre administrator to link your children&apos;s accounts.</p>
      </main>
    );
  }

  const now = new Date();
  const settings = centre?.settings ?? null;
  const term = periodRanges("term", now, tz, settings).current;
  const age = decimalAge(child.dateOfBirth, now, tz);
  const calendarYear = zonedParts(now, tz).year;
  // R2-4: the school year (recorded, else from date of birth with the cut-off), the same all year
  const expectedYr = expectedSchoolYear(child.dateOfBirth, child.foundationYear, calendarYear);

  const [placements, recent, next, attendance, homework, catchup, unpaid, stars, termStars] = await Promise.all([
    prisma.studentAgeAssessment.findMany({
      where: { studentId: child.id, status: { not: "ARCHIVED" } },
      select: {
        subject: true,
        centreId: true,
        currentAgeId: true,
        status: true,
        readyForPromotion: true,
        lessonsCompleted: true,
        placedAt: true,
        currentAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
        initialAge: { select: { australianYear: true } },
        historyLog: {
          select: {
            id: true,
            changeType: true,
            createdAt: true,
            fromAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
            toAge: { select: { ageYear: true, ageMonth: true, displayLabel: true, australianYear: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { subject: "asc" },
    }),
    prisma.studentSessionEnrollment.findMany({
      // WF-12: cancelled sessions included, so the family reads "Did not run" rather than nothing
      where: { studentId: child.id, session: { startTime: { lte: now } } },
      select: {
        id: true,
        session: {
          select: {
            title: true,
            startTime: true,
            sessionMode: true,
            status: true,
            tutor: { select: { name: true } },
            attendanceRecords: { where: { studentId: child.id }, select: { status: true }, take: 1 },
          },
        },
        // Parents only ever get notes the tutor shared with them
        tutorNotes: {
          where: { visibility: "EXTERNAL" },
          select: { content: true, tutor: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      orderBy: { session: { startTime: "desc" } },
      take: 3,
    }),
    prisma.studentSessionEnrollment.findFirst({
      where: { studentId: child.id, session: { OR: [{ status: "LIVE" }, { status: "SCHEDULED", startTime: { gte: now } }] } },
      select: {
        session: {
          select: {
            id: true,
            title: true,
            status: true,
            startTime: true,
            sessionMode: true,
            physicalLocation: true,
            meetingLink: true,
            tutor: { select: { name: true } },
            attendanceRecords: { where: { studentId: child.id }, select: { status: true, parentNotice: true, lateMinutes: true } },
          },
        },
      },
      orderBy: { session: { startTime: "asc" } },
    }),
    prisma.attendanceRecord.findMany({
      where: { studentId: child.id, status: { in: [...MARKED] }, session: { startTime: { gte: term.start, lte: term.end } } },
      select: { status: true },
    }),
    prisma.homeworkAssignment.findMany({
      where: { studentId: child.id, dueDate: { gte: term.start, lte: term.end } },
      select: { status: true },
    }),
    prisma.catchUpPackage.findFirst({
      where: { studentId: child.id, status: { in: ["PENDING", "IN_PROGRESS", "OVERDUE"] } },
      select: { status: true, dueDate: true, session: { select: { status: true, startTime: true, endTime: true, duration: true } } },
      orderBy: { dueDate: "asc" },
    }),
    // The family's bill: every child's issued, unpaid invoices
    prisma.invoice.findMany({
      where: { studentId: { in: children.map((c) => c.id) }, status: { in: [...UNPAID_STATUSES] } },
      select: { id: true, balance: true, dueDate: true, studentId: true },
      orderBy: { dueDate: "asc" },
    }),
    // Tutor recognition: the latest star and how many this term (no XP, no ranks)
    starsForStudent(child.id, 1),
    prisma.tutorStar.count({ where: { studentId: child.id, createdAt: { gte: term.start, lte: term.end } } }),
  ]);

  // ── How {child} is going ───────────────────────────────────────────────────
  const subjects: ParentView["subjects"] = (await withLessonsRequired(placements)).map((p) => {
    const level = levelLabel(p.currentAge, "FAMILY");
    const gap = age === null ? null : levelGap(age, p.currentAge.ageYear, p.currentAge.ageMonth);
    // R2-1: every lesson the level has, each at the pass mark (same rule as the student and tutor see)
    const lp = levelProgress(p.lessonsCompleted, p.lessonsRequired, p.readyForPromotion || p.status === "PROMOTION_PENDING");
    // WF-12: the latest change agrees with the level shown (a move back after a promotion is said, not hidden)
    const story = levelStory(
      level,
      [...p.historyLog].reverse().map((h) => ({
        id: h.id,
        change: CHANGE_WORDS[h.changeType] ?? "Changed",
        from: h.fromAge ? levelLabel(h.fromAge, "FAMILY") : null,
        to: levelLabel(h.toAge, "FAMILY"),
        when: formatInZone(h.createdAt, tz, "date"),
        reason: null,
      })),
    );
    return {
      subject: p.subject,
      name: subjectName(p.subject),
      level,
      expected: expectedYr === null ? null : `Age-expected: ${yearName(expectedYr)}`,
      tag: gap === null ? null : progressTag(gap),
      done: lp.mastered,
      total: lp.required,
      next: nextStepText(lp),
      change: latestChange(story),
    };
  });

  let chart: ParentView["chart"] = null;
  const charted = [...placements].sort((a, b) => b.historyLog.length - a.historyLog.length)[0];
  if (charted && child.dateOfBirth) {
    const terms = termPoints(now, tz, settings);
    const history = [
      { at: charted.placedAt, year: (charted.initialAge ?? charted.currentAge).australianYear },
      ...charted.historyLog.map((h) => ({ at: h.createdAt, year: h.toAge.australianYear })),
      { at: now, year: charted.currentAge.australianYear },
    ];
    const level = levelByTerm(history, terms);
    const expected = expectedByTerm(child, terms, calendarYear);
    const axis = level.some((x) => x !== null) ? yearAxis([...level, ...expected]) : null;
    if (axis) chart = { subject: subjectName(charted.subject), labels: terms.map((t) => t.label), level, expected, ...axis };
  }

  // ── Sessions ───────────────────────────────────────────────────────────────
  const sessions: ParentView["sessions"] = recent.map((e) => {
    const note = e.tutorNotes[0];
    return {
      id: e.id,
      day: dayLabel(e.session.startTime, now, tz),
      mode: modeLabel(e.session.sessionMode),
      title: e.session.title,
      note: note ? { text: note.content, by: note.tutor.name ?? "Your tutor" } : null,
      tutor: e.session.tutor.name ?? "their tutor",
      // WF-12: whether the child was there. A live or not-yet-marked session says nothing rather than "Not marked".
      attendance: recentAttendance(e.session.status, e.session.attendanceRecords[0]?.status ?? null),
    };
  });
  const s = next?.session;
  const place =
    s?.sessionMode === "ONLINE" ? "Online" : s?.sessionMode === "HYBRID" ? (s.physicalLocation ? `${s.physicalLocation} or online` : "In room or online") : (s?.physicalLocation ?? "In room");
  const nextView: ParentView["next"] = s
    ? {
        when: whenLabel(s.startTime, tz),
        where: [s.title, place, s.tutor.name].filter(Boolean).join(" · "),
        mode: modeLabel(s.sessionMode),
        sessionId: s.id,
        canReport: s.status === "SCHEDULED" && s.startTime > now,
        reported: isAbsent(s.attendanceRecords[0]?.status),
        notice: noticeLabel(s.attendanceRecords[0]),
        online: canJoinOnline(s),
        label: `${whenLabel(s.startTime, tz)} · ${s.title}`,
        live: s.status === "LIVE",
      }
    : null;

  const star = stars.recent[0];
  const recognition: ParentView["recognition"] = star
    ? {
        label: star.label,
        note: star.note,
        by: star.tutorName,
        when: relativeDay(star.createdAt, now, tz),
        term: termStars > 0 ? `${termStars} star${termStars === 1 ? "" : "s"} this term` : null,
      }
    : null;

  // ── This term ──────────────────────────────────────────────────────────────
  const attended = attendance.filter((a) => (PRESENT as readonly string[]).includes(a.status)).length;
  const hwDone = homework.filter((h) => (DONE as readonly string[]).includes(h.status)).length;
  // WF-14: before the missed session ends, the catch-up "will be ready after the session".
  const catchupText = catchup ? catchUpLine(catchup, now, tz) : null;

  // ── Payments (Decimal → number on the server) ─────────────────────────────
  let payments: ParentView["payments"] = null;
  if (unpaid.length) {
    const total = unpaid.reduce((a, i) => a + i.balance.toNumber(), 0);
    const kids = new Set(unpaid.map((i) => i.studentId));
    const soonest = unpaid[0].dueDate;
    const who = kids.size > 1 ? `${kids.size} children` : first(children.find((c) => kids.has(c.id))?.name ?? "");
    payments = {
      amount: aud(total),
      what: `${unpaid.length} unpaid invoice${unpaid.length === 1 ? "" : "s"}${who ? ` · ${who}` : ""}`,
      // R2-3: "Was due" only once the due day has ended in the centre's zone
      due: `${daysPastDue(soonest, dayRangeInZone(now, tz).start) > 0 ? "Was due" : "Due"} ${dayLabel(soonest, now, tz) === "Today" ? "today" : dayLabel(soonest, now, tz)}`,
      href: `/dashboard/parent/payments/${unpaid[0].id}`,
      action: payLabel(readPaymentInstructions(centre?.settings ?? null)),
    };
  }

  const view: ParentView = {
    child: { id: child.id, first: first(child.name) },
    kids: children.map((c, i) => {
      const years = ageInYears(c.dateOfBirth, now, tz);
      return { id: c.id, name: c.name, sub: years === null ? "" : `age ${years}`, initials: initials(c.name), colour: AVATARS[i % AVATARS.length] };
    }),
    subjects,
    chart,
    sessions,
    next: nextView,
    recognition,
    term: {
      attended: termFigure(attended, attendance.length, "No sessions marked this term"),
      homework: termFigure(hwDone, homework.length, "No homework set this term"),
      catchup: catchupText,
    },
    payments,
  };

  // R2-5c: until every child has a photo and recording decision, the home leads with a card to Permissions (no redirect).
  const awaiting = new Set(await childrenAwaitingConsent(prisma, children.map((c) => c.id)));
  const waitingNames = children.filter((c) => awaiting.has(c.id)).map((c) => first(c.name));

  return (
    <main id="main-content" className={PAGE}>
      {tour}
      {waitingNames.length > 0 && (
        <section aria-labelledby="consent-card" className="mb-6 rounded-card border-2 border-[#0E7C86] bg-white px-5 py-4 dark:bg-gray-800">
          <h2 id="consent-card" className="text-base font-semibold text-ink dark:text-white">
            Before {waitingNames.length === 1 ? `${waitingNames[0]}'s` : "your children's"} first session: choose photo and recording permissions
          </h2>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">
            Tell the centre whether tutors may photograph written work and whether online sessions may be recorded
            {waitingNames.length > 1 ? ` (for ${waitingNames.join(", ")})` : ""}. You can change these at any time.
          </p>
          <Link href="/dashboard/parent/permissions" className={`${primaryButton} mt-3`}>Choose permissions</Link>
        </section>
      )}
      <ParentDashboardView v={view} />
    </main>
  );
}
