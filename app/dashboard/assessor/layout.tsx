// @featuretrace:area-guards — /dashboard/assessor: sign-in and the area's roles are checked here, before the loading screen streams.
// Layer: router
// Data flow: auth() → guardArea("assessor") → redirect /login · /dashboard, or the page (global)
// Related: lib/area-guard.ts, app/dashboard/assessor/loading.tsx
import type { ReactNode } from "react";
import { guardArea } from "@/lib/area-guard";

export default async function AssessorAreaLayout({ children }: { children: ReactNode }) {
  await guardArea("assessor");
  return children;
}
