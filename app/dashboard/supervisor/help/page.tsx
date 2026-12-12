// @featuretrace:help-queue — Supervisor route for the one help queue (AUD-simplify-8): every request in the centre, with the KPI tiles.
// Layer: frontend
// Data flow: searchParams → HelpQueue (leader roles, centre-scoped)
// Related: components/help/HelpQueue.tsx
import HelpQueue from "@/components/help/HelpQueue";
import type { SearchParams } from "@/lib/list-params";

export default async function SupervisorHelpQueuePage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <HelpQueue basePath="/dashboard/supervisor/help" allowedRoles={["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]} searchParams={await searchParams} />;
}
