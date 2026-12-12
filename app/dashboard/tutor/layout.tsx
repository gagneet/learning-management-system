// @featuretrace:area-guards — /dashboard/tutor: sign-in and the area's roles are checked here, before the loading screen streams.
// Layer: router
// Data flow: auth() → guardArea("tutor") → redirect /login · /dashboard, or the page (global)
// Related: lib/area-guard.ts, app/dashboard/tutor/loading.tsx
import type { ReactNode } from "react";
import { guardArea } from "@/lib/area-guard";

export default async function TutorAreaLayout({ children }: { children: ReactNode }) {
  await guardArea("tutor");
  return children;
}
