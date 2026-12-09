"use client";
// @featuretrace:help-request — Student's Request Help (template F): one big button + pictures for ages 5–8, a short form with exercise context for 9+.
// Layer: frontend
// Data flow: page props → POST /api/v1/help-requests (own live enrolment; exercise only if in its plan) → list updates in place
// Related: app/dashboard/student/help/page.tsx, components/student-pages/HelpRequestRows.tsx, lib/student-pages.ts (HELP_PICTURES)
import { useState, type FormEvent } from "react";
import { BookOpen, CircleCheck, CircleHelp, Hand, MonitorX, type LucideIcon } from "lucide-react";
import type { HelpRequestStatus } from "@prisma/client";
import { FormPage, FormSection, labelClass, inputClass } from "@/components/templates";
import { Banner } from "@/components/ui/Banner";
import HelpRequestRows, { type HelpRequestRow } from "@/components/student-pages/HelpRequestRows";
import { HELP_PICTURES, type HelpPicture } from "@/lib/student-pages";
import { HELP_ALREADY_OPEN, helpOpenText } from "@/lib/help-requests";
import type { StudentTier } from "@/lib/student-band";

const PICTURE_ICON: Record<HelpPicture["id"], LucideIcon> = { stuck: CircleHelp, read: BookOpen, computer: MonitorX, finished: CircleCheck };

interface Props {
  tier: StudentTier;
  helpRequests: HelpRequestRow[];
  /** R2-9: a request is already open in this live session; the button shows that instead of asking again. */
  helpOpen: boolean;
  liveEnrollment: { id: string; sessionTitle: string; workingOn: string | null; exerciseId: string | null } | null;
}

export default function StudentHelpClient({ tier, helpRequests, helpOpen, liveEnrollment }: Props) {
  const young = tier === "tier1";
  const [message, setMessage] = useState("");
  const [picture, setPicture] = useState<HelpPicture["id"] | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [requests, setRequests] = useState(helpRequests);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [open, setOpen] = useState(helpOpen);

  async function submit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (!liveEnrollment) return;
    setSubmitting(true);
    setError("");
    setSuccess("");
    const helpText = young ? HELP_PICTURES.find((p) => p.id === picture)?.message : message.trim() || undefined;
    try {
      const res = await fetch("/api/v1/help-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionEnrollmentId: liveEnrollment.id, helpText, exerciseId: liveEnrollment.exerciseId ?? undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; data?: { id: string; message: string | null; status: HelpRequestStatus; sessionId: string } };
      if (res.ok && data.data) {
        const created = data.data;
        setRequests((prev) => [
          {
            id: created.id,
            message: created.message,
            status: created.status,
            responseText: null,
            whenText: "Just now",
            session: { id: created.sessionId, title: liveEnrollment.sessionTitle },
            exercise: null,
          },
          ...prev,
        ]);
        setMessage("");
        setPicture(null);
        setSuccess("Your tutor has been told you need help.");
        setOpen(true);
      } else if (data.code === HELP_ALREADY_OPEN) {
        // R2-9: a second tap is not an error; the button says the tutor knows.
        setOpen(true);
      } else {
        setError(data.error || "That didn't work. Please try again, or put your hand up.");
      }
    } catch {
      setError("No connection. Please put your hand up so your tutor sees you.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <FormPage
      audience={young ? "young" : "student"}
      title="Request Help"
      description={young ? "Tap the big button. Your tutor will come to you." : "Your tutor will come and help as soon as they can."}
    >
      <FormSection title="New Help Request" description={liveEnrollment ? `Live now: ${liveEnrollment.sessionTitle}` : undefined}>
        {error && <Banner tone="danger">{error}</Banner>}
        {success && <Banner tone="success">{success}</Banner>}

        {!liveEnrollment ? (
          <p className="font-read text-[17px] text-ink-2 dark:text-gray-300">
            You can ask for help here during a live session. Join your session and come back, or ask your tutor directly.
          </p>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-5">
            {young ? (
              <div role="group" aria-labelledby="help-pictures" className="flex flex-col gap-3">
                <p id="help-pictures" className="font-read text-xl text-ink dark:text-white">
                  Tap a picture <span className="text-ink-2 dark:text-gray-300">(you don&apos;t have to)</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {HELP_PICTURES.map((p) => {
                    const Icon = PICTURE_ICON[p.id];
                    const on = picture === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setPicture(on ? null : p.id)}
                        className={`flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-card-young border-[3px] px-3 py-4 font-read text-lg font-bold transition-colors duration-150 ${
                          on
                            ? "border-role-student bg-[#F0F9F8] text-[#0E4F56] dark:border-teal-400 dark:bg-teal-900/40 dark:text-teal-100"
                            : "border-[#E2E8E6] bg-white text-ink hover:border-[#D9D4CA] dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                        }`}
                      >
                        <Icon className="h-10 w-10" aria-hidden="true" />
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {liveEnrollment.workingOn && (
                  <p className="rounded-xl bg-subtle px-4 py-3 text-[15px] text-ink-2 dark:bg-gray-700 dark:text-gray-200">
                    You&apos;re working on: <strong className="font-semibold text-ink dark:text-white">{liveEnrollment.workingOn}</strong>
                    {liveEnrollment.exerciseId && <span className="block text-[13px]">Your tutor will see which exercise it is.</span>}
                  </p>
                )}
                <div className="young-hide flex flex-col gap-1.5">
                  <label htmlFor="help-message" className={labelClass}>
                    What do you need help with? (optional)
                  </label>
                  <textarea id="help-message" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={300} className={`${inputClass} font-read`} />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting || open}
              data-primary
              className={`inline-flex items-center justify-center gap-2.5 rounded-2xl bg-[#C2362B] px-6 font-semibold text-white transition-colors duration-150 hover:bg-[#A82E24] disabled:opacity-60 ${
                young ? "min-h-[88px] w-full text-2xl" : "min-h-[56px] self-start text-lg"
              }`}
            >
              <Hand className={young ? "h-8 w-8" : "h-5 w-5"} aria-hidden="true" />
              {open ? helpOpenText(tier) : submitting ? "Asking…" : "I need help"}
            </button>
          </form>
        )}
      </FormSection>

      {requests.length === 0 ? (
        <p className="text-center font-read text-[17px] text-ink-2 dark:text-gray-300">No help requests yet.</p>
      ) : (
        <HelpRequestRows requests={requests} />
      )}
    </FormPage>
  );
}
