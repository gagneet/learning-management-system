// @featuretrace:lesson-plans — LP-15: a tutor's own lesson suggestions in their centre, with status and the leader's reason.
// Layer: frontend
// Data flow: auth() (tutor) → ApprovalRequest LESSON_SUGGESTION (requestedById = the tutor, centreId from the session) → list (centre-scoped)
// Related: lib/curriculum/lesson-suggestions.ts
//          app/dashboard/tutor/lessons/[lessonId]/suggest/page.tsx
// Tests: tests/api/lesson-suggestion-follow-ups.test.ts
import { redirect } from "next/navigation";
import type { ApprovalStatus } from "@prisma/client";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { formatInZone } from "@/lib/academic/timezone";
import { canDecideSuggestion, SUGGESTERS } from "@/lib/curriculum/lesson-suggestions";
import { badge, card } from "@/components/tickets/ticketUi";

const STATUS: Record<ApprovalStatus, { word: string; tone: string }> = {
  PENDING: { word: "Waiting", tone: "bg-[#FCF5DD] text-[#6B4E05] dark:bg-amber-950/60 dark:text-amber-200" },
  APPROVED: { word: "Accepted", tone: "bg-[#E9F5EE] text-[#1F5C39] dark:bg-green-950/60 dark:text-green-200" },
  REJECTED: { word: "Declined", tone: "bg-[#FDECEA] text-[#9B2A20] dark:bg-red-950/60 dark:text-red-200" },
  EXPIRED: { word: "Expired", tone: "bg-subtle text-ink-2 dark:bg-gray-700 dark:text-gray-200" },
};

const text = (meta: unknown, key: string): string | null => {
  const v = meta && typeof meta === "object" ? (meta as Record<string, unknown>)[key] : null;
  return typeof v === "string" && v ? v : null;
};

export default async function MySuggestionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.centerId && canDecideSuggestion(session, user.centerId)) redirect("/dashboard/supervisor/governance/approvals?type=LESSON_SUGGESTION");
  if (!SUGGESTERS.has(user.role) || !user.centerId) redirect("/dashboard");

  const [timeZone, rows] = await Promise.all([
    centreTimezone(user.centerId),
    // ponytail: newest 100, no pager; add list-params paging if a tutor ever sends more.
    prisma.approvalRequest.findMany({
      where: { type: "LESSON_SUGGESTION", requestedById: user.id, centreId: user.centerId },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);
  const now = new Date();

  return (
    <main id="main-content" className="scroll-mt-20 container mx-auto flex max-w-3xl flex-col gap-4 px-4 py-8">
      <header>
        <h1 className="text-xl font-semibold text-ink dark:text-white">My suggestions</h1>
        <p className="text-sm text-ink-2 dark:text-gray-300">Changes you suggested to lessons, and what your supervisor or centre admin decided.</p>
      </header>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-2 dark:text-gray-300">No suggestions yet. Open a lesson&apos;s Plan and choose Suggest a change.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((r) => {
            const status = r.status === "PENDING" && r.expiresAt < now ? "EXPIRED" : r.status;
            const s = STATUS[status];
            const lesson = text(r.metadata, "lessonTitle") ?? "A lesson";
            const title = text(r.metadata, "title");
            const note = text(r.metadata, "note");
            return (
              <li key={r.id} id={r.id} className={`${card} flex scroll-mt-20 flex-col gap-1.5 p-4 text-sm`}>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="flex-1 font-semibold text-ink dark:text-white">{lesson}</h2>
                  <span className={`${badge} ${s.tone}`}>{s.word}</span>
                </div>
                <p className="font-mono text-xs text-ink-3 dark:text-gray-400">Sent {formatInZone(r.createdAt, timeZone, "stamp")}</p>
                {title && title !== lesson && <p className="text-ink-2 dark:text-gray-300">New title: {title}</p>}
                {note && <p className="text-ink-2 dark:text-gray-300">Your note: {note}</p>}
                {r.status !== "PENDING" && (
                  <p className="text-ink dark:text-gray-100">
                    {s.word} by {r.approvedByName ?? "your centre"}
                    {r.approvedAt && ` on ${formatInZone(r.approvedAt, timeZone, "stamp")}`}
                    {r.comment ? <>: <q>{r.comment}</q></> : "."}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
