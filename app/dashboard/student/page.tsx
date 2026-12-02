// @featuretrace:student-home — /dashboard/student: one home per age tier (5–8, 9–13, 14+), picked on the server from date of birth.
// Layer: frontend
// Data flow: auth() → loadStudentHome (own data, centre zone) → view.tier → YoungHome | MiddleHome | TeenHome
// Related: lib/student-home-data.ts
//          lib/student-band.ts (studentTier)
//          components/student-home/YoungHome.tsx
//          components/student-home/MiddleHome.tsx
//          components/student-home/TeenHome.tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { loadStudentHome } from "@/lib/student-home-data";
import YoungHome from "@/components/student-home/YoungHome";
import MiddleHome from "@/components/student-home/MiddleHome";
import TeenHome from "@/components/student-home/TeenHome";

export default async function StudentDashboardPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "STUDENT") redirect("/dashboard");

  const view = await loadStudentHome(user);
  if (view.tier === "tier1") return <YoungHome view={view} />;
  if (view.tier === "tier2") return <MiddleHome view={view} />;
  return <TeenHome view={view} />;
}
