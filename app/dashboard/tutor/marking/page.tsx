// @featuretrace:list-toolkit — Marking queue: student search across every section, true totals, oldest-first lists capped at 50 (UX-7d).
// Layer: frontend
// Data flow: ?q= → markingWhere-style student filters → counts + oldest 50 per section
// Related: lib/list-params.ts, components/list/ListToolbar.tsx
import type { Prisma } from "@prisma/client";
import { auth } from "@/lib/auth";
import { escapeLike, parseListParams, type ListSpec, type SearchParams } from "@/lib/list-params";
import ListToolbar from "@/components/list/ListToolbar";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import LessonMarkingQueue from "./LessonMarkingQueue";
import { StatTile } from "@/components/ui/Card";
import PaperMarkForm from "@/components/tutoring/PaperMarkForm";
import type { AttemptWork } from "@/components/exercises/AttemptReview";
import { reviewAnswers } from "@/lib/exercises";

/** learningObjectives is JSON: [{objective}] or [string]. */
function lessonObjectives(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((o) => (typeof o === "string" ? o : typeof o === "object" && o && "objective" in o ? String((o as { objective: unknown }).objective) : ""))
    .filter(Boolean);
}

const BASE = "/dashboard/tutor/marking";
const CAP = 50; // a work queue: oldest first; the totals say how much more is waiting
const SPEC: ListSpec<"oldest", never> = { sorts: ["oldest"], defaultSort: "oldest", defaultDir: "asc", filters: {} };

function Capped({ shown, total }: { shown: number; total: number }) {
  return shown < total ? (
    <p className="mb-3 text-sm text-gray-700 dark:text-gray-300">Showing the oldest {shown} of {total}. Mark these first, or search for a student.</p>
  ) : null;
}

export default async function TutorMarkingPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const session = await auth();

  if (!session) {
    redirect("/login");
  }

  const { user } = session;

  if (user.role !== "TEACHER") {
    redirect("/dashboard");
  }
  // A teacher without a centre has nothing to mark; fail closed rather than drop the centre filter.
  const centreId = user.centerId;
  if (!centreId) {
    redirect("/dashboard");
  }

  const { q } = parseListParams(await searchParams, SPEC);
  const named = q ? { name: { contains: escapeLike(q), mode: "insensitive" as const } } : undefined;

  const attentionWhere: Prisma.EnrollmentWhereInput = {
    course: { teacherId: user.id },
    progress: { lt: 50, gt: 0 }, // started, but under half way
    ...(named && { user: named }),
  };
  const notStartedWhere: Prisma.EnrollmentWhereInput = { course: { teacherId: user.id }, progress: 0, ...(named && { user: named }) };
  const lessonsWhere: Prisma.AgeLessonCompletionWhereInput = {
    status: "SUBMITTED",
    placement: { placedById: user.id, centreId },
    ...(named && { student: named }),
  };
  const paperWhere: Prisma.PaperWorkWhereInput = {
    centreId, markedAt: null, enrollment: { session: { tutorId: user.id } }, ...(named && { student: named }),
  };
  // Homework this tutor set (most has no course), or set on a course they teach.
  const homeworkWhere: Prisma.HomeworkAssignmentWhereInput = {
    centreId,
    status: "SUBMITTED",
    OR: [{ assignedById: user.id }, { course: { teacherId: user.id } }],
    ...(named && { student: named }),
  };
  const [attentionTotal, notStartedTotal, lessonsTotal, paperTotal, homeworkTotal] = await Promise.all([
    prisma.enrollment.count({ where: attentionWhere }),
    prisma.enrollment.count({ where: notStartedWhere }),
    prisma.ageLessonCompletion.count({ where: lessonsWhere }),
    prisma.paperWork.count({ where: paperWhere }),
    prisma.homeworkAssignment.count({ where: homeworkWhere }),
  ]);

  // Fetch students with low progress that need attention
  const enrollmentsNeedingReview = await prisma.enrollment.findMany({
    where: attentionWhere,
    take: CAP,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      course: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: {
      progress: "asc", // Lowest progress first
    },
  });

  // Fetch students who haven't started
  const notStarted = await prisma.enrollment.findMany({
    where: notStartedWhere,
    take: CAP,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      course: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: {
      enrolledAt: "desc", // Most recently enrolled first
    },
  });

  // Fetch submitted assessment lesson completions from this teacher's placements
  const submittedLessonsRaw = await prisma.ageLessonCompletion.findMany({
    where: lessonsWhere,
    include: {
      student: { select: { id: true, name: true, email: true } },
      lesson: {
        select: {
          id: true,
          lessonNumber: true,
          title: true,
          subject: true,
          difficultyScore: true,
          estimatedMinutes: true,
          description: true,
          learningObjectives: true,
        },
      },
      placement: {
        select: {
          id: true,
          subject: true,
          currentAge: { select: { displayLabel: true, australianYear: true } },
        },
      },
    },
    orderBy: { completedAt: "asc" }, // oldest submissions first
    take: CAP,
  });

  // What each student actually did on the submitted lessons: their latest answers to the lesson's exercises.
  const lessonAttempts = submittedLessonsRaw.length
    ? await prisma.exerciseAttempt.findMany({
        where: {
          studentId: { in: [...new Set(submittedLessonsRaw.map((c) => c.studentId))] },
          status: { not: "IN_PROGRESS" },
          exercise: { ageLessonId: { in: [...new Set(submittedLessonsRaw.map((c) => c.lessonId))] } },
        },
        select: {
          id: true,
          studentId: true,
          exerciseId: true,
          score: true,
          maxScore: true,
          submittedAt: true,
          answers: true,
          exercise: { select: { title: true, ageLessonId: true, exerciseType: true, questions: true, expectedAnswers: true } },
        },
        orderBy: { submittedAt: "desc" },
      })
    : [];

  // Serialize dates to strings for client component compatibility
  const submittedLessons = submittedLessonsRaw.map((item) => {
    const seen = new Set<string>();
    const work: AttemptWork[] = lessonAttempts
      .filter((a) => a.studentId === item.studentId && a.exercise.ageLessonId === item.lessonId)
      .filter((a) => !seen.has(a.exerciseId) && seen.add(a.exerciseId)) // latest attempt per exercise
      .map((a) => ({
        id: a.id,
        exerciseTitle: a.exercise.title,
        score: a.score,
        maxScore: a.maxScore,
        submittedAt: a.submittedAt?.toISOString() ?? null,
        review: reviewAnswers(a.exercise, a.answers),
      }));
    return {
      ...item,
      lesson: { ...item.lesson, objectives: lessonObjectives(item.lesson.learningObjectives) },
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      work,
    };
  });

  // Paper work photographed in this tutor's sessions, not yet marked (TC-8).
  const paperToMark = await prisma.paperWork.findMany({
    where: paperWhere,
    select: {
      id: true,
      mimeType: true,
      createdAt: true,
      score: true,
      maxScore: true,
      feedback: true,
      student: { select: { name: true } },
      planItem: { select: { title: true } },
    },
    orderBy: { createdAt: "asc" },
    take: CAP,
  });

  // Homework submitted but not yet graded.
  const homeworkToGrade = await prisma.homeworkAssignment.findMany({
    where: homeworkWhere,
    take: CAP,
    include: {
      student: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      course: {
        select: {
          id: true,
          title: true,
        },
      },
      exercise: {
        select: {
          id: true,
          title: true,
        },
      },
    },
    orderBy: {
      submittedAt: "asc", // Oldest submissions first
    },
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col">

      <main className="container mx-auto px-4 py-8 flex-1">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">Marking Queue</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Review student progress and grade pending submissions
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6 mb-8">
          <StatTile href="#lessons" icon="📚" value={lessonsTotal} label="Lessons to Mark" valueClassName="text-indigo-700 dark:text-indigo-300" />
          <StatTile href="#homework" icon="📝" value={homeworkTotal} label="Homework to Grade" valueClassName="text-orange-700 dark:text-orange-300" />
          <StatTile href="#attention" icon="⚠️" value={attentionTotal} label="Need Attention" valueClassName="text-yellow-700 dark:text-yellow-300" />
          <StatTile href={notStartedTotal ? "#not-started" : undefined} icon="🚫" value={notStartedTotal} label="Not Started" valueClassName="text-red-700 dark:text-red-300" />
        </div>

        <div className="mb-8">
          <ListToolbar
            id="marking"
            label="Marking queue"
            searchLabel="Search student"
            stateKey=""
            clearHref={BASE}
            filtered={q !== ""}
            total={lessonsTotal + paperTotal + homeworkTotal}
            noun={["item to mark", "items to mark"]}
          />
        </div>

        {/* Assessment Lessons — rendered above homework (highest priority) */}
        <div id="lessons" className="scroll-mt-24">
          <Capped shown={submittedLessons.length} total={lessonsTotal} />
          <LessonMarkingQueue submittedLessons={submittedLessons} />
        </div>

        <section aria-labelledby="paper-title" className="mb-8 rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
          <h2 id="paper-title" className="mb-4 text-2xl font-bold text-gray-900 dark:text-white">Paper work to mark ({paperTotal})</h2>
          <Capped shown={paperToMark.length} total={paperTotal} />
          {paperToMark.length === 0 ? (
            <p className="text-gray-600 dark:text-gray-300">No paper work waiting. Photos taken in your sessions appear here.</p>
          ) : (
            <div className="space-y-3">
              {paperToMark.map((p) => (
                <PaperMarkForm
                  key={p.id}
                  paper={{
                    id: p.id,
                    mimeType: p.mimeType,
                    createdAt: p.createdAt.toISOString(),
                    studentName: p.student.name ?? "Student",
                    itemTitle: p.planItem?.title ?? null,
                    score: p.score,
                    maxScore: p.maxScore,
                    feedback: p.feedback,
                  }}
                />
              ))}
            </div>
          )}
        </section>

        {/* Homework to Grade */}
        <div id="homework" className="scroll-mt-24 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
            Homework to Grade ({homeworkTotal})
          </h2>
          <Capped shown={homeworkToGrade.length} total={homeworkTotal} />

          {homeworkToGrade.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">✅</div>
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                All homework has been graded!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {homeworkToGrade.map((hw) => (
                <div
                  key={hw.id}
                  className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
                        {hw.student.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                        {hw.course?.title ?? "Tutoring"} - {hw.exercise?.title || "Assignment"}
                      </p>
                      <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>
                          📅 Submitted:{" "}
                          {hw.submittedAt
                            ? new Date(hw.submittedAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })
                            : "Not submitted"}
                        </span>
                        {hw.dueDate && (
                          <span
                            className={
                              new Date(hw.dueDate) < new Date() && hw.status !== "GRADED"
                                ? "text-red-600 dark:text-red-400 font-semibold"
                                : ""
                            }
                          >
                            ⏰ Due: {new Date(hw.dueDate).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric'
                            })}
                          </span>
                        )}
                      </div>
                    </div>
                    <Link
                      href={`/dashboard/tutor/homework/${hw.id}`}
                      className="inline-flex min-h-11 items-center justify-center px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors whitespace-nowrap"
                    >
                      Grade Assignment
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Students Needing Attention */}
        <div id="attention" className="scroll-mt-24 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            Students Needing Attention ({attentionTotal})
          </h2>
          <Capped shown={enrollmentsNeedingReview.length} total={attentionTotal} />
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
            Students with less than 50% progress who need support
          </p>

          {enrollmentsNeedingReview.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🎉</div>
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                All students are on track!
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Student
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Course
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Progress
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Enrolled
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 dark:text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {enrollmentsNeedingReview.map((enrollment) => (
                    <tr key={enrollment.id}>
                      <td className="px-4 py-3">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {enrollment.user.name}
                        </div>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          {enrollment.user.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {enrollment.course.title}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2 max-w-[100px]">
                            <div
                              className="bg-orange-500 h-2 rounded-full transition-all"
                              style={{ width: `${enrollment.progress}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-700 dark:text-gray-300 min-w-[40px]">
                            {enrollment.progress.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                        {new Date(enrollment.enrolledAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/tutor/students/${enrollment.userId}`}
                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm transition-colors"
                        >
                          View Student
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Students Not Started */}
        {notStarted.length > 0 && (
          <div id="not-started" className="scroll-mt-24 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6">
            <h3 className="text-xl font-bold text-yellow-900 dark:text-yellow-100 mb-4">
              Students Who Haven&apos;t Started ({notStartedTotal})
            </h3>
            <Capped shown={notStarted.length} total={notStartedTotal} />
            <div className="space-y-2">
              {notStarted.map((enrollment) => (
                <div
                  key={enrollment.id}
                  className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg"
                >
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {enrollment.user.name}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {enrollment.course.title} - Enrolled{" "}
                      {new Date(enrollment.enrolledAt).toLocaleDateString()}
                    </div>
                  </div>
                  <Link
                    href={`/dashboard/tutor/students/${enrollment.userId}`}
                    className="inline-flex min-h-11 items-center justify-center px-3 py-1 bg-yellow-600 hover:bg-yellow-700 text-white rounded text-sm transition-colors"
                  >
                    Contact Student
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
