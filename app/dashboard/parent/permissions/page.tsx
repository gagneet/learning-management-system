// @featuretrace:tutoring-consent — Parent's permissions page: current consent per child, changed with ConsentSettings.
// Layer: frontend
// Data flow: auth() (PARENT) → children + active GuardianConsent rows → ConsentSettings
// Related: components/tutoring/ConsentSettings.tsx
//          lib/tutoring/consent.ts
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Header from "@/components/Header";
import ConsentSettings from "@/components/tutoring/ConsentSettings";
import { CONSENT_POLICY_VERSION } from "@/lib/tutoring/consent";

export default async function ParentPermissionsPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "PARENT") redirect("/dashboard");

  const children = await prisma.user.findMany({
    where: { parentId: user.id, role: "STUDENT" },
    select: {
      id: true,
      name: true,
      consentsAsStudent: {
        where: { granted: true, withdrawnAt: null, policyVersion: CONSENT_POLICY_VERSION },
        select: { kind: true },
      },
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 dark:bg-gray-900">
      <Header
        user={{ name: user.name ?? "", email: user.email ?? "", role: user.role }}
        title="Permissions"
        breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Permissions" }]}
      />
      <main id="main-content" className="container mx-auto max-w-3xl flex-1 space-y-6 px-4 py-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Permissions</h1>
          <p className="mt-1 text-gray-700 dark:text-gray-300">
            Choose what the centre may do for each of your children. You can change these at any time; a change applies
            from the next session or photo.
          </p>
        </div>
        {children.length === 0 ? (
          <p className="text-gray-700 dark:text-gray-300">No children are linked to your account.</p>
        ) : (
          <ConsentSettings
            students={children.map((c) => ({
              id: c.id,
              name: c.name ?? "Your child",
              consents: {
                RECORDING: c.consentsAsStudent.some((k) => k.kind === "RECORDING"),
                WORK_PHOTOS: c.consentsAsStudent.some((k) => k.kind === "WORK_PHOTOS"),
              },
            }))}
          />
        )}
      </main>
    </div>
  );
}
