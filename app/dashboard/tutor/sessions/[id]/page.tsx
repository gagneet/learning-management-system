// @featuretrace:tutoring-plan — Tutor's session page (template C): header with "Start session" into the console, attendance tiles,
//                              the roster split in the room / online, the plan summary, every student's plan (PlanEditor) and attendance.
//                              Roster rows show a parent's late / online notice; the register's place decides room or online (WF-14c).
// @featuretrace:group-goals — AUD-ui-6: the session's class goal this week (progress) and "Set a group goal".
// Layer: frontend
// Data flow: auth() → prisma.session (own, with enrolments + planItems + attendance) + open video joins (hybrid)
//            → rosterGroups / PlanEditor (centre-scoped)
// Related: components/tutoring/PlanEditor.tsx
//          components/tutoring/SessionListParts.tsx
//          lib/tutoring/session-views.ts (rosterGroups — same location rule as the live console)
//          lib/tutoring/levels.ts
//          lib/rewards/load.ts (groupGoalForClass), components/rewards/GroupGoalForm.tsx
import { noticeLabel } from "@/lib/absences";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { PlanItemKind } from "@prisma/client";
import { CalendarDays, ClipboardCheck, ExternalLink, Play, Printer, Video } from "lucide-react";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { levelLabel } from "@/lib/tutoring/levels";
import { LOCATION_LABEL } from "@/lib/tutoring/console";
import { rosterGroups, seatsLabel } from "@/lib/tutoring/session-views";
import PlanEditor from "@/components/tutoring/PlanEditor";
import ResolveSession from "@/components/tutoring/ResolveSession";
import { neverStarted } from "@/lib/tutoring/run-sheet";
import { Banner } from "@/components/ui/Banner";
import { KIND, LOCATION_ICON } from "@/components/tutoring/ConsoleParts";
import { ACTION_PRIMARY, ACTION_SECONDARY, ModeChip, StatusChip, sessionMinutes } from "@/components/tutoring/SessionListParts";
import { PageBody, RecordHeader } from "@/components/templates";
import { Card, StatTile } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { SeatBar } from "@/components/ui/SeatBar";
import GroupGoalForm from "@/components/rewards/GroupGoalForm";
import { groupGoalForClass } from "@/lib/rewards/load";

const H2 = "text-base font-semibold text-ink dark:text-white";
const ATTENDANCE_CHIP: Record<string, { bg: string; ink: string; label: string }> = {
  PRESENT: { bg: "#E9F5EE", ink: "#1F5C39", label: "Present" },
  LATE: { bg: "#FCF5DD", ink: "#6B4E05", label: "Late" },
  ABSENT: { bg: "#FDECEA", ink: "#9B2A20", label: "Absent" },
  EXCUSED: { bg: "#F3F1EC", ink: "#4A5260", label: "Excused" },
};

export default async function SessionDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");
  const { id } = await params;

  const s = await prisma.session.findUnique({
    where: { id },
    include: {
      studentEnrollments: {
        include: {
          student: { select: { id: true, name: true, email: true } },
          planItems: { orderBy: { order: "asc" }, include: { carriedFrom: { select: { enrollment: { select: { session: { select: { startTime: true } } } } } } } },
        },
        orderBy: { student: { name: "asc" } },
      },
      attendanceRecords: {
        include: { student: { select: { id: true, name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  // NOT-10: a session that is gone (an old "Session not started" link) opens My Sessions with a banner.
  if (!s) redirect("/dashboard/tutor/sessions?gone=1");
  if (s.tutorId !== user.id) redirect("/dashboard"); // own sessions only

  // Level label (staff view) of the lesson each plan was built from
  const lessonIds = s.studentEnrollments.flatMap((e) => e.planItems.map((i) => i.ageLessonId)).filter((x): x is string => !!x);
  const timeZone = await centreTimezone(s.centreId);
  // AUD-ui-6: a session of a running class can set the class's goal for this week (not from a cancelled session).
  const cls =
    s.classId && s.status !== "CANCELLED"
      ? await prisma.classCohort.findFirst({ where: { id: s.classId, centreId: s.centreId, status: "ACTIVE", isActive: true }, select: { id: true, name: true } })
      : null;
  const [planLessons, inCall, goal] = await Promise.all([
    lessonIds.length
      ? prisma.ageAssessmentLesson.findMany({
          where: { id: { in: [...new Set(lessonIds)] } },
          select: { id: true, subject: true, assessmentAge: { select: { displayLabel: true, australianYear: true } } },
        })
      : Promise.resolve([]),
    // Hybrid sessions: an open video-call join means the student is online (same rule as the live console).
    s.sessionMode === "HYBRID"
      ? prisma.videoParticipant.findMany({ where: { sessionId: s.id, leftAt: null }, select: { userId: true } })
      : Promise.resolve([]),
    cls ? groupGoalForClass(cls.id, timeZone) : Promise.resolve(null),
  ]);
  const placementByLesson = new Map(planLessons.map((l) => [l.id, `${l.subject.toLowerCase()} ${levelLabel(l.assessmentAge, "STAFF")}`]));
  const levelOf = (items: { ageLessonId: string | null }[]) => {
    const lessonId = items.find((i) => i.ageLessonId)?.ageLessonId;
    return (lessonId && placementByLesson.get(lessonId)) || null;
  };

  const registerOf = new Map(s.attendanceRecords.map((r) => [r.studentId, r]));
  const roster = rosterGroups(
    s.sessionMode,
    s.studentEnrollments.map((e) => {
      const register = registerOf.get(e.student.id);
      const planned = e.planItems.filter((i) => i.status !== "SKIPPED");
      const tutor = e.planItems.find((i) => i.kind === "TUTOR_LED");
      return {
        id: e.student.id,
        name: e.student.name ?? "Student",
        level: levelOf(e.planItems),
        planDone: planned.filter((i) => i.status === "DONE").length,
        planTotal: planned.length,
        tutorAt: tutor ? `+${tutor.startMinute}–${tutor.startMinute + tutor.plannedMinutes}m` : null,
        // WF-14c: the register's place (a parent's "joining online") and what the parent said ("Late ~15 min").
        marked: register?.location ?? null,
        notice: noticeLabel(register),
      };
    }),
    new Set(inCall.map((v) => v.userId)),
  );

  // Plan summary: minutes of each kind across the group, and the tutor's one-to-one order.
  const allItems = s.studentEnrollments.flatMap((e) => e.planItems.filter((i) => i.status !== "SKIPPED").map((i) => ({ ...i, studentName: e.student.name ?? "Student" })));
  const minutesBy = (kind: PlanItemKind) => allItems.filter((i) => i.kind === kind).reduce((n, i) => n + i.plannedMinutes, 0);
  const oneToOne = allItems.filter((i) => i.kind === "TUTOR_LED").sort((a, b) => a.startMinute - b.startMinute);

  const present = s.attendanceRecords.filter((a) => a.status === "PRESENT").length;
  const absent = s.attendanceRecords.filter((a) => a.status === "ABSENT").length;
  const total = s.attendanceRecords.length;
  // A late student still attended.
  const attended = s.attendanceRecords.filter((a) => a.status === "PRESENT" || a.status === "LATE").length;
  const rate = total > 0 ? Math.round((attended / total) * 100) : 0;

  const mins = sessionMinutes(s);
  const when = formatInZone(s.startTime, timeZone, "longDateTime");
  const live = s.status === "LIVE";
  // Ended or cancelled: nothing left to start. The next job is the register.
  const over = s.status === "COMPLETED" || s.status === "CANCELLED";
  const video = s.sessionMode === "ONLINE" || s.sessionMode === "HYBRID";
  const studentCount = s.studentEnrollments.length;

  return (
    <PageBody gap="gap-5">
      <RecordHeader
        name={s.title}
        eyebrow="Session"
        icon={<CalendarDays className="h-6 w-6" />}
        meta={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-mono text-xs">{when}{mins ? ` · ${mins} min` : ""}</span>
            <ModeChip mode={s.sessionMode} physicalLocation={s.physicalLocation} />
          </span>
        }
        chips={
          <>
            <StatusChip status={s.status} />
            <span className="inline-flex items-center gap-2 text-xs text-ink-2 dark:text-gray-300">
              <SeatBar count={studentCount} />
              {seatsLabel(studentCount, s.maxStudents)}
            </span>
          </>
        }
        actions={
          <>
            {video && !over && (
              <Link href={`/dashboard/tutor/sessions/${s.id}/video`} className={ACTION_SECONDARY}>
                <Video className="h-4 w-4" aria-hidden="true" />
                {live ? "Live video session" : "Start video session"}
              </Link>
            )}
            <Link href={`/dashboard/tutor/sessions/${s.id}/labels`} className={ACTION_SECONDARY}>
              <Printer className="h-4 w-4" aria-hidden="true" />
              Paper labels
            </Link>
            {over ? (
              s.status === "COMPLETED" && (
                <Link href={`/dashboard/tutor/attendance/${s.id}`} className={ACTION_PRIMARY}>
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                  {/* WF-3b: on a completed session the register page is the wrap-up */}
                  {s.studentEnrollments.some((e) => !e.wrapUpAt) ? "Wrap up" : "Edit wrap-up"}
                </Link>
              )
            ) : (
              <Link href={`/dashboard/tutor/sessions/${s.id}/live`} className={ACTION_PRIMARY}>
                <Play className="h-4 w-4" aria-hidden="true" />
                {live ? "Open tutor console" : "Start session"}
              </Link>
            )}
          </>
        }
      />

      {(s.description || s.meetingLink || s.recordingUrl) && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2 dark:text-gray-300">
          {s.description && <p className="min-w-0 flex-1">{s.description}</p>}
          {s.meetingLink && (
            <a href={s.meetingLink} target="_blank" rel="noopener noreferrer" className={ACTION_SECONDARY}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              External meeting link<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
          {s.recordingUrl && (
            <a href={s.recordingUrl} target="_blank" rel="noopener noreferrer" className={ACTION_SECONDARY}>
              <Video className="h-4 w-4" aria-hidden="true" />
              View recording<span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      )}

      {neverStarted(s, new Date()) && (
        <Banner tone="warning" testId="never-started" title="This session's time has passed and it was never started.">
          <p className="mb-2">Say whether it ran, so the register, parents and students are not left waiting.</p>
          <ResolveSession sessionId={s.id} title={s.title} registerHref={`/dashboard/tutor/attendance/${s.id}`} />
        </Banner>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile value={`${total} of ${studentCount}`} label="Register marked" />
        <StatTile value={present} label="Present" />
        <StatTile value={absent} label="Absent" tone={absent > 0 ? "warning" : "default"} />
        <StatTile value={total > 0 ? `${rate}%` : "—"} label="Attendance Rate" />
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-labelledby="roster" className="flex flex-col gap-3">
          <h2 id="roster" className={H2}>Roster</h2>
          {roster.length === 0 ? (
            <Card><p className="text-sm text-ink-2 dark:text-gray-300">No students in this session yet.</p></Card>
          ) : (
            <div className={`grid grid-cols-1 gap-3 ${roster.length > 1 ? "md:grid-cols-2" : ""}`}>
              {roster.map((g) => {
                const Icon = LOCATION_ICON[g.location];
                return (
                  <Card key={g.location} className="!p-0">
                    <h3 className="flex items-center gap-2 border-b border-line-soft px-4 py-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:border-gray-700 dark:text-gray-300">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {g.title}
                      <span className="ml-auto font-mono font-normal normal-case tracking-normal text-ink-3 dark:text-gray-400">{g.tiles.length}</span>
                    </h3>
                    <ul className="divide-y divide-line-soft dark:divide-gray-700">
                      {g.tiles.map((t) => (
                        <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
                          <Link href={`/dashboard/tutor/students/${t.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline-offset-4 hover:underline dark:text-white">
                            {t.name}
                          </Link>
                          {t.level && <span className="text-xs capitalize text-ink-2 dark:text-gray-300">{t.level}</span>}
                          {t.notice && (
                            <span className="rounded-full bg-[#FDF1E6] px-2 py-0.5 text-xs font-medium text-[#9A4A0C] dark:bg-amber-900/40 dark:text-amber-200">{t.notice}</span>
                          )}
                          <span className="ml-auto flex items-center gap-2 font-mono text-[11px] text-ink-2 dark:text-gray-300">
                            {t.tutorAt && <span>with you {t.tutorAt}</span>}
                            <span>{t.planDone}/{t.planTotal} done</span>
                          </span>
                          <span className="sr-only">{LOCATION_LABEL[t.location]}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                );
              })}
            </div>
          )}
          {s.sessionMode === "HYBRID" && (
            <p className="text-xs text-ink-2 dark:text-gray-300">Students show as online once they join the video call; nobody is assumed to be in the room.</p>
          )}
        </section>

        <section aria-labelledby="plan-summary" className="flex flex-col gap-3">
          <h2 id="plan-summary" className={H2}>Plan summary</h2>
          <Card className="flex flex-col gap-4">
            <dl className="grid grid-cols-3 gap-2">
              {(["COMPUTER", "TUTOR_LED", "WRITTEN"] as const).map((k) => {
                const { label, Icon } = KIND[k];
                return (
                  <div key={k} className="rounded-xl bg-paper px-3 py-2.5 dark:bg-gray-900">
                    <dt className="flex items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="mt-0.5 font-mono text-lg font-semibold text-ink dark:text-white">{minutesBy(k)}m</dd>
                  </div>
                );
              })}
            </dl>
            <div>
              <h3 className="text-[13px] font-semibold text-ink dark:text-white">Your one-to-one order</h3>
              {oneToOne.length === 0 ? (
                <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">No time with you is planned.</p>
              ) : (
                <ol className="mt-2 flex flex-col gap-1.5">
                  {oneToOne.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 text-sm">
                      <span className="w-20 font-mono text-xs text-ink-2 dark:text-gray-300">+{i.startMinute}–{i.startMinute + i.plannedMinutes}m</span>
                      <span className="text-ink dark:text-white">{i.studentName}</span>
                      {i.status === "DONE" && <Chip bg="#E9F5EE" ink="#1F5C39">Done</Chip>}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>

          {cls && (
            <>
              <h2 id="group-goal" className={H2}>Group goal: {cls.name}</h2>
              <Card className="flex flex-col gap-4">
                {goal ? (
                  <div className="flex flex-col gap-2">
                    <p className="text-sm text-ink dark:text-white">{goal.title}</p>
                    <div
                      role="meter"
                      aria-label="Group goal this week"
                      aria-valuemin={0}
                      aria-valuemax={goal.target}
                      aria-valuenow={Math.min(goal.done, goal.target)}
                      aria-valuetext={`${goal.done} of ${goal.target} lessons`}
                      className="h-3 overflow-hidden rounded-full bg-[#EEF2F1] dark:bg-gray-700"
                    >
                      <div className="h-full rounded-full bg-owl" style={{ width: `${goal.pct}%` }} />
                    </div>
                    <p className="flex justify-between text-xs text-ink-2 dark:text-gray-300">
                      <span>
                        <strong className="text-ink dark:text-white">{goal.done}</strong> of {goal.target} lessons mastered
                        {goal.reached ? " · reached" : ""}
                      </span>
                      <span>{goal.daysLeft === 0 ? "Last day" : `${goal.daysLeft} ${goal.daysLeft === 1 ? "day" : "days"} left`}</span>
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-ink-2 dark:text-gray-300">No goal this week. Students see the goal and the group&apos;s progress on their Home.</p>
                )}
                <GroupGoalForm classId={cls.id} current={goal ? { title: goal.title, target: goal.target } : null} />
              </Card>
            </>
          )}
        </section>
      </div>

      <section aria-labelledby="student-plans" className="flex flex-col gap-3">
        <h2 id="student-plans" className={H2}>Student plans</h2>
        <PlanEditor
          plans={s.studentEnrollments.map((e) => ({
            enrollmentId: e.id,
            studentName: e.student.name ?? "Student",
            level: levelOf(e.planItems),
            items: e.planItems.map((i) => ({
              id: i.id,
              order: i.order,
              kind: i.kind,
              title: i.title,
              startMinute: i.startMinute,
              plannedMinutes: i.plannedMinutes,
              status: i.status,
              carriedFrom: i.carriedFrom ? formatInZone(i.carriedFrom.enrollment.session.startTime, timeZone, "date") : null,
            })),
          }))}
        />
      </section>

      <section aria-labelledby="attendance" className="flex flex-col gap-3">
        <h2 id="attendance" className={H2}>Attendance ({total})</h2>
        {total === 0 ? (
          <Card><p className="text-sm text-ink-2 dark:text-gray-300">No attendance records yet.</p></Card>
        ) : (
          <Card className="!p-0">
            <ul className="divide-y divide-line-soft dark:divide-gray-700">
              {s.attendanceRecords.map((r) => {
                const chip = ATTENDANCE_CHIP[r.status] ?? { bg: "#F3F1EC", ink: "#4A5260", label: r.status };
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                    <Chip bg={chip.bg} ink={chip.ink}>{chip.label}</Chip>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink dark:text-white">{r.student.name}</span>
                      <span className="block text-xs text-ink-2 dark:text-gray-300">{r.student.email}</span>
                    </span>
                    {r.markedAt && (
                      <span className="font-mono text-xs text-ink-2 dark:text-gray-300">
                        Marked {formatInZone(r.markedAt, timeZone, "time")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
      </section>
    </PageBody>
  );
}
