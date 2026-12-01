import TicketListPage, { type TicketFilters } from "@/components/tickets/TicketListPage";

export default async function ParentTicketsPage({ searchParams }: { searchParams: Promise<TicketFilters> }) {
  return <TicketListPage basePath="/dashboard/parent/tickets" allowedRoles={["PARENT"]} filters={await searchParams} />;
}
