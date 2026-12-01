import TicketListPage, { type TicketFilters } from "@/components/tickets/TicketListPage";

export default async function TutorTicketsPage({ searchParams }: { searchParams: Promise<TicketFilters> }) {
  return <TicketListPage basePath="/dashboard/tutor/tickets" allowedRoles={["TEACHER"]} filters={await searchParams} />;
}
