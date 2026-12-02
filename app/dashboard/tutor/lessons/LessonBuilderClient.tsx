"use client";
// @featuretrace:lesson-builder — Lesson Builder workspace (template E): scope + lessons (with each lesson's exercises) | the plan
//                                editor | a live student preview.
// Layer: frontend
// Data flow: lessons page (courses → modules → lessons + plan + exercises) → this builder → POST /api/lesson-builder → router.refresh
// Related: app/dashboard/tutor/lessons/page.tsx, components/lesson-plans/LessonPlanPreview.tsx, lib/lesson-plans.ts

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, Sigma, Trash2 } from "lucide-react";
import { PageBody } from "@/components/templates/PageBody";
import { PageHeader } from "@/components/ui/PageHeader";
import { Banner } from "@/components/ui/Banner";
import { Chip } from "@/components/ui/Chip";
import { inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import LessonPlanPreview from "@/components/lesson-plans/LessonPlanPreview";
import {
  EMPTY_LESSON_PLAN_VALUES,
  LESSON_PLAN_SECTION_LABELS,
  LESSON_PLAN_SECTION_ORDER,
  type LessonPlanFormValues,
  type LessonPlanMathExpression,
} from "@/lib/lesson-plans";

interface LessonRecord {
  id: string;
  title: string;
  description: string | null;
  order: number;
  plan: LessonPlanFormValues;
  /** Course exercises attached to this lesson (add-on content), in order. */
  exercises: { id: string; title: string; exerciseType: string }[];
}

interface ModuleRecord {
  id: string;
  title: string;
  order: number;
  lessons: LessonRecord[];
}

interface CourseRecord {
  id: string;
  title: string;
  slug: string;
  modules: ModuleRecord[];
}

interface LessonBuilderClientProps {
  initialCourses: CourseRecord[];
}

interface BuilderFormState extends LessonPlanFormValues {
  lessonTitle: string;
  lessonDescription: string;
  lessonOrder: number;
}

function getNextLessonOrder(module?: ModuleRecord) {
  if (!module) {
    return 1;
  }

  return module.lessons.reduce((maxOrder, lesson) => Math.max(maxOrder, lesson.order), 0) + 1;
}

function createBlankForm(module?: ModuleRecord): BuilderFormState {
  return {
    ...EMPTY_LESSON_PLAN_VALUES,
    lessonTitle: "",
    lessonDescription: "",
    lessonOrder: getNextLessonOrder(module),
  };
}

function createFormFromLesson(lesson: LessonRecord): BuilderFormState {
  return {
    ...lesson.plan,
    estimatedDuration: lesson.plan.estimatedDuration ?? 60,
    lessonTitle: lesson.title,
    lessonDescription: lesson.description || "",
    lessonOrder: lesson.order,
  };
}

export default function LessonBuilderClient({
  initialCourses,
}: LessonBuilderClientProps) {
  const router = useRouter();
  const [courses, setCourses] = useState(initialCourses);
  const [selectedCourseId, setSelectedCourseId] = useState(initialCourses[0]?.id || "");
  const [selectedModuleId, setSelectedModuleId] = useState(initialCourses[0]?.modules[0]?.id || "");
  const [useNewModule, setUseNewModule] = useState(initialCourses[0]?.modules.length === 0);
  const [newModuleTitle, setNewModuleTitle] = useState("");
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [formData, setFormData] = useState<BuilderFormState>(() =>
    createBlankForm(initialCourses[0]?.modules[0])
  );
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Adopt fresh server data (e.g. after router.refresh()) without an effect.
  const [prevInitialCourses, setPrevInitialCourses] = useState(initialCourses);
  if (initialCourses !== prevInitialCourses) {
    setPrevInitialCourses(initialCourses);
    setCourses(initialCourses);
  }

  const currentCourse = useMemo(
    () => courses.find((course) => course.id === selectedCourseId) || null,
    [courses, selectedCourseId]
  );

  const currentModule = useMemo(
    () =>
      currentCourse?.modules.find((module) => module.id === selectedModuleId) || null,
    [currentCourse, selectedModuleId]
  );

  const currentLessons = currentModule?.lessons || [];

  // Selection repair during render; each branch's condition is false after its update.
  if (courses.length > 0 && !selectedCourseId) {
    setSelectedCourseId(courses[0].id);
    setSelectedModuleId(courses[0].modules[0]?.id || "");
    setUseNewModule(courses[0].modules.length === 0);
    setFormData(createBlankForm(courses[0].modules[0]));
  } else if (
    currentCourse &&
    !useNewModule &&
    currentCourse.modules.length > 0 &&
    !currentCourse.modules.some((module) => module.id === selectedModuleId)
  ) {
    const firstModule = currentCourse.modules[0];
    setSelectedModuleId(firstModule.id);
    setEditingLessonId(null);
    setFormData(createBlankForm(firstModule));
  }

  const handleCourseChange = (courseId: string) => {
    const course = courses.find((entry) => entry.id === courseId);
    const firstModule = course?.modules[0];

    setSelectedCourseId(courseId);
    setSelectedModuleId(firstModule?.id || "");
    setUseNewModule((course?.modules.length || 0) === 0);
    setNewModuleTitle("");
    setEditingLessonId(null);
    setFeedback(null);
    setFormData(createBlankForm(firstModule));
  };

  const handleModuleChange = (moduleId: string) => {
    const selectedModule = currentCourse?.modules.find((entry) => entry.id === moduleId);

    setSelectedModuleId(moduleId);
    setUseNewModule(false);
    setNewModuleTitle("");
    setEditingLessonId(null);
    setFeedback(null);
    setFormData(createBlankForm(selectedModule));
  };

  const handleNewLesson = () => {
    setEditingLessonId(null);
    setFeedback(null);
    setFormData(createBlankForm(currentModule || undefined));
  };

  const handleEditLesson = (lesson: LessonRecord) => {
    setUseNewModule(false);
    setEditingLessonId(lesson.id);
    setFeedback(null);
    setFormData(createFormFromLesson(lesson));
  };

  const handleSectionChange = (field: keyof BuilderFormState, value: string | number | null) => {
    setFormData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateMathExpression = (
    index: number,
    field: keyof LessonPlanMathExpression,
    value: string
  ) => {
    setFormData((previous) => ({
      ...previous,
      mathExpressions: previous.mathExpressions.map((expression, expressionIndex) =>
        expressionIndex === index
          ? {
              ...expression,
              [field]: value,
            }
          : expression
      ),
    }));
  };

  const addMathExpression = () => {
    setFormData((previous) => ({
      ...previous,
      mathExpressions: [
        ...previous.mathExpressions,
        {
          id: `formula-${Date.now()}`,
          title: "",
          latex: "",
          notes: "",
        },
      ],
    }));
  };

  const removeMathExpression = (index: number) => {
    setFormData((previous) => ({
      ...previous,
      mathExpressions: previous.mathExpressions.filter((_, expressionIndex) => expressionIndex !== index),
    }));
  };

  const handleSubmit = async () => {
    if (!selectedCourseId) {
      setFeedback({ type: "error", message: "Select a course before saving the lesson." });
      return;
    }

    if (useNewModule && !newModuleTitle.trim()) {
      setFeedback({ type: "error", message: "Provide a title for the new module." });
      return;
    }

    if (!useNewModule && !selectedModuleId) {
      setFeedback({ type: "error", message: "Select a module before saving the lesson." });
      return;
    }

    if (!formData.lessonTitle.trim()) {
      setFeedback({ type: "error", message: "Lesson title is required." });
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    try {
      const response = await fetch("/api/lesson-builder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseId: selectedCourseId,
          moduleId: useNewModule ? undefined : selectedModuleId,
          newModuleTitle: useNewModule ? newModuleTitle : undefined,
          lessonId: editingLessonId || undefined,
          lessonTitle: formData.lessonTitle,
          lessonDescription: formData.lessonDescription,
          lessonOrder: formData.lessonOrder,
          planType: formData.planType,
          estimatedDuration: formData.estimatedDuration,
          objectives: formData.objectives,
          overview: formData.overview,
          warmUp: formData.warmUp,
          directInstruction: formData.directInstruction,
          guidedPractice: formData.guidedPractice,
          independentPractice: formData.independentPractice,
          assessment: formData.assessment,
          homework: formData.homework,
          resources: formData.resources,
          teacherNotes: formData.teacherNotes,
          mathExpressions: formData.mathExpressions,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || "Failed to save lesson plan");
      }

      setUseNewModule(false);
      setSelectedModuleId(result.data.lesson.moduleId);
      setEditingLessonId(result.data.lesson.id);
      setFeedback({
        type: "success",
        message: editingLessonId ? "Lesson plan updated." : "Lesson plan created.",
      });
      router.refresh();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error instanceof Error ? error.message : "Failed to save lesson plan",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const previewModuleTitle = useNewModule ? newModuleTitle : currentModule?.title;

  const editingLesson = currentLessons.find((lesson) => lesson.id === editingLessonId) ?? null;
  const CARD = "rounded-card border border-line bg-white dark:border-gray-700 dark:bg-gray-800";
  const COLUMN_TITLE = "text-[13px] font-semibold uppercase tracking-[0.06em] text-ink-2 dark:text-gray-300";
  const words = (v: string) => v.replace(/_/g, " ").toLowerCase();

  return (
    <PageBody width="full" gap="gap-5">
      <PageHeader
        eyebrow="Content"
        title="Lesson Builder"
        description="Write a full plan for each course lesson; switch a lesson to Mathematics when it needs LaTeX formulas. The preview shows what students see."
      />

      {courses.length === 0 ? (
        <div className={`${CARD} px-6 py-10 text-center`}>
          <h2 className="text-lg font-semibold text-ink dark:text-white">No courses available</h2>
          <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">Create a course first, then return here to add modules, lessons and lesson plans.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[280px_minmax(0,1fr)_minmax(0,0.85fr)]">
          {/* 1 · Scope and lessons */}
          <aside className="flex flex-col gap-4">
            <section aria-labelledby="lb-scope" className={`${CARD} flex flex-col gap-3 px-4 py-4`}>
              <h2 id="lb-scope" className={COLUMN_TITLE}>Scope</h2>
              <div>
                <label htmlFor="lb-course" className={labelClass}>Course</label>
                <select id="lb-course" value={selectedCourseId} onChange={(event) => handleCourseChange(event.target.value)} className={`mt-1 ${inputClass}`}>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.title}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor={useNewModule ? "lb-new-module" : "lb-module"} className={labelClass}>Module</label>
                {useNewModule ? (
                  <input
                    id="lb-new-module"
                    type="text"
                    value={newModuleTitle}
                    onChange={(event) => setNewModuleTitle(event.target.value)}
                    placeholder="e.g. Algebra Foundations"
                    className={`mt-1 ${inputClass}`}
                  />
                ) : (
                  <select id="lb-module" value={selectedModuleId} onChange={(event) => handleModuleChange(event.target.value)} className={`mt-1 ${inputClass}`}>
                    {currentCourse?.modules.map((module) => (
                      <option key={module.id} value={module.id}>{module.title}</option>
                    ))}
                  </select>
                )}
                <label className="mt-2 flex min-h-11 items-center gap-2 text-[13px] text-ink-2 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={useNewModule}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setUseNewModule(checked);
                      setEditingLessonId(null);
                      setFeedback(null);
                      setFormData(createBlankForm(checked ? undefined : currentModule || undefined));
                    }}
                    className="h-5 w-5 accent-[var(--role,#0E7C86)]"
                  />
                  Create a new module on save
                </label>
              </div>
            </section>

            <section aria-labelledby="lb-lessons" className={`${CARD} flex flex-col`}>
              <div className="flex items-center gap-2 border-b border-line-soft px-4 py-3 dark:border-gray-700">
                <h2 id="lb-lessons" className={COLUMN_TITLE}>Lessons</h2>
                <button type="button" onClick={handleNewLesson} className={`${secondaryButton} ml-auto min-h-9 px-3 text-xs [@media(pointer:coarse)]:min-h-11`}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New lesson
                </button>
              </div>
              {useNewModule ? (
                <p className="px-4 py-4 text-sm text-ink-2 dark:text-gray-300">The new module appears here after you save its first lesson.</p>
              ) : currentLessons.length === 0 ? (
                <p className="px-4 py-4 text-sm text-ink-2 dark:text-gray-300">No lessons in this module yet. Create the first one with the editor.</p>
              ) : (
                <ul>
                  {currentLessons.map((lesson) => {
                    const on = editingLessonId === lesson.id;
                    return (
                      <li key={lesson.id} className="border-b border-line-soft last:border-b-0 dark:border-gray-700">
                        <button
                          type="button"
                          onClick={() => handleEditLesson(lesson)}
                          aria-pressed={on}
                          className={`flex w-full flex-col gap-1 px-4 py-3 text-left ${on ? "bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700" : "hover:bg-paper dark:hover:bg-gray-700"}`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink dark:text-white">{lesson.title}</span>
                            <span className="font-mono text-[11px] text-ink-3 dark:text-gray-400">L{lesson.order}</span>
                          </span>
                          <span className="flex flex-wrap gap-1.5">
                            {lesson.plan.planType === "MATHEMATICS" && <Chip bg="#E9F5EE" ink="#2E7D4F">With formulas</Chip>}
                            <Chip>{lesson.plan.objectives.length} objectives</Chip>
                            <Chip>{lesson.exercises.length} exercises</Chip>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>

          {/* 2 · Plan editor */}
          <section aria-labelledby="lb-editor" className={`${CARD} flex flex-col`}>
            <div className="flex items-center gap-2 border-b border-line-soft px-5 py-3 dark:border-gray-700">
              <h2 id="lb-editor" className="text-base font-semibold text-ink dark:text-white">{editingLessonId ? "Edit lesson plan" : "Create lesson plan"}</h2>
            </div>
            <div className="flex flex-col gap-4 px-5 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_120px]">
                <div>
                  <label htmlFor="lb-title" className={labelClass}>Lesson title</label>
                  <input id="lb-title" type="text" value={formData.lessonTitle} onChange={(event) => handleSectionChange("lessonTitle", event.target.value)} placeholder="e.g. Solving linear equations" className={`mt-1 ${inputClass}`} />
                </div>
                <div>
                  <label htmlFor="lb-order" className={labelClass}>Lesson order</label>
                  <input id="lb-order" type="number" min={1} value={formData.lessonOrder} onChange={(event) => handleSectionChange("lessonOrder", Number.parseInt(event.target.value, 10) || 1)} className={`mt-1 ${inputClass}`} />
                </div>
              </div>
              <div>
                <label htmlFor="lb-description" className={labelClass}>Lesson description</label>
                <textarea id="lb-description" value={formData.lessonDescription} onChange={(event) => handleSectionChange("lessonDescription", event.target.value)} rows={2} placeholder="Brief summary of the lesson focus" className={`mt-1 ${inputClass}`} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="lb-type" className={labelClass}>Lesson type</label>
                  <select
                    id="lb-type"
                    value={formData.planType}
                    onChange={(event) => handleSectionChange("planType", event.target.value === "MATHEMATICS" ? "MATHEMATICS" : "STANDARD")}
                    className={`mt-1 ${inputClass}`}
                  >
                    <option value="STANDARD">Standard lesson</option>
                    <option value="MATHEMATICS">Mathematics lesson</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="lb-duration" className={labelClass}>Duration (minutes)</label>
                  <input id="lb-duration" type="number" min={1} value={formData.estimatedDuration ?? 60} onChange={(event) => handleSectionChange("estimatedDuration", Number.parseInt(event.target.value, 10) || 60)} className={`mt-1 ${inputClass}`} />
                </div>
              </div>

              {editingLesson && (
                <div className="rounded-xl bg-paper px-4 py-3 dark:bg-gray-900">
                  <p className="text-[13px] font-semibold text-ink dark:text-white">Exercises in this lesson</p>
                  {editingLesson.exercises.length === 0 ? (
                    <p className="mt-1 text-[13px] text-ink-2 dark:text-gray-300">No exercises attached yet.</p>
                  ) : (
                    <ol className="mt-2 flex flex-col gap-1">
                      {editingLesson.exercises.map((x, n) => (
                        <li key={x.id} className="flex items-center gap-2 text-[13px] text-ink dark:text-gray-100">
                          <span className="w-5 font-mono text-[11px] text-ink-3 dark:text-gray-400">{n + 1}</span>
                          <FileText className="h-3.5 w-3.5 shrink-0 text-ink-2 dark:text-gray-300" aria-hidden="true" />
                          <span className="min-w-0 flex-1 truncate">{x.title}</span>
                          <span className="text-xs text-ink-2 dark:text-gray-300">{words(x.exerciseType)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="lb-objectives" className={labelClass}>Learning objectives</label>
                <textarea
                  id="lb-objectives"
                  value={formData.objectives.join("\n")}
                  onChange={(event) =>
                    setFormData((previous) => ({
                      ...previous,
                      objectives: event.target.value.split("\n").map((entry) => entry.trim()).filter(Boolean),
                    }))
                  }
                  rows={4}
                  placeholder={"One objective per line\nIdentify equivalent fractions\nExplain why denominators matter"}
                  className={`mt-1 ${inputClass}`}
                />
              </div>

              {LESSON_PLAN_SECTION_ORDER.map((sectionKey) => (
                <div key={sectionKey}>
                  <label htmlFor={`lb-${sectionKey}`} className={labelClass}>{LESSON_PLAN_SECTION_LABELS[sectionKey]}</label>
                  <textarea
                    id={`lb-${sectionKey}`}
                    value={formData[sectionKey]}
                    onChange={(event) => handleSectionChange(sectionKey, event.target.value)}
                    rows={sectionKey === "overview" ? 4 : 5}
                    placeholder={
                      formData.planType === "MATHEMATICS"
                        ? "You can type normal text and LaTeX, for example: Students simplify $\\frac{6}{8}$ to $\\frac{3}{4}$."
                        : "Describe this section of the lesson plan..."
                    }
                    className={`mt-1 ${inputClass}`}
                  />
                </div>
              ))}

              <div>
                <label htmlFor="lb-notes" className={labelClass}>Internal teacher notes</label>
                <textarea id="lb-notes" value={formData.teacherNotes} onChange={(event) => handleSectionChange("teacherNotes", event.target.value)} rows={4} placeholder="Private teaching notes, interventions, or extension ideas" className={`mt-1 ${inputClass}`} />
              </div>

              <fieldset className="flex flex-col gap-3 rounded-xl border border-line px-4 py-4 dark:border-gray-700">
                <legend className="px-1 text-[13px] font-semibold text-ink dark:text-white">
                  <span className="inline-flex items-center gap-1.5"><Sigma className="h-4 w-4" aria-hidden="true" /> Formula bank</span>
                </legend>
                <p className="text-[13px] text-ink-2 dark:text-gray-300">Reusable formulas for mathematics lessons. They preview alongside and appear on the lesson page.</p>
                {formData.mathExpressions.length === 0 ? (
                  <p className="text-[13px] text-ink-2 dark:text-gray-300">
                    No formulas yet. Use LaTeX such as <code className="font-mono">{"\\frac{a}{b}"}</code> or <code className="font-mono">{"x^2 + y^2 = r^2"}</code>.
                  </p>
                ) : (
                  formData.mathExpressions.map((expression, index) => (
                    <div key={expression.id} className="flex flex-col gap-2 rounded-lg bg-paper px-3 py-3 dark:bg-gray-900">
                      <label className="sr-only" htmlFor={`lb-f-title-${index}`}>Formula {index + 1} title</label>
                      <input id={`lb-f-title-${index}`} type="text" value={expression.title} onChange={(event) => updateMathExpression(index, "title", event.target.value)} placeholder="Formula title" className={inputClass} />
                      <label className="sr-only" htmlFor={`lb-f-latex-${index}`}>Formula {index + 1} LaTeX</label>
                      <textarea id={`lb-f-latex-${index}`} value={expression.latex} onChange={(event) => updateMathExpression(index, "latex", event.target.value)} rows={2} placeholder={"\\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}"} className={`${inputClass} font-mono`} />
                      <label className="sr-only" htmlFor={`lb-f-notes-${index}`}>Formula {index + 1} notes</label>
                      <textarea id={`lb-f-notes-${index}`} value={expression.notes || ""} onChange={(event) => updateMathExpression(index, "notes", event.target.value)} rows={2} placeholder="Optional: when to use this formula" className={inputClass} />
                      <button type="button" onClick={() => removeMathExpression(index)} className={`${secondaryButton} self-end`}>
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Remove formula
                      </button>
                    </div>
                  ))
                )}
                <button type="button" onClick={addMathExpression} className={`${secondaryButton} self-start`}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add formula
                </button>
              </fieldset>
            </div>
            <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-b-card border-t border-line bg-white/95 px-5 py-3 backdrop-blur dark:border-gray-700 dark:bg-gray-800/95">
              <div className="min-w-0 flex-1" role="status">
                {feedback && feedback.type === "success" && <span className="text-[13px] font-medium text-need-ok dark:text-green-300">{feedback.message}</span>}
              </div>
              <button type="button" onClick={handleSubmit} disabled={isSaving} className={primaryButton}>
                {isSaving ? "Saving lesson plan..." : editingLessonId ? "Update lesson plan" : "Create lesson plan"}
              </button>
            </div>
            {feedback && feedback.type === "error" && <Banner tone="danger" className="mx-5 mb-4">{feedback.message}</Banner>}
          </section>

          {/* 3 · Live student preview */}
          <section aria-labelledby="lb-preview" className={`${CARD} flex flex-col self-start lg:col-span-2 2xl:sticky 2xl:top-24 2xl:col-span-1 2xl:max-h-[calc(100vh-120px)]`}>
            <div className="border-b border-line-soft px-5 py-3 dark:border-gray-700">
              <h2 id="lb-preview" className="text-base font-semibold text-ink dark:text-white">Live preview</h2>
              <p className="text-[13px] text-ink-2 dark:text-gray-300">What students see on the lesson page, as you type.</p>
            </div>
            <div className="min-h-0 overflow-y-auto px-5 py-5">
              <LessonPlanPreview
                lessonTitle={formData.lessonTitle || "Untitled lesson"}
                lessonDescription={formData.lessonDescription}
                moduleTitle={previewModuleTitle}
                plan={formData}
                showTeacherNotes={true}
              />
            </div>
          </section>
        </div>
      )}
    </PageBody>
  );
}
