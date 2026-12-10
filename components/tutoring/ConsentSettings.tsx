"use client";
// @featuretrace:tutoring-consent — Parent switches for a child: session recordings and photos of written work, each saying plainly
// what it shares, who sees it and what happens when it is off (OAIC children's privacy code: plain, specific consent).
// Layer: frontend
// Data flow: switch → POST /api/v1/consents {studentId, kind, granted} → router.refresh
// Related: app/api/v1/consents/route.ts
//          app/dashboard/parent/permissions/page.tsx
// @featuretrace:centre-time — "Allowed since" on the centre's calendar (timeZone prop from the permissions page).
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ConsentKind } from "@prisma/client";
import { Camera, Video } from "lucide-react";
import { CONSENT_KINDS, CONSENT_TEXT } from "@/lib/tutoring/consent";
import { Banner } from "@/components/ui/Banner";
import { formatInZone } from "@/lib/academic/timezone";

export interface ChildConsents {
  id: string;
  name: string;
  consents: Record<ConsentKind, boolean>;
  /** When the current choice was made (ISO), if the parent has chosen. */
  since?: Partial<Record<ConsentKind, string>>;
}

/** The plain facts next to each switch; they restate how the app enforces the choice (video/create, paper-work routes). */
const PLAIN: Record<ConsentKind, { Icon: typeof Video; shares: string; seenBy: string; ifOff: string }> = {
  RECORDING: {
    Icon: Video,
    shares: "Video and sound of online sessions your child is in.",
    seenBy: "Your family and centre staff.",
    ifOff: "Online sessions with your child in them are not recorded.",
  },
  WORK_PHOTOS: {
    Icon: Camera,
    shares: "Photos of your child's paper worksheets.",
    seenBy: "Your family and centre staff.",
    ifOff: "Tutors mark paper work by hand and keep no photo of it.",
  },
};

/** `timeZone`: the centre's (centreTimezone()), so "since" is the centre's calendar day. */
export default function ConsentSettings({ students, timeZone }: { students: ChildConsents[]; timeZone: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function set(studentId: string, kind: ConsentKind, granted: boolean): Promise<void> {
    setBusy(`${studentId}-${kind}`);
    setError(null);
    const res = await fetch("/api/v1/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, kind, granted }),
    });
    setBusy(null);
    if (!res.ok) {
      setError(((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save that. Please try again.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      {error && <Banner tone="danger">{error}</Banner>}
      {students.map((c) =>
        CONSENT_KINDS.map((kind) => {
          const on = c.consents[kind];
          const { Icon, shares, seenBy, ifOff } = PLAIN[kind];
          const since = c.since?.[kind];
          const saving = busy === `${c.id}-${kind}`;
          return (
            <section key={`${c.id}-${kind}`} aria-labelledby={`perm-${c.id}-${kind}`} className="flex flex-col gap-4 rounded-card-student border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800">
              <div className="flex flex-wrap items-start gap-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--role-pill,#F3F1EC)] text-[var(--role-ink,#1C2430)] dark:bg-gray-700 dark:text-white" aria-hidden="true">
                  <Icon className="h-5 w-5" />
                </span>
                {/* Review 3: a 15rem basis wraps the switch under the words on a phone instead of squeezing them. */}
                <div className="min-w-0 flex-1 basis-60">
                  <h2 id={`perm-${c.id}-${kind}`} className="text-base font-semibold text-ink dark:text-white">{CONSENT_TEXT[kind].title}</h2>
                  <p className="mt-1 max-w-prose font-read text-sm text-ink-2 dark:text-gray-300">{CONSENT_TEXT[kind].body}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${CONSENT_TEXT[kind].title} for ${c.name}`}
                  disabled={busy !== null}
                  onClick={() => set(c.id, kind, !on)}
                  className="inline-flex min-h-11 items-center gap-3 rounded-full px-1 text-sm font-semibold text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--role,#0E7C86)] disabled:opacity-60 dark:text-white"
                >
                  <span
                    aria-hidden="true"
                    className={`relative inline-block h-7 w-12 rounded-full transition-colors duration-150 ${on ? "bg-[#2E7D4F]" : "bg-[#8A8F98] dark:bg-gray-600"}`}
                  >
                    <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-sm transition-[left] duration-150 ${on ? "left-[22px]" : "left-0.5"}`} />
                  </span>
                  <span className="min-w-[6.5rem] text-left">{saving ? "Saving…" : on ? "Allowed" : "Not allowed"}</span>
                </button>
              </div>
              <dl className="grid gap-3 rounded-xl bg-paper px-4 py-3 text-[13px] sm:grid-cols-3 dark:bg-gray-900">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">What it shares</dt>
                  <dd className="mt-0.5 text-ink dark:text-gray-100">{shares}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">Who can see it</dt>
                  <dd className="mt-0.5 text-ink dark:text-gray-100">{seenBy}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.06em] text-ink-3 dark:text-gray-400">If you say no</dt>
                  <dd className="mt-0.5 text-ink dark:text-gray-100">{ifOff}</dd>
                </div>
              </dl>
              {since && (
                <p className="text-xs text-ink-3 dark:text-gray-400">
                  {on ? "Allowed" : "Not allowed"} since {formatInZone(since, timeZone, "date")}
                </p>
              )}
            </section>
          );
        }),
      )}
    </div>
  );
}
