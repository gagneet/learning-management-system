"use client";
// @featuretrace:tutor-student-profile — Tabs of a student's record: overview (subject level cards), plan, notes timeline, recognition, assessments, goals, strengths, activity.
// Layer: frontend
// Data flow: page.tsx props → tab in ?tab= (useUrlParam) → POST /api/v1/tutor-notes · /api/v1/student-traits → router.refresh
// @featuretrace:tutor-note-edit — Notes tab: Edit (the author) and Delete (the author or a centre leader) on each note (AUD-ui-4).
// Layer: frontend
// Data flow: canEditNote / canDeleteNote → PATCH / DELETE /api/v1/tutor-notes/[id] → router.refresh (centre-scoped)
// Related: app/dashboard/tutor/students/[studentId]/page.tsx
//          components/tutoring/GiveStar.tsx
//          lib/tutor-students.ts

import type { BadgeView } from "@/lib/gamification-utils";
import type { StarView } from "@/lib/rewards/load";
import type { LevelCard } from "@/lib/tutor-students";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Award, BookOpen, ClipboardList, Eye, EyeOff, Laptop, PenLine, Star } from "lucide-react";
import { useUrlParam } from "@/components/list/useUrlParam";
import { formatInZone } from "@/lib/academic/timezone";
import { Segmented } from "@/components/ui/Segmented";
import { Card, StatTile } from "@/components/ui/Card";
import { masteryPoints } from "@/lib/config/gamification";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { LevelGapBar } from "@/components/tutoring/LevelGapBar";
import { DataTable, TD, TH, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";
import { FormMessage } from "@/components/ui/Banner";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { canDeleteNote, canEditNote } from "@/lib/tutor-notes";
import type { Role } from "@prisma/client";


// Type definitions based on Prisma schema
type Student = {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  dateOfBirth: Date | null;
  ageTier: string;
  createdAt: Date;
};

type AcademicProfile = {
  id: string;
  userId: string;
  chronologicalAge: number | null;
  readingAge: number | null;
  numeracyAge: number | null;
  spellingAge: number | null;
  comprehensionIndex: number | null;
  writingProficiency: number | null;
  subjectLevels: unknown;
  createdAt: Date;
  updatedAt: Date;
} | null;


type Achievement = {
  id: string;
  category: string;
  title: string;
  value: number | null;
  description: string | null;
  earnedAt: Date;
};

type GamificationProfile = {
  id: string;
  userId: string;
  xp: number;
  totalXP: number | null;
  badges: BadgeView[];
  achievements: Achievement[];
} | null;

type Enrollment = {
  id: string;
  userId: string;
  courseId: string;
  progress: number;
  enrolledAt: Date;
  course: {
    id: string;
    title: string;
    slug: string;
    teacher: {
      name: string;
    };
  };
};

type StudentAssessment = {
  id: string;
  studentId: string;
  courseId: string;
  assessedGradeLevel: number;
  readingAge: number | null;
  numeracyAge: number | null;
  spellingAge: number | null;
  comprehensionLevel: number | null;
  writingLevel: number | null;
  lastAssessedAt: Date;
  assessedById: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  course: {
    title: string;
  };
};

type StudentGoal = {
  id: string;
  studentId: string;
  goalText: string;
  category: string | null;
  targetDate: Date | null;
  isAchieved: boolean;
  achievedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type AwardRedemption = {
  id: string;
  studentId: string;
  awardId: string;
  xpSpent: number;
  status: string;
  redeemedAt: Date;
  fulfilledAt: Date | null;
  notes: string | null;
  award: {
    id: string;
    name: string;
    description: string | null;
    awardType: string;
    xpCost: number;
    stockQuantity: number | null;
    imageUrl: string | null;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
    centreId: string;
  };
};

type TutorNote = {
  id: string;
  studentId: string;
  courseId: string | null;
  tutorId: string;
  enrollmentId: string | null;
  content: string;
  visibility: string;
  createdAt: Date;
  updatedAt: Date;
  tutor: {
    name: string;
  };
};

type StudentSessionEnrollment = {
  id: string;
  studentId: string;
  sessionId: string;
  courseId: string | null;
  lessonId: string | null;
  exerciseContent: unknown;
  assessmentData: unknown;
  completed: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  session: {
    id: string;
    title: string;
    startTime: Date;
    endTime: Date | null;
    status: string;
    sessionMode: string;
    tutor: {
      name: string;
    };
  };
  course: {
    title: string;
  } | null;
};

type HomeworkAssignment = {
  id: string;
  centreId: string;
  studentId: string;
  courseId: string | null;
  exerciseId: string;
  assignedById: string;
  sessionEnrollmentId: string | null;
  dueDate: Date;
  status: string;
  totalMaxScore: number;
  totalScore: number | null;
  startedAt: Date | null;
  submittedAt: Date | null;
  gradedAt: Date | null;
  gradedById: string | null;
  feedback: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  course: {
    title: string;
  } | null;
  exercise: {
    title: string;
  };
  assignedBy: {
    name: string;
  };
};

type AttendanceRecord = {
  id: string;
  studentId: string;
  sessionId: string;
  status: string;
  markedAt: Date | null;
  markedById: string | null;
  notes: string | null;
  centreId: string;
  createdAt: Date;
  updatedAt: Date;
  session: {
    id: string;
    title: string;
    startTime: Date;
  };
  markedBy: {
    name: string;
  } | null;
};

type StudentStrengthWeakness = {
  id: string;
  studentId: string;
  courseId: string | null;
  type: string;
  description: string;
  identifiedBy: string;
  createdAt: Date;
  updatedAt: Date;
  course: {
    title: string;
  } | null;
  identifier: {
    name: string;
  };
};

type Stats = {
  totalSessions: number;
  attendanceRate: number;
  avgProgress: number;
  pendingHomework: number;
  completedHomework: number;
};

type PlanEnrollment = {
  id: string;
  session: { title: string; startTime: Date; tutor: { name: string } };
  planItems: { id: string; kind: string; title: string; plannedMinutes: number; status: string }[];
};

interface StudentProfileClientProps {
  student: Student;
  academicProfile: AcademicProfile;
  gamificationProfile: GamificationProfile;
  enrollments: Enrollment[];
  assessments: StudentAssessment[];
  goals: StudentGoal[];
  awards: AwardRedemption[];
  notes: TutorNote[];
  /** The signed-in staff member: which notes show Edit and Delete. */
  viewer: { id: string; role: Role };
  sessions: StudentSessionEnrollment[];
  homeworkAssignments: HomeworkAssignment[];
  attendance: AttendanceRecord[];
  traits: StudentStrengthWeakness[];
  levels: LevelCard[];
  stars: { total: number; recent: StarView[] };
  plans: PlanEnrollment[];
  stats: Stats;
  /** The centre's zone (centreTimezone()): every date reads on the centre's calendar. */
  timeZone: string;
}

const TABS = ["overview", "plan", "notes", "awards", "assessments", "goals", "strengths", "activity"] as const;
type TabType = (typeof TABS)[number];
const TAB_LABEL: Record<TabType, string> = {
  overview: "Overview",
  plan: "Plan",
  notes: "Notes",
  awards: "Recognition",
  assessments: "Assessments",
  goals: "Goals",
  strengths: "Strengths",
  activity: "Activity",
};

// Status words with a tint; the word is always shown, so colour is never the only signal.
const GOOD = "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/50 dark:text-green-200";
const WARN = "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/50 dark:text-amber-200";
const BAD = "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/50 dark:text-red-200";
const INFO = "bg-[#EAF0FA] text-[#1E4A94] dark:bg-blue-950/50 dark:text-blue-200";
const NEUTRAL = "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200";
const STATUS_TONE: Record<string, string> = {
  ACTIVE: INFO, ACHIEVED: GOOD, NOT_STARTED: WARN, IN_PROGRESS: INFO, SUBMITTED: INFO, GRADED: GOOD,
  PENDING: WARN, FULFILLED: GOOD, REJECTED: BAD, PRESENT: GOOD, ABSENT: BAD, LATE: WARN, EXCUSED: INFO,
  SCHEDULED: INFO, LIVE: GOOD, COMPLETED: NEUTRAL, CANCELLED: BAD, DONE: GOOD, TODO: NEUTRAL, SKIPPED: WARN,
};
const words = (s: string) => s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ");

function StatusChip({ status }: { status: string }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[status] ?? NEUTRAL}`}>{words(status)}</span>;
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <h2 className="flex-1 text-base font-semibold text-ink dark:text-white">{children}</h2>
      {action}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-card border border-dashed border-line px-5 py-6 text-center text-sm text-ink-2 dark:border-gray-700 dark:text-gray-300">{children}</p>;
}

const PLAN_ICON: Record<string, typeof BookOpen> = { TUTOR_LED: BookOpen, COMPUTER: Laptop, WRITTEN: PenLine };
const PLAN_KIND: Record<string, string> = { TUTOR_LED: "With tutor", COMPUTER: "On screen", WRITTEN: "Written" };

export function StudentProfileClient({
  student, academicProfile, gamificationProfile, enrollments, assessments, goals, awards, notes, viewer, sessions,
  homeworkAssignments, attendance, traits, levels, stars, plans, stats, timeZone,
}: StudentProfileClientProps) {
  const formatDate = (date: Date | null): string => formatInZone(date, timeZone, "date");
  const formatDateTime = (date: Date): string => formatInZone(date, timeZone, "dateTime");
  const router = useRouter();
  const [activeTab, setActiveTab] = useUrlParam("tab", TABS, "overview"); // in the URL so Back and links keep the tab (UX-7d)
  const [noteContent, setNoteContent] = useState("");
  const [isVisibleToParent, setIsVisibleToParent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [filterParentVisible, setFilterParentVisible] = useState<"all" | "parent" | "private">("all");
  const [activityFilter, setActivityFilter] = useState<"all" | "sessions" | "homework" | "attendance">("all");
  const [showTraitForm, setShowTraitForm] = useState(false);
  const [traitType, setTraitType] = useState<"STRENGTH" | "WEAKNESS">("STRENGTH");
  const [traitDescription, setTraitDescription] = useState("");
  const [traitCourseId, setTraitCourseId] = useState("");

  const handleAddTrait = async () => {
    if (!traitDescription.trim()) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const response = await fetch(`/api/v1/student-traits`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, type: traitType, description: traitDescription, courseId: traitCourseId || null }),
      });
      if (response.ok) {
        setTraitDescription("");
        setTraitCourseId("");
        setShowTraitForm(false);
        router.refresh();
      } else {
        setFormError("Couldn't save the observation. Try again.");
      }
    } catch {
      setFormError("Couldn't save the observation. Check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddNote = async () => {
    if (!noteContent.trim()) return;
    setIsSubmitting(true);
    setFormError(null);
    try {
      const response = await fetch(`/api/v1/tutor-notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: student.id, content: noteContent, visibility: isVisibleToParent ? "EXTERNAL" : "INTERNAL" }),
      });
      if (response.ok) {
        setNoteContent("");
        setIsVisibleToParent(false);
        router.refresh();
      } else {
        setFormError("Couldn't add the note. Try again.");
      }
    } catch {
      setFormError("Couldn't add the note. Check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredNotes = notes.filter((note) =>
    filterParentVisible === "all" ? true : (note.visibility === "EXTERNAL") === (filterParentVisible === "parent"),
  );
  const strengths = traits.filter((t) => t.type === "STRENGTH");
  const weaknesses = traits.filter((t) => t.type !== "STRENGTH");

  return (
    <div className="flex flex-col gap-5">
      <div className="relative -mx-1 overflow-x-auto px-1 pb-1" tabIndex={0} role="region" aria-label="Scrollable content">
        <Segmented label="Sections" value={activeTab} onChange={setActiveTab} options={TABS.map((t) => ({ value: t, label: TAB_LABEL[t] }))} />
      </div>

      <FormMessage>{formError}</FormMessage>

      {activeTab === "overview" && (
        <div className="flex flex-col gap-6">
          <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
            {[
              ["Sessions", String(stats.totalSessions)],
              ["Attendance", `${stats.attendanceRate.toFixed(0)}%`],
              ["Average progress", `${stats.avgProgress.toFixed(0)}%`],
              ["Homework to do", String(stats.pendingHomework)],
              ["Homework graded", String(stats.completedHomework)],
            ].map(([l, v]) => (
              <div key={l} className="flex flex-col-reverse gap-1 rounded-card border border-line bg-white px-4 py-3.5 dark:border-gray-700 dark:bg-gray-800">
                <dt className="text-xs text-ink-2 dark:text-gray-300">{l}</dt>
                <dd className="text-[26px] font-semibold leading-tight text-ink dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>

          <section aria-labelledby="levels-title" className="flex flex-col gap-3">
            <SectionTitle
              action={
                <Link href={`/dashboard/tutor/students/${student.id}/assessment`} className="text-[13px] font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                  Assessment detail
                </Link>
              }
            >
              <span id="levels-title">Subject levels</span>
            </SectionTitle>
            {levels.length === 0 ? (
              <Empty>Not placed in a subject yet. Place them from the tuition assessment.</Empty>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {levels.map((l) => (
                  <li key={l.subject} className="flex flex-col gap-3 rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] text-ink-2 dark:text-gray-300">{l.subject}</p>
                        <p className="text-[26px] font-semibold leading-tight text-ink dark:text-white">
                          Level {l.level}
                          {l.levelYear && <span className="ml-2 text-[13px] font-normal text-ink-2 dark:text-gray-300">{l.levelYear}</span>}
                        </p>
                      </div>
                      {l.ready ? <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${GOOD}`}>Ready to promote</span> : l.status !== "ACTIVE" && <StatusChip status={l.status} />}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <LevelProgress done={l.done} total={l.total} label={`${l.subject} level ${l.level}`} color="#0E7C86" />
                      <p className="flex justify-between text-xs text-ink-2 dark:text-gray-300">
                        <span>
                          {l.done} of {l.total} lessons
                        </span>
                        <LevelGapBar gap={l.gap} />
                      </p>
                    </div>
                    {l.ready && (
                      <Link href={`/dashboard/tutor/students/${student.id}/promote`} className="text-[13px] font-semibold text-[var(--role-ink,#0E6E78)] underline underline-offset-4 dark:text-blue-300">
                        Review promotion
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {academicProfile && (
            <section aria-labelledby="academic-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="academic-title">Academic profile</span>
              </SectionTitle>
              <Card>
                <dl className="grid grid-cols-2 gap-4 md:grid-cols-6">
                  {[
                    ["Reading age", academicProfile.readingAge],
                    ["Numeracy age", academicProfile.numeracyAge],
                    ["Spelling age", academicProfile.spellingAge],
                    ["Comprehension", academicProfile.comprehensionIndex],
                    ["Writing", academicProfile.writingProficiency],
                  ].map(([l, v]) => (
                    <div key={l as string}>
                      <dt className="text-xs text-ink-2 dark:text-gray-300">{l}</dt>
                      <dd className="text-lg font-semibold text-ink dark:text-white">{v ?? "—"}</dd>
                    </div>
                  ))}
                  <div>
                    <dt className="text-xs text-ink-2 dark:text-gray-300">Updated</dt>
                    <dd className="text-lg font-semibold text-ink dark:text-white">{formatDate(academicProfile.updatedAt)}</dd>
                  </div>
                </dl>
              </Card>
            </section>
          )}

          <section aria-labelledby="courses-title" className="flex flex-col gap-3">
            <SectionTitle>
              <span id="courses-title">Courses</span>
            </SectionTitle>
            {enrollments.length === 0 ? (
              <Empty>Not enrolled in a course.</Empty>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {enrollments.slice(0, 6).map((e) => (
                  <li key={e.id} className="rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
                    <p className="font-medium text-ink dark:text-white">{e.course.title}</p>
                    <p className="text-xs text-ink-2 dark:text-gray-300">Tutor: {e.course.teacher.name}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-subtle dark:bg-gray-700" aria-hidden="true">
                        <span className="block h-full rounded-full bg-role-tutor" style={{ width: `${e.progress}%` }} />
                      </span>
                      <span className="font-mono text-xs text-ink dark:text-gray-100">{e.progress.toFixed(0)}%</span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {activeTab === "plan" && (
        <section aria-labelledby="plan-title" className="flex flex-col gap-3">
          <SectionTitle>
            <span id="plan-title">Session plans</span>
          </SectionTitle>
          {plans.length === 0 ? (
            <Empty>No session plans yet. Plans built in the session planner show here.</Empty>
          ) : (
            <ol className="flex flex-col gap-3">
              {plans.map((p) => (
                <li key={p.id} className="rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
                  <p className="font-medium text-ink dark:text-white">{p.session.title}</p>
                  <p className="text-xs text-ink-2 dark:text-gray-300">
                    {formatDateTime(p.session.startTime)} · {p.session.tutor.name}
                  </p>
                  <ul className="mt-3 flex flex-col divide-y divide-line-soft dark:divide-gray-700">
                    {p.planItems.map((it) => {
                      const Icon = PLAN_ICON[it.kind] ?? ClipboardList;
                      return (
                        <li key={it.id} className="flex items-center gap-3 py-2 text-[13px]">
                          <Icon className="h-4 w-4 shrink-0 text-ink-2 dark:text-gray-300" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate text-ink dark:text-gray-100">{it.title}</span>
                          <span className="hidden text-xs text-ink-2 sm:inline dark:text-gray-300">
                            {PLAN_KIND[it.kind] ?? words(it.kind)} · {it.plannedMinutes} min
                          </span>
                          <StatusChip status={it.status} />
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ol>
          )}
        </section>
      )}

      {activeTab === "notes" && (
        <section aria-labelledby="notes-title" className="flex flex-col gap-4">
          <SectionTitle>
            <span id="notes-title">Notes</span>
          </SectionTitle>
          <Card className="flex flex-col gap-3">
            <label htmlFor="note-content" className={labelClass}>
              Add a note
            </label>
            <textarea
              id="note-content"
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              rows={3}
              className={inputClass}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex min-h-11 items-center gap-2 text-sm text-ink-2 dark:text-gray-300">
                <input type="checkbox" checked={isVisibleToParent} onChange={(e) => setIsVisibleToParent(e.target.checked)} className="h-[18px] w-[18px]" />
                Visible to parent
              </label>
              <button type="button" onClick={handleAddNote} disabled={isSubmitting || !noteContent.trim()} className={primaryButton}>
                {isSubmitting ? "Adding…" : "Add Note"}
              </button>
            </div>
          </Card>

          <Segmented
            label="Show notes"
            size="sm"
            value={filterParentVisible}
            onChange={setFilterParentVisible}
            options={[
              { value: "all", label: "All notes" },
              { value: "parent", label: "Parent visible" },
              { value: "private", label: "Private" },
            ]}
          />

          {filteredNotes.length === 0 ? (
            <Empty>No notes yet.</Empty>
          ) : (
            <ol className="relative flex flex-col gap-4 border-l-2 border-line-soft pl-5 dark:border-gray-700">
              {filteredNotes.map((note) => (
                <NoteItem key={note.id} note={note} viewer={viewer} when={formatDateTime(note.createdAt)} />
              ))}
            </ol>
          )}
        </section>
      )}

      {activeTab === "awards" && (
        <div className="flex flex-col gap-6">
          <section aria-labelledby="stars-title" className="flex flex-col gap-3">
            <SectionTitle>
              <span id="stars-title">Tutor stars ({stars.total})</span>
            </SectionTitle>
            {stars.recent.length === 0 ? (
              <Empty>No stars yet. Use Give a star to recognise effort or a good strategy.</Empty>
            ) : (
              <ol className="flex flex-col gap-2">
                {stars.recent.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 rounded-card border border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
                    <Star className="mt-0.5 h-4 w-4 shrink-0 text-owl" aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink dark:text-white">{s.label}</p>
                      {s.note && <p className="text-sm text-ink-2 dark:text-gray-300">{s.note}</p>}
                    </div>
                    <p className="whitespace-nowrap text-xs text-ink-2 dark:text-gray-300">
                      {s.tutorName} · {formatDate(s.createdAt)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {gamificationProfile && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatTile label="Mastery points" value={new Intl.NumberFormat("en-AU").format(masteryPoints(gamificationProfile))} />
              <StatTile label="Badges" value={gamificationProfile.badges.length} />
              <StatTile label="Achievements" value={gamificationProfile.achievements.length} />
            </div>
          )}

          {gamificationProfile && gamificationProfile.badges.length > 0 && (
            <section aria-labelledby="badges-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="badges-title">Badges</span>
              </SectionTitle>
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-6">
                {gamificationProfile.badges.map((badge) => (
                  <li key={badge.id} className="flex flex-col items-center gap-1 rounded-card border border-line bg-white px-3 py-4 text-center dark:border-gray-700 dark:bg-gray-800">
                    <Award className="h-6 w-6 text-owl" aria-hidden="true" />
                    <span className="text-sm font-medium text-ink dark:text-white">{badge.name}</span>
                    <span className="text-xs text-ink-2 dark:text-gray-300">{formatDate(badge.earnedAt)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {gamificationProfile && gamificationProfile.achievements.length > 0 && (
            <section aria-labelledby="achievements-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="achievements-title">Achievements</span>
              </SectionTitle>
              <ul className="flex flex-col gap-2">
                {gamificationProfile.achievements.map((a) => (
                  <li key={a.id} className="rounded-card border border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
                    <p className="text-sm font-medium text-ink dark:text-white">{a.title}</p>
                    {a.description && <p className="text-sm text-ink-2 dark:text-gray-300">{a.description}</p>}
                    <p className="text-xs text-ink-2 dark:text-gray-300">
                      {words(a.category)} · {formatDate(a.earnedAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="redemptions-title" className="flex flex-col gap-3">
            <SectionTitle>
              <span id="redemptions-title">Award redemptions</span>
            </SectionTitle>
            {awards.length === 0 ? (
              <Empty>No award redemptions yet.</Empty>
            ) : (
              <DataTable caption="Award redemptions">
                <thead>
                  <tr>
                    {["Date", "Award", "Type", "Points", "Status", "Fulfilled"].map((h) => (
                      <th key={h} scope="col" className={TH}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {awards.map((award) => (
                    <tr key={award.id}>
                      <td className={`${TD} whitespace-nowrap`}>{formatDate(award.redeemedAt)}</td>
                      <td className={TD}>{award.award.name}</td>
                      <td className={TD}>{words(award.award.awardType)}</td>
                      <td className={`${TD} font-mono`}>{award.xpSpent}</td>
                      <td className={TD}><StatusChip status={award.status} /></td>
                      <td className={`${TD} whitespace-nowrap`}>{formatDate(award.fulfilledAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </section>
        </div>
      )}

      {activeTab === "assessments" && (
        <section aria-labelledby="assessments-title" className="flex flex-col gap-3">
          <SectionTitle>
            <span id="assessments-title">Assessment history</span>
          </SectionTitle>
          {assessments.length === 0 ? (
            <Empty>No assessments recorded.</Empty>
          ) : (
            <DataTable caption="Assessment history" minWidth={760}>
              <thead>
                <tr>
                  {["Date", "Course", "Grade level", "Reading age", "Numeracy age", "Spelling age", "Notes"].map((h) => (
                    <th key={h} scope="col" className={TH}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {assessments.map((a) => (
                  <tr key={a.id}>
                    <td className={`${TD} whitespace-nowrap`}>{formatDate(a.lastAssessedAt)}</td>
                    <td className={TD}>{a.course.title}</td>
                    <td className={TD}>Grade {a.assessedGradeLevel}</td>
                    <td className={TD}>{a.readingAge ?? "—"}</td>
                    <td className={TD}>{a.numeracyAge ?? "—"}</td>
                    <td className={TD}>{a.spellingAge ?? "—"}</td>
                    <td className={`${TD} text-ink-2 dark:text-gray-300`}>{a.notes ? a.notes.slice(0, 50) + (a.notes.length > 50 ? "…" : "") : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          )}
        </section>
      )}

      {activeTab === "goals" && (
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { title: "Active goals", list: goals.filter((g) => !g.isAchieved), achieved: false },
            { title: "Achieved goals", list: goals.filter((g) => g.isAchieved), achieved: true },
          ].map((group) => (
            <section key={group.title} className="flex flex-col gap-3" aria-label={group.title}>
              <SectionTitle>{group.title}</SectionTitle>
              {group.list.length === 0 ? (
                <Empty>{group.achieved ? "None achieved yet." : "No active goals."}</Empty>
              ) : (
                <ul className="flex flex-col gap-2">
                  {group.list.map((goal) => (
                    <li key={goal.id} className="flex items-start gap-3 rounded-card border border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-ink dark:text-white">{goal.goalText}</p>
                        <p className="text-xs text-ink-2 dark:text-gray-300">
                          {[goal.category, group.achieved ? (goal.achievedAt && `achieved ${formatDate(goal.achievedAt)}`) : goal.targetDate && `target ${formatDate(goal.targetDate)}`]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      </div>
                      <StatusChip status={group.achieved ? "ACHIEVED" : "ACTIVE"} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {activeTab === "strengths" && (
        <div className="flex flex-col gap-5">
          <SectionTitle
            action={
              <button type="button" aria-label={showTraitForm ? "Cancel adding observation" : "Add new observation"} onClick={() => setShowTraitForm(!showTraitForm)} className={secondaryButton}>
                {showTraitForm ? "Cancel" : "Add Observation"}
              </button>
            }
          >
            Strengths and areas to work on
          </SectionTitle>

          {showTraitForm && (
            <Card className="flex flex-col gap-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="trait-type" className={labelClass}>Observation type</label>
                  <select id="trait-type" value={traitType} onChange={(e) => setTraitType(e.target.value as "STRENGTH" | "WEAKNESS")} className={`${inputClass} mt-1`}>
                    <option value="STRENGTH">Strength</option>
                    <option value="WEAKNESS">Area to work on</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="trait-course" className={labelClass}>Subject (optional)</label>
                  <select id="trait-course" value={traitCourseId} onChange={(e) => setTraitCourseId(e.target.value)} className={`${inputClass} mt-1`}>
                    <option value="">General or several subjects</option>
                    {enrollments.map((e) => (
                      <option key={e.courseId} value={e.courseId}>{e.course.title}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="trait-description" className={labelClass}>Description</label>
                <textarea
                  id="trait-description"
                  value={traitDescription}
                  onChange={(e) => setTraitDescription(e.target.value)}
                  placeholder="For example: confident with equivalent fractions; word problems still need a diagram first."
                  rows={3}
                  className={`${inputClass} mt-1`}
                />
              </div>
              <div className="flex justify-end">
                <button type="button" aria-label="Save observation" onClick={handleAddTrait} disabled={isSubmitting || !traitDescription.trim()} className={primaryButton}>
                  {isSubmitting ? "Saving…" : "Save Observation"}
                </button>
              </div>
            </Card>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {[
              { title: "Strengths", list: strengths, tone: "border-l-need-ok", none: "No strengths recorded yet." },
              { title: "Areas to work on", list: weaknesses, tone: "border-l-[#C0601A]", none: "No areas recorded yet." },
            ].map((col) => (
              <section key={col.title} aria-label={col.title} className="flex flex-col gap-3">
                <h3 className="text-sm font-semibold text-ink dark:text-white">{col.title}</h3>
                {col.list.length === 0 ? (
                  <Empty>{col.none}</Empty>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {col.list.map((t) => (
                      <li key={t.id} className={`rounded-card border border-l-4 border-line bg-white px-4 py-3 dark:border-gray-700 dark:bg-gray-800 ${col.tone}`}>
                        <p className="flex justify-between gap-2 text-xs text-ink-2 dark:text-gray-300">
                          <span className="font-semibold uppercase tracking-[0.04em]">{t.course?.title ?? "General"}</span>
                          <span>{formatDate(t.createdAt)}</span>
                        </p>
                        <p className="mt-1 text-sm text-ink dark:text-gray-100">{t.description}</p>
                        <p className="mt-1 text-xs text-ink-2 dark:text-gray-300">Noted by {t.identifier.name}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>
        </div>
      )}

      {activeTab === "activity" && (
        <div className="flex flex-col gap-5">
          <Segmented
            label="Show activity"
            size="sm"
            value={activityFilter}
            onChange={setActivityFilter}
            options={[
              { value: "all", label: "All activity" },
              { value: "sessions", label: "Sessions" },
              { value: "homework", label: "Homework" },
              { value: "attendance", label: "Attendance" },
            ]}
          />

          {(activityFilter === "all" || activityFilter === "sessions") && (
            <section aria-labelledby="sessions-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="sessions-title">Sessions</span>
              </SectionTitle>
              {sessions.length === 0 ? (
                <Empty>No sessions yet.</Empty>
              ) : (
                <DataTable caption="Sessions" minWidth={720}>
                  <thead>
                    <tr>
                      {["When", "Session", "Course", "Tutor", "Mode", "Status"].map((h) => (
                        <th key={h} scope="col" className={TH}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.slice(0, 15).map((e) => (
                      <tr key={e.id}>
                        <td className={`${TD} whitespace-nowrap`}>{formatDateTime(e.session.startTime)}</td>
                        <td className={TD}>{e.session.title}</td>
                        <td className={TD}>{e.course?.title ?? "—"}</td>
                        <td className={TD}>{e.session.tutor.name}</td>
                        <td className={TD}>{words(e.session.sessionMode)}</td>
                        <td className={TD}><StatusChip status={e.session.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </section>
          )}

          {(activityFilter === "all" || activityFilter === "homework") && (
            <section aria-labelledby="homework-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="homework-title">Homework</span>
              </SectionTitle>
              {homeworkAssignments.length === 0 ? (
                <Empty>No homework yet.</Empty>
              ) : (
                <DataTable caption="Homework" minWidth={720}>
                  <thead>
                    <tr>
                      {["Title", "Course", "Due", "Status", "Score", "Set by"].map((h) => (
                        <th key={h} scope="col" className={TH}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {homeworkAssignments.slice(0, 20).map((hw) => (
                      <tr key={hw.id}>
                        <td className={TD}>{hw.exercise.title}</td>
                        <td className={TD}>{hw.course?.title ?? "Tutoring"}</td>
                        <td className={`${TD} whitespace-nowrap`}>{formatDate(hw.dueDate)}</td>
                        <td className={TD}><StatusChip status={hw.status} /></td>
                        <td className={`${TD} font-mono`}>{hw.totalScore !== null && hw.totalMaxScore ? `${hw.totalScore}/${hw.totalMaxScore}` : "—"}</td>
                        <td className={TD}>{hw.assignedBy.name}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </section>
          )}

          {(activityFilter === "all" || activityFilter === "attendance") && (
            <section aria-labelledby="attendance-title" className="flex flex-col gap-3">
              <SectionTitle>
                <span id="attendance-title">Attendance</span>
              </SectionTitle>
              {attendance.length === 0 ? (
                <Empty>No attendance recorded.</Empty>
              ) : (
                <DataTable caption="Attendance" minWidth={640}>
                  <thead>
                    <tr>
                      {["Date", "Session", "Status", "Marked by", "Notes"].map((h) => (
                        <th key={h} scope="col" className={TH}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {attendance.slice(0, 20).map((r) => (
                      <tr key={r.id}>
                        <td className={`${TD} whitespace-nowrap`}>{formatDate(r.session.startTime)}</td>
                        <td className={TD}>{r.session.title}</td>
                        <td className={TD}><StatusChip status={r.status} /></td>
                        <td className={TD}>{r.markedBy?.name ?? "—"}</td>
                        <td className={`${TD} text-ink-2 dark:text-gray-300`}>{r.notes || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </DataTable>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/** One note on the timeline, with Edit (its author) and Delete (its author or a centre leader). */
function NoteItem({ note, viewer, when }: { note: TutorNote; viewer: { id: string; role: Role }; when: string }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.content);
  const [shared, setShared] = useState(note.visibility === "EXTERNAL");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const external = note.visibility === "EXTERNAL";
  const edited = new Date(note.updatedAt).getTime() - new Date(note.createdAt).getTime() > 1000;

  async function send(method: "PATCH" | "DELETE") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/tutor-notes/${note.id}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: method === "PATCH" ? JSON.stringify({ content: text, visibility: shared ? "EXTERNAL" : "INTERNAL" }) : undefined,
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? (method === "PATCH" ? "Couldn't save the note. Try again." : "Couldn't delete the note. Try again."));
        return;
      }
      setEditing(false);
      router.refresh();
    } catch {
      setError("Couldn't reach the server. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="relative">
      <span className={`absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-white dark:border-gray-900 ${external ? "bg-need-ok" : "bg-mute"}`} aria-hidden="true" />
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2 dark:text-gray-300">
        <time dateTime={new Date(note.createdAt).toISOString()}>{when}</time>
        <span>· {note.tutor.name}</span>
        {edited && <span>· edited</span>}
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${external ? GOOD : NEUTRAL}`}>
          {external ? <Eye className="h-3 w-3" aria-hidden="true" /> : <EyeOff className="h-3 w-3" aria-hidden="true" />}
          {external ? "Visible to parent" : "Private"}
        </span>
      </p>
      {editing ? (
        <div className="mt-2 flex flex-col gap-2">
          <label htmlFor={`note-edit-${note.id}`} className={labelClass}>Edit note</label>
          <textarea id={`note-edit-${note.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={3} className={inputClass} />
          {external && <p className="text-xs text-ink-2 dark:text-gray-300">The parent sees the new text. Session reports already sent keep their own copy.</p>}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm text-ink-2 dark:text-gray-300">
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} className="h-[18px] w-[18px]" />
              Visible to parent
            </label>
            <button type="button" onClick={() => send("PATCH")} disabled={busy || !text.trim()} className={primaryButton}>
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => { setEditing(false); setText(note.content); setShared(external); setError(null); }} disabled={busy} className={secondaryButton}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p className="mt-1 whitespace-pre-wrap text-sm text-ink dark:text-gray-100">{note.content}</p>
      )}
      {!editing && (canEditNote(viewer, note) || canDeleteNote(viewer, note)) && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {canEditNote(viewer, note) && (
            <button type="button" onClick={() => setEditing(true)} disabled={busy} className={secondaryButton}>
              Edit
            </button>
          )}
          {canDeleteNote(viewer, note) && (
            <ConfirmButton
              question={external ? "Delete this note? The parent will no longer see it. This can't be undone." : "Delete this note? This can't be undone."}
              confirmLabel="Yes, delete"
              onConfirm={() => send("DELETE")}
              disabled={busy}
              className={secondaryButton}
            >
              Delete
            </ConfirmButton>
          )}
        </div>
      )}
      <FormMessage className="mt-1">{error}</FormMessage>
    </li>
  );
}
