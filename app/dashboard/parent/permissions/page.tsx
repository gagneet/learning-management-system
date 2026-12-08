// @featuretrace:tutoring-consent — Parent's permissions page (template F): the selected child's consents, changed with ConsentSettings.
// Layer: frontend
// Data flow: auth() (PARENT) → children → selectedChild(al_child cookie) → active GuardianConsent rows → ConsentSettings
// Related: components/tutoring/ConsentSettings.tsx
//          lib/tutoring/consent.ts
//          lib/parent-child.ts
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import ConsentSettings from "@/components/tutoring/ConsentSettings";
import { CONSENT_POLICY_VERSION } from "@/lib/tutoring/consent";
import { CHILD_COOKIE, selectedChild } from "@/lib/parent-child";
import { FormPage } from "@/components/templates";
import { centreTimezone } from "@/lib/academic/route-helpers";

export default async function ParentPermissionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const [children, jar, timeZone] = await Promise.all([
    prisma.user.findMany({
      where: { parentId: user.id, role: "STUDENT" },
      select: {
        id: true,
        name: true,
        // Every choice under the current policy, newest first: the first row per kind is the one in force.
        consentsAsStudent: {
          where: { policyVersion: CONSENT_POLICY_VERSION },
          select: { kind: true, granted: true, withdrawnAt: true, recordedAt: true },
          orderBy: { recordedAt: "desc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    cookies(),
    centreTimezone(user.centerId),
  ]);
  const child = selectedChild(children.map((c) => ({ ...c, name: c.name ?? "Your child" })), jar.get(CHILD_COOKIE)?.value);

  const description = child
    ? `Choose what the centre may do for ${child.name}. You can change these at any time; a change applies from the next session or photo.`
    : undefined;

  return (
    <FormPage audience="student" eyebrow={child?.name} title="Permissions" description={description}>
      {!child ? (
        <p className="text-ink-2 dark:text-gray-300">No children are linked to your account.</p>
      ) : (
        <ConsentSettings
          timeZone={timeZone}
          students={[
            {
              id: child.id,
              name: child.name,
              consents: {
                RECORDING: child.consentsAsStudent.some((k) => k.kind === "RECORDING" && k.granted && !k.withdrawnAt),
                WORK_PHOTOS: child.consentsAsStudent.some((k) => k.kind === "WORK_PHOTOS" && k.granted && !k.withdrawnAt),
              },
              since: Object.fromEntries(
                (["RECORDING", "WORK_PHOTOS"] as const).flatMap((kind) => {
                  const latest = child.consentsAsStudent.find((k) => k.kind === kind);
                  if (!latest) return [];
                  const at = latest.withdrawnAt && latest.withdrawnAt > latest.recordedAt ? latest.withdrawnAt : latest.recordedAt;
                  return [[kind, at.toISOString()]];
                }),
              ),
            },
          ]}
        />
      )}
    </FormPage>
  );
}
