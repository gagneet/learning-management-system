// @featuretrace:student-pages — My Sessions (template B): upcoming grouped by day, in-room/online chip, Join only from 5 min before.
// Layer: frontend
// Data flow: app/dashboard/student/sessions/page.tsx (own enrolments) → SessionsView (pure, no hooks)
// Related: lib/student-pages.ts (joinOpen, sessionDays, placeOf, pastAttendance: "Waiting for the centre to confirm", WF-5)
// Tests: tests/api/student-pages-views.test.ts
import Link from "next/link";
import { Building2, CalendarX2, Clock, Laptop, MonitorPlay, User } from "lucide-react";
import { ListPage } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { PLACE_LABEL, type PastAttendance, type Place } from "@/lib/student-pages";
import type { StudentContext } from "@/lib/student-context";

export interface UpcomingRow {
  id: string;
  title: string;
  /** The level lesson or description. */
  subtitle: string;
  tutorName: string;
  timeText: string;
  minutes: number | null;
  place: Place;
  location: string | null;
  live: boolean;
  /** Set only while joining is open (live, or from 5 minutes before the start). */
  join: { href: string; external: boolean; label: string } | null;
  /** "Join opens at 4:55 pm" for online rows that aren't open yet. */
  joinOpensText: string | null;
}

export interface PastRow {
  id: string;
  title: string;
  subtitle: string;
  tutorName: string;
  whenText: string;
  attendance: PastAttendance;
}

const ATTENDANCE_CHIP: Record<PastRow["attendance"], { bg: string; ink: string }> = {
  Present: { bg: "#E9F5EE", ink: "#1F5C39" },
  Late: { bg: "#FCF5DD", ink: "#6B4E05" },
  Absent: { bg: "#FDECEA", ink: "#9B2A20" },
  Excused: { bg: "#F3F1EC", ink: "#4A5260" },
  "Not marked": { bg: "#F3F1EC", ink: "#4A5260" },
  Cancelled: { bg: "#F3F1EC", ink: "#4A5260" },
  "Waiting for the centre to confirm": { bg: "#F3F1EC", ink: "#4A5260" },
};

const CARD = "rounded-card-student border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
const H2 = "text-xl font-semibold text-ink dark:text-white";
const ROW_LINK = "card-link font-read text-[17px] font-medium text-ink focus:outline-none after:absolute after:inset-0 after:content-[''] dark:text-white";

function PlaceChip({ place, location }: { place: Place; location: string | null }) {
  const Icon = place === "room" ? Building2 : Laptop;
  return (
    <Chip bg={place === "room" ? "#EEF2F1" : "#EAF0FA"} ink={place === "room" ? "#0E5A62" : "#1E4A94"} className="gap-1 !whitespace-normal">
      <Icon className="h-3 w-3" aria-hidden="true" />
      {PLACE_LABEL[place]}
      {place === "room" && location ? ` · ${location}` : ""}
    </Chip>
  );
}

function UpcomingItem({ s, young }: { s: UpcomingRow; young: boolean }) {
  const joinCls =
    "relative z-10 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-role-student px-4 text-sm font-semibold text-white hover:bg-[#0B6A73]";
  return (
    <li className="relative grid grid-cols-[72px_minmax(0,1fr)] gap-x-4 gap-y-2 border-t border-line-soft px-5 py-4 first:border-t-0 has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-inset has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] sm:grid-cols-[88px_minmax(0,1fr)_auto] sm:items-center dark:border-gray-700">
      <span className="font-mono text-sm text-ink-2 dark:text-gray-300">{s.timeText}</span>
      <div className="flex min-w-0 flex-col gap-1">
        <h4 className="min-w-0">
          <Link href={`/dashboard/student/session/${s.id}`} className={`${ROW_LINK} ${young ? "!text-2xl" : ""}`}>
            {s.title}
          </Link>
        </h4>
        <span className="text-[13px] text-ink-2 dark:text-gray-300">{s.subtitle}</span>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-ink-2 dark:text-gray-300">
          <span className="inline-flex items-center gap-1">
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            {s.tutorName}
          </span>
          {s.minutes !== null && !young && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {s.minutes} min
            </span>
          )}
          <PlaceChip place={s.place} location={s.location} />
          {s.live && <Chip bg="#FDECEA" ink="#9B2A20">Live now</Chip>}
        </span>
      </div>
      <div className="col-span-2 flex flex-wrap items-center gap-2 sm:col-span-1 sm:justify-end">
        {s.join ? (
          s.join.external ? (
            <a href={s.join.href} target="_blank" rel="noopener noreferrer" className={joinCls} data-primary>
              <MonitorPlay className="h-4 w-4" aria-hidden="true" />
              {s.join.label}
            </a>
          ) : (
            <Link href={s.join.href} className={joinCls} data-primary>
              <MonitorPlay className="h-4 w-4" aria-hidden="true" />
              {s.join.label}
            </Link>
          )
        ) : (
          s.joinOpensText && <span className="text-[13px] text-ink-2 dark:text-gray-300">{s.joinOpensText}</span>
        )}
      </div>
    </li>
  );
}

export default function SessionsView({
  audience, upcoming, past,
}: {
  audience: StudentContext["audience"];
  upcoming: { key: string; label: string; items: UpcomingRow[] }[];
  past: PastRow[];
}) {
  // R2-9: ages 5–8 get the big title (ListPage), bigger row names, no minutes.
  const young = audience === "young";
  return (
    <ListPage audience={audience} title="My Sessions" description={young ? "Your lessons." : "Your lessons coming up, and the ones you've been to."}>
      <section aria-labelledby="upcoming-title" className="flex flex-col gap-4">
        <h2 id="upcoming-title" className={H2}>Upcoming Sessions</h2>
        {upcoming.length === 0 ? (
          <div className={`${CARD} flex items-center gap-3 px-6 py-8 text-ink-2 dark:text-gray-300`}>
            <CalendarX2 className="h-6 w-6 shrink-0" aria-hidden="true" />
            <p className="font-read text-[17px]">No upcoming sessions scheduled.</p>
          </div>
        ) : (
          upcoming.map((day) => (
            <section key={day.key} aria-labelledby={`day-${day.key}`} className={CARD}>
              <h3 id={`day-${day.key}`} className="border-b border-line-soft px-5 py-3 font-mono text-xs uppercase tracking-[0.06em] text-ink-2 dark:border-gray-700 dark:text-gray-300">
                {day.label}
              </h3>
              <ul>
                {day.items.map((s) => (
                  <UpcomingItem key={s.id} s={s} young={young} />
                ))}
              </ul>
            </section>
          ))
        )}
      </section>

      <section aria-labelledby="past-title" className="flex flex-col gap-4">
        <h2 id="past-title" className={H2}>Past Sessions</h2>
        {past.length === 0 ? (
          <p className={`${CARD} px-6 py-8 font-read text-[17px] text-ink-2 dark:text-gray-300`}>No past sessions yet.</p>
        ) : (
          <ul className={CARD}>
            {past.map((s) => {
              const chip = ATTENDANCE_CHIP[s.attendance];
              return (
                <li
                  key={s.id}
                  className="relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-t border-line-soft px-5 py-3.5 first:border-t-0 has-[.card-link:focus-visible]:ring-[3px] has-[.card-link:focus-visible]:ring-inset has-[.card-link:focus-visible]:ring-[var(--role-ink)] dark:has-[.card-link:focus-visible]:ring-[var(--role-pill)] dark:border-gray-700"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="min-w-0">
                      <Link href={`/dashboard/student/session/${s.id}`} className={ROW_LINK}>
                        {s.title}
                      </Link>
                    </h3>
                    <span className="text-[13px] text-ink-2 dark:text-gray-300">
                      {s.whenText} · {s.tutorName} · {s.subtitle}
                    </span>
                  </div>
                  <Chip bg={chip.bg} ink={chip.ink}>{s.attendance}</Chip>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </ListPage>
  );
}
