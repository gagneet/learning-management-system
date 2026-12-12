// @featuretrace:people — R2-5a: "Add family" page: the parent first, then their children on the family's page.
// Layer: frontend
// Data flow: session (centre admin / supervisor) → NewFamilyForm → POST /api/v1/families (centre-scoped)
// Related: app/admin/users/PeopleForms.tsx, app/admin/users/[id]/page.tsx
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/lib/auth";
import { centreTimezone } from "@/lib/academic/route-helpers";
import { dayKeyInZone } from "@/lib/academic/timezone";
import { FAMILY_MANAGERS } from "@/lib/people";
import { FormPage, FormSection } from "@/components/templates";
import { NewFamilyForm } from "../../PeopleForms";

export default async function NewFamilyPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (!FAMILY_MANAGERS.includes(session.user.role as Role)) redirect("/dashboard");
  const todayKey = dayKeyInZone(new Date(), await centreTimezone(session.user.centerId));
  return (
    <FormPage eyebrow={session.user.centerName} title="Add family" description="Start with the parent or carer. You add their children on the next page.">
      <FormSection title="Parent or carer">
        <NewFamilyForm todayKey={todayKey} />
      </FormSection>
    </FormPage>
  );
}
