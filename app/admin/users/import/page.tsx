// @featuretrace:people — R2-5c: "Import families": the CSV template, then a dry run with a result per row, then apply; new parents invited after.
// Layer: frontend
// Data flow: session (centre admin / supervisor) → ImportForm → POST /api/v1/people/import → POST /api/v1/people/[id]/invite (centre-scoped)
// Related: app/admin/users/PeopleForms.tsx, lib/people-import.ts, app/api/v1/people/import/route.ts
import Link from "next/link";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { FAMILY_MANAGERS } from "@/lib/people";
import { IMPORT_COLUMNS, IMPORT_MAX_ROWS, IMPORT_TEMPLATE } from "@/lib/people-import";
import { FormPage, FormSection, secondaryButton } from "@/components/templates";
import { ImportForm } from "../PeopleForms";

const link = "font-medium text-[var(--role-ink,#0E6E78)] underline-offset-4 hover:underline dark:text-blue-300";

export default async function ImportFamiliesPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!FAMILY_MANAGERS.includes(session.user.role as Role)) redirect("/dashboard");
  return (
    <FormPage
      eyebrow={<Link href="/admin/users" className={link}>Users</Link>}
      title="Import families"
      description={`One row per student, with the family's columns repeated for each child. Up to ${IMPORT_MAX_ROWS} rows. A student or parent whose email is already in ${session.user.centerName} is updated or reused; nobody in another centre is touched.`}
    >
      <FormSection title="1. Get the template" as="section" description={`Columns: ${IMPORT_COLUMNS.join(", ")}. Dates as YYYY-MM-DD; school year F or 1 to 12 (optional), as it is this year; parent phone optional.`}>
        <div>
          <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(IMPORT_TEMPLATE)}`} download="families-template.csv" className={secondaryButton}>
            Download the template (CSV)
          </a>
        </div>
      </FormSection>
      <FormSection title="2. Check, then apply" as="section" description="Check shows what each row will do and saves nothing. Apply saves every row at once, and only when no row has a problem. Invitations aren't sent until you choose to.">
        <ImportForm />
      </FormSection>
    </FormPage>
  );
}
