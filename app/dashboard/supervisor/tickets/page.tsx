import TicketListPage from "@/components/tickets/TicketListPage";
import type { SearchParams } from "@/lib/list-params";

export default async function SupervisorTicketsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <TicketListPage basePath="/dashboard/supervisor/tickets" allowedRoles={["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN"]} searchParams={await searchParams} />;
}
