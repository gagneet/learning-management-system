// @featuretrace:area-guards — /dashboard/parent: sign-in and the area's roles are checked here, before the loading screen streams.
// Layer: router
// Data flow: auth() → guardArea("parent") → redirect /login · /dashboard, or the page (global)
// Related: lib/area-guard.ts, app/dashboard/parent/loading.tsx
import type { ReactNode } from "react";
import { guardArea } from "@/lib/area-guard";

export default async function ParentAreaLayout({ children }: { children: ReactNode }) {
  await guardArea("parent");
  return children;
}
