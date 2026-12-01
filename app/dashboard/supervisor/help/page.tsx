// @featuretrace:help-inbox — Supervisor route for the shared help inbox.
// Layer: frontend
// Related: components/help/HelpRequestList.tsx
import HelpRequestList from "@/components/help/HelpRequestList";
import type { SearchParams } from "@/lib/list-params";

export default async function SupervisorHelpInboxPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <HelpRequestList basePath="/dashboard/supervisor/help" allowedRoles={["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]} searchParams={await searchParams} />;
}
