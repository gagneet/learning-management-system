// @featuretrace:p7-admin — Class schedule (template E): a week calendar of the class's recurring slots, the rules, and Add rule.
// R2-12: the calendar and the header show the class's real sessions too ("Meets Mon 16:30"), not only its rules.
// Layer: router
// Data flow: auth() (admins, centre-scoped) → classCohort + scheduleRules + sessions (±5 weeks) → weekSlots / weeklyPattern (centre-local) → WeekCalendar + rules + ScheduleRuleForm
// Related: lib/admin/week-calendar.ts, app/admin/classes/[id]/schedule/WeekCalendar.tsx, app/admin/classes/[id]/schedule/ScheduleRuleForm.tsx
import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { mondayOf, weekSlots, weeklyPattern } from "@/lib/admin/week-calendar";
import { DataTable, PageBody, RecordHeader, TD, TH, secondaryButton } from "@/components/templates";
import { SubjectChip } from "@/components/ui/Chip";
import { ScheduleRuleForm } from "./ScheduleRuleForm";
import { WeekCalendar } from "./WeekCalendar";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const shift = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
const short = (date: string) => formatInZone(`${date}T00:00:00Z`, "UTC", "dayMonth");

export default async function ClassSchedulePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ week?: string }> }) {
  const session = await auth();
  const { id } = await params;

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (!["SUPER_ADMIN", "CENTER_ADMIN"].includes(user.role)) {
    redirect("/dashboard");
  }

  const classData = await prisma.classCohort.findUnique({
    where: { id },
    include: { scheduleRules: { orderBy: { createdAt: "asc" } }, teacher: { select: { name: true } } },
  });

  if (!classData || (user.role !== "SUPER_ADMIN" && classData.centreId !== user.centerId)) {
    notFound();
  }

  const tz = await centreTimezone(classData.centreId);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const { week } = await searchParams;
  const monday = mondayOf(week && /^\d{4}-\d{2}-\d{2}$/.test(week) && !Number.isNaN(Date.parse(week)) ? week : today);
  // The class's booked sessions from four weeks before this week to four after it (its real weekly pattern).
  const at = Date.parse(`${monday}T00:00:00Z`);
  const sessions = await prisma.session.findMany({
    where: { classId: id, status: { not: "CANCELLED" }, startTime: { gte: new Date(at - 29 * 86_400_000), lt: new Date(at + 36 * 86_400_000) } },
    select: { id: true, startTime: true, endTime: true, duration: true },
    orderBy: { startTime: "asc" },
  });
  const days = weekSlots(classData.scheduleRules, monday, sessions, tz);
  const pattern = weeklyPattern(sessions, tz);
  const base = `/admin/classes/${id}/schedule`;
  const active = classData.scheduleRules.filter((r) => r.isActive).length;
  const meets = pattern.length > 0 ? `Meets ${pattern.join(", ")}` : "No sessions booked";

  return (
    <PageBody>
      <RecordHeader
        name={classData.name}
        eyebrow="Class schedule"
        icon={<CalendarDays className="h-6 w-6" />}
        meta={`${classData.teacher.name} · ${meets} · ${active} schedule rule${active === 1 ? "" : "s"} · times in ${tz}`}
        chips={<SubjectChip subject={classData.subject} />}
      />

      <section aria-labelledby="week-title" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="week-title" className="flex-1 text-lg font-semibold text-ink dark:text-white">
            Week of {short(monday)}
          </h2>
          <nav aria-label="Weeks" className="flex gap-2">
            <Link href={`${base}?week=${shift(monday, -7)}`} className={secondaryButton}>
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous week
            </Link>
            {monday !== mondayOf(today) && (
              <Link href={base} className={secondaryButton}>
                This week
              </Link>
            )}
            <Link href={`${base}?week=${shift(monday, 7)}`} className={secondaryButton}>
              Next week
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
        <WeekCalendar days={days} today={today} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="rules-title" className="flex flex-col gap-3">
          <h2 id="rules-title" className="text-lg font-semibold text-ink dark:text-white">
            Schedule rules
          </h2>
          {classData.scheduleRules.length === 0 ? (
            <p className="rounded-card border border-line bg-white px-5 py-6 text-sm text-ink-2 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
              No schedule rules yet. The calendar shows the sessions already booked for this class; add a rule to book more.
            </p>
          ) : (
            <DataTable caption="Schedule rules" minWidth={560}>
              <thead>
                <tr>
                  <th scope="col" className={TH}>Recurrence</th>
                  <th scope="col" className={TH}>Days</th>
                  <th scope="col" className={TH}>Time</th>
                  <th scope="col" className={TH}>Period</th>
                  <th scope="col" className={TH}>Status</th>
                </tr>
              </thead>
              <tbody>
                {classData.scheduleRules.map((rule) => (
                  <tr key={rule.id}>
                    <td className={TD}>{rule.recurrence.charAt(0) + rule.recurrence.slice(1).toLowerCase()}</td>
                    <td className={TD}>{rule.daysOfWeek.map((d) => DAY_NAMES[d]).join(", ")}</td>
                    <td className={`${TD} font-mono text-xs`}>
                      {rule.startTime} ({rule.durationMin} min)
                    </td>
                    <td className={`${TD} text-ink-2 dark:text-gray-300`}>
                      {formatInZone(rule.startDate, tz, "date")} – {rule.endDate ? formatInZone(rule.endDate, tz, "date") : "Ongoing"}
                    </td>
                    <td className={TD}>{rule.isActive ? "Active" : "Paused"}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </section>

        <section aria-labelledby="add-rule-title" className="flex flex-col gap-3 self-start rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800">
          <h2 id="add-rule-title" className="text-base font-semibold text-ink dark:text-white">
            Add schedule rule
          </h2>
          <ScheduleRuleForm classId={id} />
        </section>
      </div>
    </PageBody>
  );
}
