import TicketListPage from "@/components/tickets/TicketListPage";
import type { SearchParams } from "@/lib/list-params";

export default async function TutorTicketsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <TicketListPage basePath="/dashboard/tutor/tickets" allowedRoles={["TEACHER"]} searchParams={await searchParams} />;
}
