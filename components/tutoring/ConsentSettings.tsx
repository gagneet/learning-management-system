"use client";
// @featuretrace:tutoring-consent — Parent switches for each child: session recordings and photos of written work.
// Layer: frontend
// Data flow: switch → POST /api/v1/consents {studentId, kind, granted} → router.refresh
// Related: app/api/v1/consents/route.ts
//          app/dashboard/parent/permissions/page.tsx
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ConsentKind } from "@prisma/client";
import { CONSENT_KINDS, CONSENT_TEXT } from "@/lib/tutoring/consent";

export interface ChildConsents {
  id: string;
  name: string;
  consents: Record<ConsentKind, boolean>;
}

export default function ConsentSettings({ students }: { students: ChildConsents[] }) {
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
    <div className="space-y-6">
      {error && <p role="alert" className="text-red-700 dark:text-red-300">{error}</p>}
      {students.map((c) => (
        <section key={c.id} aria-labelledby={`perm-${c.id}`} className="rounded-xl bg-white p-6 shadow dark:bg-gray-800">
          <h2 id={`perm-${c.id}`} className="text-xl font-bold text-gray-900 dark:text-white">{c.name}</h2>
          <ul className="mt-4 divide-y divide-gray-100 dark:divide-gray-700">
            {CONSENT_KINDS.map((kind) => {
              const on = c.consents[kind];
              const label = `${CONSENT_TEXT[kind].title} for ${c.name}`;
              return (
                <li key={kind} className="flex flex-wrap items-start justify-between gap-4 py-4">
                  <div className="max-w-prose">
                    <h3 className="font-semibold text-gray-900 dark:text-white">{CONSENT_TEXT[kind].title}</h3>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{CONSENT_TEXT[kind].body}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={label}
                    disabled={busy !== null}
                    onClick={() => set(c.id, kind, !on)}
                    className={`min-h-[44px] min-w-[120px] rounded-full px-4 py-2 font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 disabled:opacity-50 ${
                      on ? "bg-green-600 text-white hover:bg-green-700" : "bg-gray-200 text-gray-900 hover:bg-gray-300 dark:bg-gray-700 dark:text-white"
                    }`}
                  >
                    {on ? "Allowed" : "Not allowed"}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
