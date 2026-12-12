// @featuretrace:area-guards — /dashboard/supervisor: sign-in and the area's roles are checked here, before the loading screen streams.
// Layer: router
// Data flow: auth() → guardArea("supervisor") → redirect /login · /dashboard, or the page (global)
// Related: lib/area-guard.ts, app/dashboard/supervisor/loading.tsx
import type { ReactNode } from "react";
import { guardArea } from "@/lib/area-guard";

export default async function SupervisorAreaLayout({ children }: { children: ReactNode }) {
  await guardArea("supervisor");
  return children;
}
