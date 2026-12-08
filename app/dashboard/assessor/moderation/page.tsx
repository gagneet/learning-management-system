// @featuretrace:assessor-moderation — Moderation (template D): marks sent to a second marker; the list | the first mark | what to do next.
// Layer: router
// Data flow: auth() → MARK_MODERATE → loadModeration (centre-scoped WorkMark moderation=true) → rubricScores → QueueLayout (?id= selects)
// Related: lib/marking/load.ts, lib/marking/moderation.ts, app/dashboard/assessor/AssessorQueue.tsx (drafts open there to change and release)
// Shows the first mark only: a second, independent score needs a second-mark record the data model doesn't have yet.
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { loadModeration } from "@/lib/marking/load";
import { rubricScores } from "@/lib/marking/moderation";
import { ageLabel } from "@/lib/marking/queue";
import { QueueLayout, queueRowClass, primaryButton } from "@/components/templates";
import { Chip } from "@/components/ui/Chip";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";

const KIND: Record<string, string> = { PAPER: "Paper", HOMEWORK: "Homework", LESSON: "Level lesson", PROMOTION: "Promotion test" };

export default async function ModerationPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARK_MODERATE)) redirect("/dashboard/assessor");
  const { id } = await searchParams;

  const [rows, timeZone] = await Promise.all([loadModeration(session.user.centerId), centreTimezone(session.user.centerId)]);
  const when = (d: Date | null) => formatInZone(d, timeZone, "dateTime");
  const current = rows.find((r) => r.id === id) ?? rows[0] ?? null;
  const drafts = rows.filter((r) => r.status === "DRAFT").length;
  const scores = current ? rubricScores(current.rubric) : [];

  return (
    <QueueLayout
      listLabel="Marks for moderation"
      header={
        <div className="flex flex-wrap items-center gap-5">
          <h1 className="flex-1 text-[22px] font-semibold text-ink dark:text-white">Moderation</h1>
          <dl className="flex gap-7 text-[13px] text-ink-2 dark:text-gray-300">
            {([
              [rows.length, "sent for moderation"],
              [drafts, "not yet released"],
            ] as const).map(([v, l]) => (
              <div key={l} className="flex flex-col-reverse">
                <dt>{l}</dt>
                <dd className="text-xl font-semibold text-ink dark:text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      }
      list={
        rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-ink-2 dark:text-gray-300">Nothing sent for moderation. Markers tick &ldquo;Send to moderation&rdquo; in the marking queue.</p>
        ) : (
          <ul>
            {rows.map((r) => {
              const on = r.id === current?.id;
              return (
                <li key={r.id}>
                  <Link href={`/dashboard/assessor/moderation?id=${r.id}`} aria-current={on ? "true" : undefined} className={queueRowClass(on)}>
                    <span className="flex w-full items-center gap-2">
                      <strong className="flex-1 text-sm font-semibold text-ink dark:text-white">{r.studentName}</strong>
                      <span className="font-mono text-[11px] text-ink-3 dark:text-gray-400">{ageLabel(r.updatedAt)}</span>
                    </span>
                    <span className="text-[13px] text-ink-2 dark:text-gray-300">{r.title}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <Chip>{KIND[r.kind]}</Chip>
                      <span className="text-ink-3 dark:text-gray-400">Marked by {r.markerName}</span>
                      <span className={r.status === "DRAFT" ? "font-semibold text-[#8E3168] dark:text-fuchsia-300" : "text-ink-2 dark:text-gray-300"}>{r.status === "DRAFT" ? "Draft" : "Released"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )
      }
      preview={
        current ? (
          <>
            <div>
              <h2 className="text-lg font-semibold text-ink dark:text-white">
                {current.studentName} · {current.title}
              </h2>
              <p className="text-[13px] text-ink-2 dark:text-gray-300">
                {KIND[current.kind]} · handed in {when(current.submittedAt)} · first mark by {current.markerName}
              </p>
            </div>
            <section aria-labelledby="first-mark" className="flex flex-col gap-3 rounded-card border border-line bg-white px-5 py-4 dark:border-gray-700 dark:bg-gray-800">
              <div className="flex items-center">
                <h3 id="first-mark" className="flex-1 text-base font-semibold text-ink dark:text-white">
                  First mark
                </h3>
                {current.total !== null && current.maxTotal !== null && (
                  <span className="font-mono text-sm font-medium text-ink dark:text-white">
                    {current.total} / {current.maxTotal}
                  </span>
                )}
              </div>
              {scores.length === 0 ? (
                <p className="text-sm text-ink-2 dark:text-gray-300">No rubric scores recorded.</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {scores.map((c) => (
                    <li key={c.criterion} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-medium text-ink dark:text-white">{c.criterion}</span>
                      <span className="font-mono text-xs text-ink-2 dark:text-gray-300">{c.score === null ? "not scored" : `${c.score} of ${c.max}`}</span>
                      <span className="col-span-2 flex gap-1" aria-hidden="true">
                        {Array.from({ length: c.max }, (_, i) => (
                          <span key={i} className={`h-1.5 flex-1 rounded-full ${c.score !== null && i < c.score ? "bg-role-assessor" : "bg-subtle dark:bg-gray-700"}`} />
                        ))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="border-t border-line-soft pt-3 dark:border-gray-700">
                <p className="text-[13px] font-medium text-ink-2 dark:text-gray-300">Feedback to student</p>
                <p className="mt-1 whitespace-pre-line font-read text-sm text-ink dark:text-gray-100">{current.feedback || "No feedback written yet."}</p>
              </div>
            </section>
          </>
        ) : (
          <div className="hidden lg:block" />
        )
      }
      panel={
        current ? (
          <>
            <h2 className="text-base font-semibold text-ink dark:text-white">Second marker</h2>
            {current.status === "DRAFT" ? (
              <>
                <p className="text-sm text-ink-2 dark:text-gray-300">
                  Not released yet. Open it in the marking queue to check the scores against the work, adjust them and release.
                </p>
                <Link href={`/dashboard/assessor?item=${current.itemId}`} className={primaryButton}>
                  Open in marking queue
                </Link>
              </>
            ) : (
              <p className="text-sm text-ink-2 dark:text-gray-300">
                Released on {when(current.releasedAt)}; the family can see this mark. If you disagree, talk to {current.markerName}.
              </p>
            )}
          </>
        ) : undefined
      }
    />
  );
}
