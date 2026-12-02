// @featuretrace:tutor-my-day — The tutor's My Day, rendered at /dashboard/tutor/my-day and (merged) at the tutor Home /dashboard/tutor.
// Layer: router
// Data flow: auth() (TEACHER) → getTutorMyDayData(user, centre) → MyDayClient (centre-scoped)
// Related: lib/academic/tutor-actions.ts
//          app/dashboard/tutor/my-day/MyDayClient.tsx
//          app/dashboard/tutor/page.tsx
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getTutorMyDayData } from "@/lib/academic/tutor-actions";
import { MyDayClient } from "./MyDayClient";

export default async function MyDayPage() {
  const session = await auth();
  if (!session) redirect("/login");
  const { user } = session;
  if (user.role !== "TEACHER") redirect("/dashboard");

  // ⚡ Bolt Optimization: read the database directly instead of fetching our own API.
  const initialData = user.centerId
    ? await getTutorMyDayData(user.id, user.centerId).catch((err: unknown) => {
        console.error("Failed to fetch initial My Day data:", err);
        return null;
      })
    : null;
  if (!user.centerId) console.warn("User has no centerId assigned");

  return (
    <main id="main-content" className="flex-1 scroll-mt-20 bg-paper px-4 pb-10 pt-7 dark:bg-gray-900 sm:px-8">
      <MyDayClient initialData={initialData} tutorName={user.name ?? ""} renderedAt={new Date().toISOString()} />
    </main>
  );
}
