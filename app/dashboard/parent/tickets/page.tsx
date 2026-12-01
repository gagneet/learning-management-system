import TicketListPage from "@/components/tickets/TicketListPage";
import type { SearchParams } from "@/lib/list-params";

export default async function ParentTicketsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <TicketListPage basePath="/dashboard/parent/tickets" allowedRoles={["PARENT"]} searchParams={await searchParams} />;
}
