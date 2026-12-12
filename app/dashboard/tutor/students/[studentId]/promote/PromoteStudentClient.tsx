"use client";
// @featuretrace:tutor-promotion — Promotion wizard (template F): 1 evidence (placement, lessons, test and answers), 2 decision (record the result), 3 notify the family.
// Layer: frontend
// Data flow: placement + test + answers → POST /api/v1/promotion-tests/[id]/attempts (grades, promotes, notifies the student, audits)
//            → outcome → optional family note → POST /api/v1/tutor-notes (EXTERNAL: shown on the parent dashboard)
// Related: app/dashboard/tutor/students/[studentId]/promote/page.tsx
//          lib/promotion-wizard.ts
//          components/templates/FormPage.tsx (FormSection, SaveBar, StepHeader)
import { useState } from "react";
import Link from "next/link";
import { ArrowUpCircle, BookOpen, Clock, Loader2 } from "lucide-react";
import { FormSection, SaveBar, StepHeader, inputClass, labelClass, primaryButton, secondaryButton } from "@/components/templates";
import { LevelProgress } from "@/components/ui/LevelProgress";
import { Banner } from "@/components/ui/Banner";
import { familyMessage, outcomeLabel, PROMOTION_STEPS } from "@/lib/promotion-wizard";

// ── Types ────────────────────────────────────────────────────────────────────


type Placement = {
  id: string;
  subject: string;
  readyForPromotion: boolean;
  lessonsCompleted: number;
  /** Lessons the current level has (R2-1). */
  lessonsRequired: number;
  status: string;
  currentAge: {
    id: string;
    ageYear: number;
    ageMonth: number;
    displayLabel: string;
    australianYear: string | null;
  };
};

type Question = {
  id: string;
  text: string;
  type: string;
  options?: string[];
  correctAnswer?: string;
  marks: number;
  bloomsLevel?: string;
};

type PromotionTest = {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  totalMarks: number;
  passingScore: number;
  excellenceScore: number;
  timeLimit: number;
  isAutoGraded: boolean;
  questions: Question[];
  assessmentAgeId: string;
  assessmentAge: {
    displayLabel: string;
    australianYear: string | null;
    ageYear: number;
    ageMonth: number;
  };
};

interface Props {
  student: { id: string; name: string; chronoAge: number | null };
  placements: Placement[];
  promotionTests: PromotionTest[];
  selectedPlacementId?: string;
  tutorId: string;
}


const words = (s: string) => (s === "MATHEMATICS" ? "Maths" : s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " "));
const choice = (on: boolean) =>
  `w-full rounded-card border-2 p-4 text-left transition-colors ${on ? "border-[var(--role,#0E7C86)] bg-[var(--role-pill,#F3F1EC)] dark:bg-gray-700" : "border-line bg-white hover:border-line-hover dark:border-gray-600 dark:bg-gray-900"}`;

type Result = { outcome: string; percentageScore: number; promotedToAge?: { displayLabel: string; australianYear?: string } };

export function PromoteStudentClient({ student, placements, promotionTests, selectedPlacementId }: Props) {
  const [step, setStep] = useState(0);
  const [selectedPlacement, setSelectedPlacement] = useState<Placement | null>(() => placements.find((p) => p.id === selectedPlacementId) ?? placements[0] ?? null);
  const [selectedTest, setSelectedTest] = useState<PromotionTest | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [overrideScore, setOverrideScore] = useState<string>("");
  const [feedback, setFeedback] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [noteState, setNoteState] = useState<"idle" | "sending" | "sent">("idle");

  // Tests available for the selected placement
  const availableTests = promotionTests.filter((t) => selectedPlacement && t.assessmentAgeId === selectedPlacement.currentAge.id);
  const answered = selectedTest ? selectedTest.questions.filter((q) => (answers[q.id] ?? "").trim() !== "").length : 0;

  function reset() {
    setSelectedTest(null);
    setAnswers({});
    setOverrideScore("");
    setFeedback("");
    setResult(null);
    setError(null);
    setNote("");
    setNoteState("idle");
    setStep(0);
  }

  function handlePlacementChange(p: Placement) {
    setSelectedPlacement(p);
    setSelectedTest(null);
    setAnswers({});
    setOverrideScore("");
    setResult(null);
    setError(null);
  }

  function handleTestSelect(t: PromotionTest) {
    setSelectedTest(t);
    setAnswers({});
    setOverrideScore("");
    setResult(null);
    setError(null);
  }

  async function handleSubmit() {
    if (!selectedTest || !selectedPlacement) return;
    setSubmitting(true);
    setError(null);

    const answersArray = selectedTest.questions.map((q) => ({ questionId: q.id, answer: answers[q.id] ?? "" }));
    const body: Record<string, unknown> = { studentId: student.id, placementId: selectedPlacement.id, answers: answersArray, feedback: feedback || undefined };

    // A paper-marked test: the tutor's overall percentage decides it, or goes to the centre's assessor to confirm.
    if (overrideScore !== "" && !selectedTest.isAutoGraded) {
      const pct = parseFloat(overrideScore);
      if (!isNaN(pct)) body.percentageScore = pct;
    }

    try {
      const res = await fetch(`/api/v1/promotion-tests/${selectedTest.id}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? `Couldn't record the result (${res.status}).`);
        return;
      }
      const data = await res.json();
      const r: Result = { outcome: data.data?.outcome ?? "PENDING", percentageScore: data.data?.percentageScore ?? 0, promotedToAge: data.data?.promotedToAge };
      setResult(r);
      setNote(familyMessage({ firstName: student.name.split(" ")[0] || student.name, subject: selectedPlacement.subject, outcome: r.outcome, percentage: r.percentageScore, toLevel: r.promotedToAge?.displayLabel }));
      setStep(2);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendNote() {
    if (!note.trim()) return;
    setNoteState("sending");
    setError(null);
    const res = await fetch("/api/v1/tutor-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: student.id, content: note.trim(), visibility: "EXTERNAL" }),
    }).catch(() => null);
    if (!res?.ok) {
      setNoteState("idle");
      setError("Couldn't send the note. Try again.");
      return;
    }
    setNoteState("sent");
  }

  return (
    <>
      <StepHeader steps={PROMOTION_STEPS} current={step} />

      {error && <Banner tone="danger">{error}</Banner>}

      {step === 0 && (
        <>
          <FormSection title="Select Subject Placement" description="Which subject is being assessed for promotion.">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {placements.map((p) => (
                <button key={p.id} type="button" aria-pressed={selectedPlacement?.id === p.id} onClick={() => handlePlacementChange(p)} className={choice(selectedPlacement?.id === p.id)}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-ink dark:text-white">{words(p.subject)}</span>
                    {p.readyForPromotion && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E9F5EE] px-2 py-0.5 text-[11px] font-semibold text-[#1F5C39] dark:bg-green-950/50 dark:text-green-200">
                        <ArrowUpCircle className="h-3 w-3" aria-hidden="true" />
                        Ready
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block text-lg font-semibold text-ink dark:text-white">Level {p.currentAge.displayLabel}</span>
                  <span className="block text-xs text-ink-2 dark:text-gray-300">
                    {p.currentAge.australianYear ?? `Age ${p.currentAge.ageYear}`} · {p.lessonsCompleted} lessons done
                  </span>
                </button>
              ))}
            </div>
            {selectedPlacement && (
              <div className="flex flex-col gap-1.5">
                <p className={labelClass}>
                  Evidence: {Math.min(selectedPlacement.lessonsCompleted, selectedPlacement.lessonsRequired)} of {selectedPlacement.lessonsRequired} lessons mastered at this level
                  {selectedPlacement.readyForPromotion ? ", marked ready to promote" : ", not yet marked ready"}
                </p>
                <LevelProgress done={selectedPlacement.lessonsCompleted} total={selectedPlacement.lessonsRequired} label={`${words(selectedPlacement.subject)} level ${selectedPlacement.currentAge.displayLabel}`} />
              </div>
            )}
          </FormSection>

          {selectedPlacement && (
            <FormSection title="Select Promotion Test">
              {availableTests.length === 0 ? (
                <p className="text-sm text-ink-2 dark:text-gray-300">
                  No promotion tests available for {words(selectedPlacement.subject)} at level {selectedPlacement.currentAge.displayLabel}.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {availableTests.map((t) => (
                    <button key={t.id} type="button" aria-pressed={selectedTest?.id === t.id} onClick={() => handleTestSelect(t)} className={choice(selectedTest?.id === t.id)}>
                      <span className="flex items-start justify-between gap-3">
                        <span className="min-w-0">
                          <span className="block font-medium text-ink dark:text-white">{t.title}</span>
                          {t.description && <span className="mt-0.5 block text-[13px] text-ink-2 dark:text-gray-300">{t.description}</span>}
                        </span>
                        <span className="shrink-0 text-right text-xs text-ink-2 dark:text-gray-300">
                          <span className="block text-sm font-medium text-ink dark:text-white">{t.totalMarks} marks</span>
                          Pass {t.passingScore}%
                        </span>
                      </span>
                      <span className="mt-2 flex flex-wrap gap-3 text-xs text-ink-2 dark:text-gray-300">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          {t.questions.length} questions
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {t.timeLimit} min
                        </span>
                        {t.isAutoGraded && <span className="font-semibold text-[#1F5C39] dark:text-green-300">Auto-graded</span>}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </FormSection>
          )}

          {selectedTest && (
            <FormSection title="Test answers" description={selectedTest.isAutoGraded ? "Enter what the student answered; the test marks itself." : "Enter the answers, or just the overall score if you marked it on paper."}>
              {selectedTest.questions.map((q, idx) => (
                <div key={q.id} className="flex flex-col gap-2 border-b border-line-soft pb-4 last:border-0 last:pb-0 dark:border-gray-700">
                  <p className="flex items-start justify-between gap-3 text-sm font-medium text-ink dark:text-white">
                    <span id={`q-${q.id}-text`}>
                      Q{idx + 1}. {q.text}
                    </span>
                    <span className="shrink-0 text-xs font-normal text-ink-2 dark:text-gray-300">{q.marks} marks</span>
                  </p>
                  {q.type === "MULTIPLE_CHOICE" && q.options ? (
                    <div role="radiogroup" aria-labelledby={`q-${q.id}-text`} className="flex flex-col gap-1">
                      {q.options.map((opt) => (
                        <label key={opt} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink dark:text-gray-200">
                          <input type="radio" name={`q-${q.id}`} value={opt} checked={answers[q.id] === opt} onChange={() => setAnswers((a) => ({ ...a, [q.id]: opt }))} className="h-[18px] w-[18px]" />
                          {opt}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      aria-labelledby={`q-${q.id}-text`}
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
                      placeholder="The student's answer"
                      rows={2}
                      className={inputClass}
                    />
                  )}
                </div>
              ))}
              {!selectedTest.isAutoGraded && (
                <div>
                  <label htmlFor="promote-score" className={labelClass}>
                    Overall score (%), if marked on paper
                  </label>
                  <input id="promote-score" type="number" min="0" max="100" step="0.1" value={overrideScore} onChange={(e) => setOverrideScore(e.target.value)} className={`${inputClass} mt-1 max-w-40`} aria-describedby="promote-score-help" />
                  <p id="promote-score-help" className="mt-1 text-xs text-ink-2 dark:text-gray-300">
                    Pass {selectedTest.passingScore}% · excellence {selectedTest.excellenceScore}%
                  </p>
                </div>
              )}
            </FormSection>
          )}

          <SaveBar status={selectedTest ? `${answered} of ${selectedTest.questions.length} answers entered${overrideScore ? ` · overall ${overrideScore}%` : ""}` : "Choose a subject and a test."}>
            <button type="button" disabled={!selectedTest} onClick={() => setStep(1)} className={primaryButton}>
              Next: decision
            </button>
          </SaveBar>
        </>
      )}

      {step === 1 && selectedPlacement && selectedTest && (
        <>
          <FormSection title="Decision" description="Recording the result grades the test and, on a pass, moves the student up a level. The student is told when they move up. If your centre has an assessor, a test marked on paper goes to them first, and the student moves up when they release the mark.">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 [overflow-wrap:anywhere] gap-y-1.5 text-sm">
              <dt className="text-ink-2 dark:text-gray-300">Subject</dt>
              <dd className="text-ink dark:text-white">{words(selectedPlacement.subject)}, level {selectedPlacement.currentAge.displayLabel}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Lessons</dt>
              <dd className="text-ink dark:text-white">
                {selectedPlacement.lessonsCompleted} of {selectedPlacement.lessonsRequired}
                {selectedPlacement.readyForPromotion ? " (ready)" : ""}
              </dd>
              <dt className="text-ink-2 dark:text-gray-300">Test</dt>
              <dd className="text-ink dark:text-white">{selectedTest.title}</dd>
              <dt className="text-ink-2 dark:text-gray-300">Pass mark</dt>
              <dd className="text-ink dark:text-white">{selectedTest.passingScore}%</dd>
              <dt className="text-ink-2 dark:text-gray-300">Score</dt>
              <dd className="text-ink dark:text-white">{overrideScore !== "" && !selectedTest.isAutoGraded ? `${overrideScore}% (marked on paper)` : `from ${answered} of ${selectedTest.questions.length} answers`}</dd>
            </dl>
            <div>
              <label htmlFor="promote-feedback" className={labelClass}>
                Tutor feedback (optional)
              </label>
              <textarea id="promote-feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} className={`${inputClass} mt-1`} />
            </div>
          </FormSection>
          <SaveBar status="Check the evidence, then record the result.">
            <button type="button" onClick={handleSubmit} disabled={submitting} className={primaryButton}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? "Recording…" : "Record Result"}
            </button>
            <button type="button" onClick={() => setStep(0)} disabled={submitting} className={secondaryButton}>
              Back
            </button>
          </SaveBar>
        </>
      )}

      {step === 2 && result && selectedPlacement && (
        <>
          <section aria-label="Result" className="flex flex-col items-center gap-1 rounded-card border border-line bg-white px-6 py-8 text-center dark:border-gray-700 dark:bg-gray-800">
            <p className="font-mono text-xs uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">{words(selectedPlacement.subject)} result</p>
            <p className="text-2xl font-semibold text-ink dark:text-white">{outcomeLabel(result.outcome)}</p>
            <p className="text-4xl font-semibold text-ink dark:text-white">{result.percentageScore.toFixed(1)}%</p>
            {result.promotedToAge && (
              <p className="mt-1 text-sm text-ink-2 dark:text-gray-300">Moved to {result.promotedToAge.australianYear ?? `level ${result.promotedToAge.displayLabel}`}</p>
            )}
          </section>

          <FormSection title="Notify family" description="Sent as a note the parent sees on their dashboard. Edit it first if you like.">
            <label htmlFor="family-note" className="sr-only">
              Note to the family
            </label>
            <textarea id="family-note" value={note} onChange={(e) => setNote(e.target.value)} rows={4} disabled={noteState === "sent"} className={`${inputClass} font-read`} />
          </FormSection>

          <SaveBar status={noteState === "sent" ? "Sent to the family." : "Not sent yet."}>
            {noteState !== "sent" ? (
              <button type="button" onClick={sendNote} disabled={noteState === "sending" || !note.trim()} className={primaryButton}>
                {noteState === "sending" && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Send to family
              </button>
            ) : (
              <button type="button" onClick={reset} className={primaryButton}>
                Record Another
              </button>
            )}
            <Link href={`/dashboard/tutor/students/${student.id}/assessment`} className={secondaryButton}>
              {noteState === "sent" ? "View Assessment" : "Skip"}
            </Link>
          </SaveBar>
        </>
      )}
    </>
  );
}
