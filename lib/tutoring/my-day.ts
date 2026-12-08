// @featuretrace:tutor-my-day — Pure view rules for the tutor's My Day: greeting, date, session rows, stat deltas, charts.
// Layer: domain
// Data flow: getTutorMyDayData (centre timezone) → these helpers → MyDayView
// Related: lib/academic/tutor-actions.ts
//          app/dashboard/tutor/_home/MyDayView.tsx
//          app/dashboard/tutor/_home/MyDayClient.tsx
// Tests: tests/api/tutor-my-day.test.ts
import type { SessionMode, SessionStatus, TuitionSubject } from "@prisma/client";
import { zonedParts, zonedTimeToUtc } from "@/lib/academic/timezone";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

/** "Good morning" before 12, "Good afternoon" before 17, else "Good evening" — by the centre's clock. */
export function greeting(now: Date, timeZone: string): string {
  const { hour } = zonedParts(now, timeZone);
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** "Wednesday 2 December" in the centre's timezone (the eyebrow styles it upper-case). */
export function dateEyebrow(now: Date, timeZone: string): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-AU", { timeZone, weekday: "long", day: "numeric", month: "long" }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return `${p.weekday} ${p.day} ${p.month}`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** "6:00 PM" in the zone. */
export function clock(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(d);
}

export interface SessionTimes {
  id: string;
  status: SessionStatus;
  startTime: Date;
  endTime: Date | null;
  duration?: number | null;
}

/** Length assumed when a session has neither an end time nor a duration. */
export const DEFAULT_SESSION_MIN = 60;

/** When a session is due to end: endTime, else start + duration, else start + 60 min. */
export function sessionEnd(s: Pick<SessionTimes, "startTime" | "endTime" | "duration">): Date {
  if (s.endTime) return s.endTime;
  return new Date(s.startTime.getTime() + (s.duration ?? DEFAULT_SESSION_MIN) * MIN);
}

export type SessionPhase = "live" | "done" | "upcoming" | "cancelled";

export function sessionPhase(s: Pick<SessionTimes, "status">): SessionPhase {
  if (s.status === "LIVE") return "live";
  if (s.status === "COMPLETED") return "done";
  if (s.status === "CANCELLED") return "cancelled";
  return "upcoming";
}

/** "Live · 42 min", "Completed", "In 1 h 18 m", "In 18 min", "Due now · not started", "Ended · not started", "Cancelled". */
export function sessionStatusLabel(s: SessionTimes, now: Date): string {
  const phase = sessionPhase(s);
  if (phase === "live") return `Live · ${Math.max(0, Math.floor((now.getTime() - s.startTime.getTime()) / MIN))} min`;
  if (phase === "done") return "Completed";
  if (phase === "cancelled") return "Cancelled";
  if (sessionEnd(s) <= now) return "Ended · not started";
  const mins = Math.ceil((s.startTime.getTime() - now.getTime()) / MIN);
  if (mins <= 0) return "Due now · not started";
  return mins < 60 ? `In ${mins} min` : `In ${Math.floor(mins / 60)} h ${mins % 60} m`;
}

export interface SessionCta {
  label: string;
  href: string;
  primary: boolean;
}

/** The live session opens the console (solid); the others open the session page (plans, attendance). */
export function sessionCta(s: Pick<SessionTimes, "id" | "status">): SessionCta {
  const page = `/dashboard/tutor/sessions/${s.id}`;
  const phase = sessionPhase(s);
  if (phase === "live") return { label: "Open console", href: `${page}/live`, primary: true };
  if (phase === "upcoming") return { label: "Review plans", href: page, primary: false };
  return { label: "Open session", href: page, primary: false };
}

export type ModeKind = "room" | "hybrid" | "online";

export function sessionMode(mode: SessionMode, physicalLocation: string | null): { kind: ModeKind; label: string } {
  const room = physicalLocation?.trim();
  if (mode === "PHYSICAL") return { kind: "room", label: room ? `In room · ${room}` : "In room" };
  if (mode === "HYBRID") return { kind: "hybrid", label: room ? `Hybrid · ${room} + online` : "Hybrid" };
  return { kind: "online", label: "Online" };
}

/**
 * Home's slice of the day: what's running (live, or due now and not yet started), then the next session to start.
 * Sessions whose time is over drop off. The whole day is on Today's Sessions.
 */
export function upNext<T extends Pick<SessionTimes, "status" | "startTime" | "endTime" | "duration">>(sessions: T[], now: Date): T[] {
  const byStart = [...sessions].sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  const running = byStart.filter((s) => s.status === "LIVE" || (s.status === "SCHEDULED" && s.startTime <= now && sessionEnd(s) > now));
  const next = byStart.find((s) => s.status === "SCHEDULED" && s.startTime > now);
  return next ? [...running, next] : running;
}

/** "1 live now · next at 6:00 PM"; "All finished" when nothing is left; null with no sessions. */
export function sessionsDelta(sessions: SessionTimes[], now: Date, timeZone: string): string | null {
  if (sessions.length === 0) return null;
  const live = sessions.filter((s) => s.status === "LIVE").length;
  const next = sessions
    .filter((s) => s.status === "SCHEDULED" && s.startTime > now)
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())[0];
  const parts = [live ? `${live} live now` : null, next ? `next at ${clock(next.startTime, timeZone)}` : null].filter(Boolean);
  if (parts.length) return parts.join(" · ");
  // Scheduled sessions whose time has passed were never started: say so, rather than "Not started yet" at the end of the day.
  const waiting = sessions.filter((s) => s.status === "SCHEDULED");
  if (waiting.length === 0) return "All finished";
  const missed = waiting.filter((s) => sessionEnd(s) <= now).length;
  if (missed === waiting.length) return missed === 1 ? "1 ended without starting" : `${missed} ended without starting`;
  return "Not started yet";
}

/** "<1m", "4m", "20h", "3d" — list-row ages. */
export function shortAge(ms: number): string {
  if (ms < MIN) return "<1m";
  if (ms < HOUR) return `${Math.floor(ms / MIN)}m`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h`;
  return `${Math.floor(ms / DAY)}d`;
}

/** "4 min", "2 h", "3 d" — for sentences. */
export function waitWords(ms: number): string {
  if (ms < HOUR) return `${Math.max(0, Math.floor(ms / MIN))} min`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)} h`;
  return `${Math.floor(ms / DAY)} d`;
}

export const SUBJECT_LABEL: Record<TuitionSubject, string> = {
  ENGLISH: "English",
  MATHEMATICS: "Maths",
  SCIENCE: "Science",
  STEM: "STEM",
  READING: "Reading",
  WRITING: "Writing",
};

/** "L7.2 · Lesson 4 · Multiplying decimals" (level omitted when unknown). */
export function lessonLine(lesson: { lessonNumber: number; title: string }, level: string | null): string {
  return [level ? `L${level}` : null, `Lesson ${lesson.lessonNumber}`, lesson.title].filter(Boolean).join(" · ");
}

export interface GapRow {
  label: string;
  value: number;
}

const YEAR_MS = 365.25 * DAY;

/**
 * Numeracy assessment age minus actual age (years, 1 dp), most behind first. Assessment age follows the
 * assessment grid's convention (ageYear + ageMonth / 12). Students without a birth date are left out.
 */
export function levelGapRows(
  rows: { name: string; dateOfBirth: Date | null; ageYear: number; ageMonth: number }[],
  now: Date,
  limit = 10,
): GapRow[] {
  return rows
    .flatMap((r) => {
      if (!r.dateOfBirth) return [];
      const actual = (now.getTime() - r.dateOfBirth.getTime()) / YEAR_MS;
      const value = Math.round((r.ageYear + r.ageMonth / 12 - actual) * 10) / 10;
      return [{ label: r.name, value: Object.is(value, -0) ? 0 : value }];
    })
    .sort((a, b) => a.value - b.value || a.label.localeCompare(b.label))
    .slice(0, limit);
}

/** One bar per session this week, in time order, labelled with the weekday in the centre's zone. */
export function weekLoad(sessions: { startTime: Date; students: number }[], timeZone: string): GapRow[] {
  const day = new Intl.DateTimeFormat("en-AU", { timeZone, weekday: "short" });
  return [...sessions]
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime())
    .map((s) => ({ label: day.format(s.startTime), value: s.students }));
}

/** [Monday 00:00, next Monday 00:00) of the week containing `now`, in the centre's zone. */
export function weekRangeInZone(now: Date, timeZone: string): { start: Date; end: Date } {
  const p = zonedParts(now, timeZone);
  const back = (new Date(Date.UTC(p.year, p.month, p.day)).getUTCDay() + 6) % 7;
  return {
    start: zonedTimeToUtc(p.year, p.month, p.day - back, 0, 0, timeZone),
    end: zonedTimeToUtc(p.year, p.month, p.day - back + 7, 0, 0, timeZone),
  };
}
