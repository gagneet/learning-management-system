"use client";
// @featuretrace:tutor-assessment-create — Record a subject assessment (template F wizard): student & course, metrics, review.
// Layer: frontend
// Data flow: create page props (centre students, my courses) → this wizard → POST /api/v1/assessments
// Related: app/dashboard/tutor/assessments/create/page.tsx, components/templates/FormPage.tsx
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { FormSection, SaveBar, StepHeader, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates/FormPage";
import { Banner } from "@/components/ui/Banner";

interface AssessmentWizardProps {
  students: { id: string; name: string | null }[];
  courses: { id: string; title: string }[];
}

const STEPS = ["Student and course", "Metrics", "Review"];
const EMPTY = {
  studentId: "",
  courseId: "",
  assessedGradeLevel: 1,
  readingAge: "",
  numeracyAge: "",
  spellingAge: "",
  comprehensionLevel: "",
  writingLevel: "",
  notes: "",
};

export default function AssessmentWizard({ students, courses }: AssessmentWizardProps) {
  const [step, setStep] = useState(0); // 0–2 = STEPS, 3 = saved
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(EMPTY);
  const set = (patch: Partial<typeof EMPTY>) => setFormData((f) => ({ ...f, ...patch }));

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (response.ok) setStep(3);
      else setError(((await response.json().catch(() => ({}))) as { error?: string }).error ?? "Failed to save the assessment.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (step === 3) {
    return (
      <section aria-labelledby="saved" className="flex flex-col items-center gap-4 rounded-card border border-line bg-white px-6 py-10 text-center dark:border-gray-700 dark:bg-gray-800">
        <CheckCircle2 className="h-12 w-12 text-need-ok" aria-hidden="true" />
        <h2 id="saved" className="text-xl font-semibold text-ink dark:text-white">Assessment recorded</h2>
        <p className="max-w-md text-sm text-ink-2 dark:text-gray-300">The student&apos;s academic profile has been updated and a log entry has been created.</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={() => { set({ notes: "", readingAge: "", numeracyAge: "", spellingAge: "" }); setStep(0); }} className={secondaryButton}>
            New assessment
          </button>
          <Link href="/dashboard/tutor/students" className={primaryButton}>Return to students</Link>
        </div>
      </section>
    );
  }

  const studentName = students.find((s) => s.id === formData.studentId)?.name;
  const courseTitle = courses.find((c) => c.id === formData.courseId)?.title;
  const ages = [
    ["aw-reading", "Reading age (years)", "readingAge"],
    ["aw-numeracy", "Numeracy age (years)", "numeracyAge"],
    ["aw-spelling", "Spelling age (years)", "spellingAge"],
  ] as const;

  return (
    <>
      <StepHeader steps={STEPS} current={step} />

      {step === 0 && (
        <FormSection title="Student and course" description="Who you assessed, and the course the assessment belongs to.">
          <div>
            <label htmlFor="aw-student" className={labelClass}>Student</label>
            <select id="aw-student" value={formData.studentId} onChange={(e) => set({ studentId: e.target.value })} className={`mt-1 ${inputClass}`}>
              <option value="">Select a student…</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            {students.length === 0 && <p className="mt-1 text-xs text-ink-2 dark:text-gray-300">No students are enrolled in your courses yet.</p>}
          </div>
          <div>
            <label htmlFor="aw-course" className={labelClass}>Subject course</label>
            <select id="aw-course" value={formData.courseId} onChange={(e) => set({ courseId: e.target.value })} className={`mt-1 ${inputClass}`}>
              <option value="">Select a course…</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </div>
        </FormSection>
      )}

      {step === 1 && (
        <FormSection title="Metrics" description="Leave an age blank if you didn't assess it.">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="aw-grade" className={labelClass}>Assessed grade level</label>
              <input
                id="aw-grade"
                type="number"
                min={1}
                value={formData.assessedGradeLevel}
                onChange={(e) => set({ assessedGradeLevel: Number.parseInt(e.target.value, 10) || 1 })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            {ages.map(([id, label, key]) => (
              <div key={id}>
                <label htmlFor={id} className={labelClass}>{label}</label>
                <input id={id} type="number" step="0.1" min={0} value={formData[key]} onChange={(e) => set({ [key]: e.target.value })} className={`mt-1 ${inputClass}`} />
              </div>
            ))}
          </div>
        </FormSection>
      )}

      {step === 2 && (
        <FormSection title="Review" description="Check the details, add your observations, then submit.">
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 rounded-xl bg-paper px-4 py-3 text-sm dark:bg-gray-900">
            <dt className="text-ink-2 dark:text-gray-300">Student</dt>
            <dd className="font-medium text-ink dark:text-white">{studentName}</dd>
            <dt className="text-ink-2 dark:text-gray-300">Course</dt>
            <dd className="font-medium text-ink dark:text-white">{courseTitle}</dd>
            <dt className="text-ink-2 dark:text-gray-300">Assessed level</dt>
            <dd className="font-medium text-ink dark:text-white">Grade {formData.assessedGradeLevel}</dd>
            {ages.filter(([, , key]) => formData[key]).map(([id, label, key]) => (
              <div key={id} className="contents">
                <dt className="text-ink-2 dark:text-gray-300">{label}</dt>
                <dd className="font-mono text-ink dark:text-white">{formData[key]}</dd>
              </div>
            ))}
          </dl>
          <div>
            <label htmlFor="aw-notes" className={labelClass}>Notes and observations</label>
            <textarea
              id="aw-notes"
              value={formData.notes}
              onChange={(e) => set({ notes: e.target.value })}
              rows={4}
              className={`mt-1 ${inputClass}`}
              placeholder="What you saw, and what to work on next"
            />
          </div>
          {error && <Banner tone="danger">{error}</Banner>}
        </FormSection>
      )}

      <SaveBar status={`Step ${step + 1} of ${STEPS.length}`}>
        {step > 0 && (
          <button type="button" onClick={() => setStep(step - 1)} className={secondaryButton}>Back</button>
        )}
        {step < 2 ? (
          <button
            type="button"
            disabled={step === 0 && (!formData.studentId || !formData.courseId)}
            onClick={() => setStep(step + 1)}
            className={primaryButton}
          >
            {step === 0 ? "Next step" : "Final review"}
          </button>
        ) : (
          <button type="button" disabled={isSubmitting} onClick={handleSubmit} className={primaryButton}>
            {isSubmitting ? "Saving…" : "Submit assessment"}
          </button>
        )}
      </SaveBar>
    </>
  );
}
