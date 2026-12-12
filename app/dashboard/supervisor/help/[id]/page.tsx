// @featuretrace:help-queue — One help request for centre leaders: the same queue with this item selected (template D, AUD-simplify-8).
// Layer: frontend
// Data flow: params.id → HelpQueue (leader roles, centre-scoped; another centre's or a gone id → the list with ?gone=1)
// Related: components/help/HelpQueue.tsx
import HelpQueue from "@/components/help/HelpQueue";
import type { SearchParams } from "@/lib/list-params";

export default async function SupervisorHelpRequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const { id } = await params;
  return (
    <HelpQueue basePath="/dashboard/supervisor/help" allowedRoles={["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]} searchParams={await searchParams} selectedId={id} />
  );
}
