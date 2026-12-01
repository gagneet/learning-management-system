import TicketListPage, { type TicketFilters } from "@/components/tickets/TicketListPage";

export default async function SupervisorTicketsPage({ searchParams }: { searchParams: Promise<TicketFilters> }) {
  return <TicketListPage basePath="/dashboard/supervisor/tickets" allowedRoles={["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN"]} filters={await searchParams} />;
}
