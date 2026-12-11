"use client";

import { useState } from "react";
import { formatInZone } from "@/lib/academic/timezone";
import { curriculumGap } from "@/lib/academic/promotion-readiness";
import Link from "next/link";
import { ChevronDown, ChevronUp, X, Plus, Save, Pencil } from "lucide-react";
import { Banner } from "@/components/ui/Banner";
import { LevelTestEditForm, type TestQuestion } from "./LevelTestEditForm";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Lesson = {
  id: string;
  subject: string;
  lessonNumber: number;
  title: string;
  description: string | null;
  difficultyScore: number;
  estimatedMinutes: number | null;
  curriculumCode: string | null;
  strandArea: string | null;
  exerciseIds: string[];
  /** LP-5: the centre's own lesson (a copy or one it wrote) rather than the platform's. */
  centreOwned: boolean;
  isActive: boolean;
  createdAt: string;
};

type PromotionTest = {
  id: string;
  subject: string;
  title: string;
  description: string | null;
  totalMarks: number;
  passingScore: number;
  excellenceScore: number;
  timeLimit: number;
  isAutoGraded: boolean;
  isActive: boolean;
  createdAt: string;
  attemptCount: number;
  /** The centre's own test (a copy or one it wrote) rather than the platform's. */
  centreOwned: boolean;
  questions: TestQuestion[];
};

type Placement = {
  id: string;
  subject: string;
  lessonsCompleted: number;
  /** Lessons the placement's level has for its centre (R2-1). */
  lessonsRequired: number;
  currentLessonNumber: number;
  readyForPromotion: boolean;
  status: string;
  placedAt: string;
  student: {
    id: string;
    name: string;
    email: string;
  };
};

type LevelData = {
  id: string;
  ageYear: number;
  ageMonth: number;
  displayLabel: string;
  australianYear: string | null;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  totalLessons: number;
  totalPromotionTests: number;
  totalPlacements: number;
  lessonsBySubject: Record<string, Lesson[]>;
  promotionTests: PromotionTest[];
  placements: Placement[];
};

type NewPromotionTestForm = {
  title: string;
  subject: string;
  description: string;
  totalMarks: string;
  passingScore: string;
  excellenceScore: string;
  isAutoGraded: boolean;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const SUBJECTS = ["ENGLISH", "MATHEMATICS", "SCIENCE", "STEM", "READING", "WRITING"] as const;
type SubjectKey = (typeof SUBJECTS)[number];

const SUBJECT_SHORT: Record<string, string> = {
  ENGLISH: "EN",
  MATHEMATICS: "MA",
  SCIENCE: "SC",
  STEM: "ST",
  READING: "RE",
  WRITING: "WR",
};

const SUBJECT_COLORS: Record<string, string> = {
  ENGLISH:
    "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800",
  MATHEMATICS:
    "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800",
  SCIENCE:
    "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300 border border-green-200 dark:border-green-800",
  STEM:
    "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800",
  READING:
    "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border border-orange-200 dark:border-orange-800",
  WRITING:
    "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800",
};

const SUBJECT_BUTTON_ACTIVE: Record<string, string> = {
  ENGLISH: "bg-blue-600 text-white",
  MATHEMATICS: "bg-purple-600 text-white",
  SCIENCE: "bg-green-600 text-white",
  STEM: "bg-cyan-600 text-white",
  READING: "bg-orange-500 text-white",
  WRITING: "bg-rose-600 text-white",
};

const DEFAULT_FORM: NewPromotionTestForm = {
  title: "",
  subject: "ENGLISH",
  description: "",
  totalMarks: "100",
  passingScore: "70",
  excellenceScore: "90",
  isAutoGraded: false,
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function difficultyLabel(score: number): { label: string; color: string } {
  if (score <= 20) return { label: "Very Easy", color: "text-green-600 dark:text-green-400" };
  if (score <= 40) return { label: "Easy", color: "text-emerald-600 dark:text-emerald-400" };
  if (score <= 60) return { label: "Medium", color: "text-yellow-600 dark:text-yellow-400" };
  if (score <= 80) return { label: "Hard", color: "text-orange-600 dark:text-orange-400" };
  return { label: "Very Hard", color: "text-red-600 dark:text-red-400" };
}

function statusBadge(status: string): string {
  switch (status) {
    case "ACTIVE":
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
    case "PROMOTION_PENDING":
      return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300";
    case "PROMOTED":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
    case "PAUSED":
      return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300";
    default:
      return "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400";
  }
}

// ---------------------------------------------------------------------------
// ExerciseIdChip — a single removable exercise ID chip
// ---------------------------------------------------------------------------

function ExerciseIdChip({
  id,
  onRemove,
}: {
  id: string;
  onRemove: (id: string) => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-700">
      {id}
      <button
        type="button"
        onClick={() => onRemove(id)}
        className="ml-0.5 hover:text-red-600 dark:hover:text-red-400 focus:outline-none focus:ring-1 focus:ring-red-400 rounded-full transition-colors"
        aria-label={`Remove exercise ID ${id}`}
      >
        <X className="w-3 h-3" />
      </button>
    </span>
  );
}

// ---------------------------------------------------------------------------
// LessonInlineEditPanel — expandable edit panel for a lesson row
// ---------------------------------------------------------------------------

type LessonEditState = {
  description: string;
  curriculumCode: string;
  strandArea: string;
  exerciseIds: string[];
  newExerciseInput: string;
};

function LessonInlineEditPanel({
  lesson,
  onClose,
  onSaved,
}: {
  lesson: Lesson;
  onClose: () => void;
  onSaved: (updated: Lesson) => void;
}) {
  const [form, setForm] = useState<LessonEditState>({
    description: lesson.description ?? "",
    curriculumCode: lesson.curriculumCode ?? "",
    strandArea: lesson.strandArea ?? "",
    exerciseIds: [...(lesson.exerciseIds ?? [])],
    newExerciseInput: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function addExerciseId() {
    const raw = form.newExerciseInput.trim();
    if (!raw) return;
    // support comma-separated input
    const ids = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const deduped = Array.from(new Set([...form.exerciseIds, ...ids]));
    setForm((f) => ({ ...f, exerciseIds: deduped, newExerciseInput: "" }));
  }

  function removeExerciseId(id: string) {
    setForm((f) => ({ ...f, exerciseIds: f.exerciseIds.filter((x) => x !== id) }));
  }

  async function handleSave() {
    setError(null);
    setSuccess(false);
    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        exerciseIds: form.exerciseIds,
        curriculumCode: form.curriculumCode.trim() || null,
        strandArea: form.strandArea.trim() || null,
        description: form.description.trim() || null,
      };

      const res = await fetch(`/api/v1/lessons/${lesson.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Server error: ${res.status}`);
      }

      const { data } = await res.json();
      setSuccess(true);
      onSaved({
        ...lesson,
        description: data.description ?? null,
        curriculumCode: data.curriculumCode ?? null,
        strandArea: data.strandArea ?? null,
        exerciseIds: data.exerciseIds ?? [],
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save lesson.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-indigo-50 dark:bg-indigo-950/30 border-t border-indigo-200 dark:border-indigo-800 px-4 py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">
          Edit Lesson {lesson.lessonNumber}: {lesson.title}
        </h4>
        <button
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
          aria-label="Cancel editing"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {error && <Banner tone="danger">{error}</Banner>}
      {success && <Banner tone="success">Lesson saved.</Banner>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Curriculum Code */}
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            Curriculum Code
          </label>
          <input
            type="text"
            value={form.curriculumCode}
            onChange={(e) => setForm((f) => ({ ...f, curriculumCode: e.target.value }))}
            placeholder="e.g. AC9E6LY01"
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Strand Area */}
        <div>
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            Strand / Area
          </label>
          <input
            type="text"
            value={form.strandArea}
            onChange={(e) => setForm((f) => ({ ...f, strandArea: e.target.value }))}
            placeholder="e.g. Language — Phonics"
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Description */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="Optional lesson description..."
            className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
          />
        </div>

        {/* Exercise IDs */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
            Linked Exercise IDs
            <span className="ml-1 font-normal text-gray-400">(comma-separated to add multiple)</span>
          </label>

          {/* Current chips */}
          {form.exerciseIds.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {form.exerciseIds.map((id) => (
                <ExerciseIdChip key={id} id={id} onRemove={removeExerciseId} />
              ))}
            </div>
          ) : (
            <p className="mb-2 text-xs text-ink-2 dark:text-gray-300">
              No exercise IDs linked yet.
            </p>
          )}

          {/* Input row */}
          <div className="flex gap-2">
            <input
              type="text"
              value={form.newExerciseInput}
              onChange={(e) => setForm((f) => ({ ...f, newExerciseInput: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addExerciseId();
                }
              }}
              placeholder="Enter exercise ID(s) and press Enter or click Add"
              className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={addExerciseId}
              disabled={!form.newExerciseInput.trim()}
              className="inline-flex items-center gap-1 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? "Saving..." : "Save Changes"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// LessonsTab — now with expandable rows and inline exercise linking
// ---------------------------------------------------------------------------

function LessonsTab({
  levelId,
  canWrite,
  lessonsBySubject: initialLessonsBySubject,
  testSubjects,
}: {
  levelId: string;
  /** LP-5b: a centre leader may write a new lesson for their centre. */
  canWrite: boolean;
  lessonsBySubject: Record<string, Lesson[]>;
  /** Subjects with a promotion test at this level (R2-1 curriculum check). */
  testSubjects: string[];
}) {
  const [lessonsBySubject, setLessonsBySubject] = useState<Record<string, Lesson[]>>(
    initialLessonsBySubject
  );
  const availableSubjects = SUBJECTS.filter((s) => (lessonsBySubject[s]?.length ?? 0) > 0);
  const [selectedSubject, setSelectedSubject] = useState<SubjectKey>(
    availableSubjects[0] ?? "ENGLISH"
  );
  const [expandedLessonId, setExpandedLessonId] = useState<string | null>(null);

  const lessons = lessonsBySubject[selectedSubject] ?? [];
  const selectedGap = curriculumGap(lessons.length, testSubjects.includes(selectedSubject));

  function toggleLesson(lessonId: string) {
    setExpandedLessonId((prev) => (prev === lessonId ? null : lessonId));
  }

  function handleLessonSaved(updated: Lesson) {
    setLessonsBySubject((prev) => {
      const subj = updated.subject as SubjectKey;
      const list = prev[subj] ?? [];
      return {
        ...prev,
        [subj]: list.map((l) => (l.id === updated.id ? updated : l)),
      };
    });
  }

  return (
    <div className="space-y-5">
      {/* Subject selector */}
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((subject) => {
          const count = lessonsBySubject[subject]?.length ?? 0;
          const isSelected = subject === selectedSubject;
          return (
            <button
              key={subject}
              onClick={() => {
                setSelectedSubject(subject);
                setExpandedLessonId(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                isSelected
                  ? SUBJECT_BUTTON_ACTIVE[subject]
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <span>{subject.charAt(0) + subject.slice(1).toLowerCase()}</span>
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full ${
                  isSelected
                    ? "bg-white/20 text-white"
                    : "bg-gray-200 dark:bg-gray-600 text-gray-500 dark:text-gray-400"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* R2-1: what a student needs at this level: every lesson, then the promotion test */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
            {SUBJECT_SHORT[selectedSubject] ?? selectedSubject} at this level
          </span>
          <span className="text-sm font-semibold text-gray-900 dark:text-white">
            {lessons.length} lesson{lessons.length !== 1 ? "s" : ""}
          </span>
        </div>
        {canWrite && (
          <Link href={`/admin/assessments/${levelId}/lessons/new?subject=${selectedSubject}`} className="mt-2 inline-block text-sm font-semibold text-indigo-700 underline underline-offset-4 dark:text-indigo-300">
            Write a new lesson
          </Link>
        )}
        <p className={`text-xs mt-1.5 ${selectedGap ? "text-amber-700 dark:text-amber-300" : "text-gray-500 dark:text-gray-400"}`}>
          {selectedGap ??
            `A student who masters all ${lessons.length} lesson${lessons.length !== 1 ? "s" : ""} is ready for the promotion test.`}
        </p>
      </div>

      {/* Lessons list — rows with inline expand */}
      {lessons.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <p className="text-sm text-ink-2 dark:text-gray-300">
            No lessons yet for{" "}
            {selectedSubject.charAt(0) + selectedSubject.slice(1).toLowerCase()} at this level.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full min-w-[700px]">
              <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-16">
                    #
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-28">
                    Difficulty
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-24">
                    Est. Mins
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-36">
                    Curriculum Code
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Strand / Area
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-28">
                    Exercises
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider w-20">
                    Edit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {lessons.map((lesson) => {
                  const diff = difficultyLabel(lesson.difficultyScore);
                  const isExpanded = expandedLessonId === lesson.id;
                  const exerciseCount = lesson.exerciseIds?.length ?? 0;

                  return (
                    <>
                      <tr
                        key={lesson.id}
                        className={`transition-colors ${
                          isExpanded
                            ? "bg-indigo-50 dark:bg-indigo-950/20"
                            : "hover:bg-gray-50 dark:hover:bg-gray-750"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 text-xs font-bold text-gray-700 dark:text-gray-300">
                            {lesson.lessonNumber}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            <Link href={`/admin/assessments/${levelId}/lessons/${lesson.id}`} className="underline-offset-4 hover:underline">
                              {lesson.title}
                            </Link>
                            {lesson.centreOwned && (
                              <span className="ml-2 rounded-full bg-paper px-2 py-0.5 text-xs font-medium text-ink-2 dark:bg-gray-700 dark:text-gray-300">
                                Your centre
                              </span>
                            )}
                          </div>
                          {lesson.description && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                              {lesson.description}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-xs font-semibold ${diff.color}`}>
                            {diff.label}
                          </span>
                          <div className="text-xs text-gray-400 mt-0.5">
                            ({lesson.difficultyScore})
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {lesson.estimatedMinutes ?? "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {lesson.curriculumCode ? (
                            <span className="text-xs font-mono text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 rounded">
                              {lesson.curriculumCode}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400 italic">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-700 dark:text-gray-300">
                            {lesson.strandArea ?? (
                              <span className="text-gray-400 italic">—</span>
                            )}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          {exerciseCount > 0 ? (
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold">
                              {exerciseCount}
                            </span>
                          ) : (
                            <span className="text-xs text-gray-400">none</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => toggleLesson(lesson.id)}
                            aria-expanded={isExpanded}
                            aria-label={
                              isExpanded
                                ? `Collapse lesson ${lesson.lessonNumber}`
                                : `Edit lesson ${lesson.lessonNumber}`
                            }
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium transition-colors ${
                              isExpanded
                                ? "bg-indigo-200 dark:bg-indigo-800 text-indigo-700 dark:text-indigo-200"
                                : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 hover:text-indigo-700 dark:hover:text-indigo-300"
                            }`}
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3.5 h-3.5" />
                                Close
                              </>
                            ) : (
                              <>
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </>
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* Inline edit panel */}
                      {isExpanded && (
                        <tr key={`${lesson.id}-edit`}>
                          <td colSpan={8} className="p-0">
                            <LessonInlineEditPanel
                              lesson={lesson}
                              onClose={() => setExpandedLessonId(null)}
                              onSaved={(updated) => {
                                handleLessonSaved(updated);
                                // keep expanded so user can see the saved state
                              }}
                            />
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// PromotionTestsTab (unchanged from original)
// ---------------------------------------------------------------------------

function PromotionTestsTab({
  levelId,
  promotionTests: initialTests,
  timeZone,
  canEditTests,
  isSuperAdmin,
}: {
  levelId: string;
  promotionTests: PromotionTest[];
  timeZone: string;
  canEditTests: boolean;
  isSuperAdmin: boolean;
}) {
  const [tests, setTests] = useState<PromotionTest[]>(initialTests);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<NewPromotionTestForm>(DEFAULT_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    const totalMarks = parseInt(form.totalMarks, 10);
    const passingScore = parseInt(form.passingScore, 10);
    const excellenceScore = parseInt(form.excellenceScore, 10);

    if (!form.title.trim()) {
      setFormError("Title is required.");
      return;
    }
    if (isNaN(totalMarks) || totalMarks < 1) {
      setFormError("Total marks must be a positive number.");
      return;
    }
    if (isNaN(passingScore) || passingScore < 0 || passingScore > 100) {
      setFormError("Passing score must be between 0 and 100.");
      return;
    }
    if (isNaN(excellenceScore) || excellenceScore < passingScore || excellenceScore > 100) {
      setFormError("Excellence score must be between the passing score and 100.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/promotion-tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentAgeId: levelId,
          subject: form.subject,
          title: form.title.trim(),
          description: form.description.trim() || undefined,
          totalMarks,
          passingScore,
          excellenceScore,
          isAutoGraded: form.isAutoGraded,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? `Server error: ${res.statusText}`);
      }

      const created = await res.json();
      setTests((prev) => [
        ...prev,
        {
          id: created.id,
          subject: created.subject,
          title: created.title,
          description: created.description ?? null,
          totalMarks: created.totalMarks,
          passingScore: created.passingScore,
          excellenceScore: created.excellenceScore,
          timeLimit: created.timeLimit ?? 60,
          isAutoGraded: created.isAutoGraded ?? false,
          isActive: created.isActive ?? true,
          createdAt: created.createdAt,
          attemptCount: 0,
          centreOwned: created.centreId !== null,
          questions: created.questions ?? [],
        },
      ]);
      setForm(DEFAULT_FORM);
      setShowForm(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to create promotion test.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header with Add button */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {tests.length} promotion test{tests.length !== 1 ? "s" : ""} for this level
        </p>
        <button
          onClick={() => {
            setShowForm((v) => !v);
            setFormError(null);
          }}
          className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
        >
          {showForm ? "Cancel" : "Add Promotion Test"}
        </button>
      </div>

      {/* Add Promotion Test form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-gray-800 rounded-xl border border-blue-200 dark:border-blue-800 p-5 space-y-4"
        >
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            New Promotion Test
          </h3>

          {formError && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 rounded-lg px-4 py-2.5 text-sm">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="e.g. Level 5.1 English Promotion Test"
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Subject */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Subject <span className="text-red-500">*</span>
              </label>
              <select
                value={form.subject}
                onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s.charAt(0) + s.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Total Marks */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Total Marks
              </label>
              <input
                type="number"
                min={1}
                value={form.totalMarks}
                onChange={(e) => setForm((f) => ({ ...f, totalMarks: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Passing Score */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Passing Score (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.passingScore}
                onChange={(e) => setForm((f) => ({ ...f, passingScore: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Excellence Score */}
            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Excellence Score (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.excellenceScore}
                onChange={(e) => setForm((f) => ({ ...f, excellenceScore: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Optional description..."
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>

            {/* Auto-graded toggle */}
            <div className="sm:col-span-2 flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={form.isAutoGraded}
                onClick={() => setForm((f) => ({ ...f, isAutoGraded: !f.isAutoGraded }))}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  form.isAutoGraded ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-600"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    form.isAutoGraded ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Auto-graded (multiple choice / objective questions)
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
            >
              {submitting ? "Creating..." : "Create Test"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setForm(DEFAULT_FORM);
                setFormError(null);
              }}
              className="px-5 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Promotion test list */}
      {tests.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <p className="text-sm text-ink-2 dark:text-gray-300">
            No promotion tests for this level yet.
          </p>
          <p className="mt-1 text-xs text-ink-2 dark:text-gray-300">
            Choose &ldquo;Add Promotion Test&rdquo; above to add one.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tests.map((test) => (
            <div
              key={test.id}
              className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                      {test.title}
                    </h4>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${SUBJECT_COLORS[test.subject] ?? "bg-gray-100 text-gray-600"}`}
                    >
                      {test.subject.charAt(0) + test.subject.slice(1).toLowerCase()}
                    </span>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        test.isActive
                          ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                          : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                      }`}
                    >
                      {test.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  {test.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                      {test.description}
                    </p>
                  )}
                </div>
                <div className="shrink-0 text-right space-y-1">
                  <div className="text-xs text-gray-400">
                    {test.attemptCount} attempt{test.attemptCount !== 1 ? "s" : ""}
                  </div>
                  {canEditTests && editingId !== test.id && (
                    <button
                      type="button"
                      onClick={() => { setEditingId(test.id); setSavedId(null); }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-300 hover:underline"
                      aria-label={`Edit ${test.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden /> Edit
                    </button>
                  )}
                </div>
              </div>

              {/* Scores row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                <div className="bg-gray-50 dark:bg-gray-700 rounded-lg px-3 py-2 text-center">
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {test.totalMarks}
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Total Marks</div>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-lg px-3 py-2 text-center">
                  <div className="text-lg font-bold text-green-700 dark:text-green-300">
                    {test.passingScore}%
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Pass Score</div>
                </div>
                <div className="bg-purple-50 dark:bg-purple-900/20 rounded-lg px-3 py-2 text-center">
                  <div className="text-lg font-bold text-purple-700 dark:text-purple-300">
                    {test.excellenceScore}%
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Excellence</div>
                </div>
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg px-3 py-2 text-center">
                  <div className="text-lg font-bold text-blue-700 dark:text-blue-300">
                    {test.timeLimit}m
                  </div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">Time Limit</div>
                </div>
              </div>

              {/* Auto-grade indicator */}
              <div className="mt-3 flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                    test.isAutoGraded
                      ? "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300"
                      : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                  }`}
                >
                  {test.isAutoGraded ? "Auto-graded" : "Manual grading required"}
                </span>
                <span className="text-xs text-gray-400">
                  Created{" "}
                  {formatInZone(test.createdAt, timeZone, "date")}
                </span>
                {test.centreOwned && !isSuperAdmin && (
                  <span className="text-xs text-ink-2 dark:text-gray-300">Your centre&apos;s copy</span>
                )}
              </div>

              {savedId === test.id && <Banner tone="success" className="mt-3">Saved.</Banner>}
              {editingId === test.id && (
                <LevelTestEditForm
                  test={test}
                  isSuperAdmin={isSuperAdmin}
                  onClose={() => setEditingId(null)}
                  onSaved={(saved, replacedId) => {
                    setTests((prev) => prev.map((t) => (t.id === replacedId ? { ...t, ...saved } : t)));
                    setEditingId(null);
                    setSavedId(saved.id);
                  }}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// StudentsTab (unchanged from original)
// ---------------------------------------------------------------------------

function StudentsTab({ placements }: { placements: Placement[] }) {
  const subjectGroups = SUBJECTS.filter((s) => placements.some((p) => p.subject === s));
  const [filterSubject, setFilterSubject] = useState<string>("ALL");

  const filtered =
    filterSubject === "ALL"
      ? placements
      : placements.filter((p) => p.subject === filterSubject);

  return (
    <div className="space-y-5">
      {/* Filter by subject */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilterSubject("ALL")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filterSubject === "ALL"
              ? "bg-gray-800 dark:bg-gray-200 text-white dark:text-gray-900"
              : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
          }`}
        >
          All ({placements.length})
        </button>
        {subjectGroups.map((subject) => {
          const count = placements.filter((p) => p.subject === subject).length;
          return (
            <button
              key={subject}
              onClick={() => setFilterSubject(subject)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                filterSubject === subject
                  ? SUBJECT_BUTTON_ACTIVE[subject]
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              {SUBJECT_SHORT[subject]}:{count}
            </button>
          );
        })}
      </div>

      {/* Student table */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
          <p className="text-gray-400 dark:text-gray-500 text-sm">
            {placements.length === 0
              ? "No students are currently placed at this level."
              : "No students match the selected subject filter."}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Scrollable content">
            <table className="w-full min-w-[600px]">
              <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Subject
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Lessons Done
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Ready to Promote
                  </th>
                  <th className="px-5 py-3 text-center text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                    View
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
                {filtered.map((placement) => (
                  <tr
                    key={placement.id}
                    className="hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
                  >
                    {/* Student */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {placement.student.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            {placement.student.name}
                          </div>
                          <div className="text-xs text-gray-400 truncate max-w-[160px]">
                            {placement.student.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Subject */}
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          SUBJECT_COLORS[placement.subject] ?? "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {SUBJECT_SHORT[placement.subject] ?? placement.subject}
                      </span>
                    </td>

                    {/* Lessons completed */}
                    <td className="px-5 py-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <div className="w-20 bg-gray-100 dark:bg-gray-700 rounded-full h-1.5">
                          <div
                            className="bg-blue-500 h-1.5 rounded-full"
                            style={{
                              width: `${placement.lessonsRequired > 0 ? Math.min((placement.lessonsCompleted / placement.lessonsRequired) * 100, 100) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-gray-600 dark:text-gray-400 tabular-nums">
                          {placement.lessonsCompleted}/{placement.lessonsRequired}
                        </span>
                      </div>
                    </td>

                    {/* Ready for promotion */}
                    <td className="px-5 py-3.5 text-center">
                      {placement.readyForPromotion ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-purple-700 dark:text-purple-300 bg-purple-100 dark:bg-purple-900/30 px-2 py-0.5 rounded-full">
                          Ready
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">No</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5 text-center">
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusBadge(placement.status)}`}
                      >
                        {placement.status.replace(/_/g, " ")}
                      </span>
                    </td>

                    {/* View link */}
                    <td className="px-5 py-3.5 text-right">
                      <Link
                        href={`/dashboard/tutor/students/${placement.student.id}/assessment`}
                        className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        View Assessment
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main export
// ---------------------------------------------------------------------------

type Tab = "lessons" | "promotionTests" | "students";

/** `timeZone`: the viewer's centre zone (centreTimezone()). */
export function AssessmentLevelDetailClient({
  level, timeZone, canWriteLessons = false, canEditTests = false, isSuperAdmin = false,
}: { level: LevelData; timeZone: string; canWriteLessons?: boolean; canEditTests?: boolean; isSuperAdmin?: boolean }) {
  const [activeTab, setActiveTab] = useState<Tab>("lessons");

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "lessons", label: "Lessons", count: level.totalLessons },
    { key: "promotionTests", label: "Promotion Tests", count: level.totalPromotionTests },
    { key: "students", label: "Students", count: level.totalPlacements },
  ];

  return (
    <div className="space-y-6">
      {/* Level info card */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 flex-wrap mb-2">
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
                Level {level.displayLabel}
              </h1>
              {level.australianYear && (
                <span className="text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-3 py-1 rounded-full">
                  {level.australianYear}
                </span>
              )}
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  level.isActive
                    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                    : "bg-gray-100 text-gray-500 dark:bg-gray-700 dark:text-gray-400"
                }`}
              >
                {level.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              Age {level.ageYear}.{String(level.ageMonth).padStart(2, "0")}
              {level.description && (
                <>
                  {" "}
                  &mdash; {level.description}
                </>
              )}
            </p>
          </div>

          {/* Quick stats */}
          <div className="flex gap-4 flex-wrap">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {level.totalLessons}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Lessons</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {level.totalPromotionTests}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Promo Tests</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                {level.totalPlacements}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400">Placements</div>
            </div>
          </div>
        </div>

        {/* Per-subject lesson coverage summary */}
        <div className="mt-5 pt-5 border-t border-gray-100 dark:border-gray-700">
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
            Lessons and promotion test by subject
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            {SUBJECTS.map((subject) => {
              const count = level.lessonsBySubject[subject]?.length ?? 0;
              const gap = curriculumGap(count, level.promotionTests.some((t) => t.subject === subject));
              return (
                <div key={subject} className="text-center">
                  <div className={`text-xs font-semibold px-2 py-0.5 rounded-full mb-1.5 ${SUBJECT_COLORS[subject] ?? ""}`}>
                    {SUBJECT_SHORT[subject]}: {count} lesson{count !== 1 ? "s" : ""}
                  </div>
                  <p className={`text-[11px] ${gap ? "text-amber-700 dark:text-amber-300" : "text-green-700 dark:text-green-300"}`}>
                    {gap ?? "Test set"}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-1" aria-label="Level detail tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab.key
                  ? "border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400"
                  : "border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:border-gray-300 dark:hover:border-gray-600"
              }`}
            >
              {tab.label}
              <span
                className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                  activeTab === tab.key
                    ? "bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div>
        {activeTab === "lessons" && (
          <LessonsTab levelId={level.id} canWrite={canWriteLessons} lessonsBySubject={level.lessonsBySubject} testSubjects={level.promotionTests.map((t) => t.subject)} />
        )}
        {activeTab === "promotionTests" && (
          <PromotionTestsTab levelId={level.id} promotionTests={level.promotionTests} timeZone={timeZone} canEditTests={canEditTests} isSuperAdmin={isSuperAdmin} />
        )}
        {activeTab === "students" && <StudentsTab placements={level.placements} />}
      </div>
    </div>
  );
}
