// @featuretrace:assessor-queue — Rubrics library (template B, read-only): each built-in rubric, the subjects that use it, its four 0–4 criteria.
// Layer: router
// Data flow: auth() → MARKING_QUEUE_VIEW → RUBRIC_LIBRARY (lib/marking/rubrics.ts) → cards with criterion tables
// Related: lib/marking/rubrics.ts, app/dashboard/assessor/AssessorQueue.tsx
// Read-only: editing needs a stored (centre) rubric model, which doesn't exist yet.
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { hasPermission, Permissions } from "@/lib/rbac";
import { RUBRIC_LIBRARY, RUBRIC_MAX } from "@/lib/marking/rubrics";
import { DataTable, ListPage, TD, TH } from "@/components/templates";
import { SubjectChip } from "@/components/ui/Chip";

const title = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export default async function RubricsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!hasPermission(session, Permissions.MARKING_QUEUE_VIEW)) redirect("/dashboard");

  return (
    <ListPage
      eyebrow="Marking"
      title="Rubrics"
      description={`The rubric the marking queue uses for each subject. Every criterion is scored 0 to ${RUBRIC_MAX}. These are built in and can't be edited here yet.`}
    >
      <ul className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {RUBRIC_LIBRARY.map((r) => (
          <li key={r.name}>
            <section aria-labelledby={`rubric-${r.name}`} className="flex flex-col gap-3 rounded-card border border-line bg-white px-5 py-5 dark:border-gray-700 dark:bg-gray-800">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={`rubric-${r.name}`} className="flex-1 text-base font-semibold text-ink dark:text-white">
                  {r.name}
                </h2>
                <span className="font-mono text-xs text-ink-2 dark:text-gray-300">
                  out of {r.criteria.length * RUBRIC_MAX}
                </span>
              </div>
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2 dark:text-gray-300">
                Used for
                {r.subjects.map((s) => (
                  <SubjectChip key={s} subject={title(s)} />
                ))}
                {r.name === "General" && <span>and any other subject</span>}
              </p>
              <DataTable caption={`${r.name} rubric criteria`} minWidth={360}>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>Criterion</th>
                    <th scope="col" className={TH}>Looks for</th>
                    <th scope="col" className={`${TH} text-right`}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  {r.criteria.map((c) => (
                    <tr key={c.name}>
                      <th scope="row" className={`${TD} text-left font-medium`}>{c.name}</th>
                      <td className={`${TD} text-ink-2 dark:text-gray-300`}>{c.hint}</td>
                      <td className={`${TD} text-right font-mono text-xs`}>0–{RUBRIC_MAX}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            </section>
          </li>
        ))}
      </ul>
    </ListPage>
  );
}
