import TicketDetailPage from "@/components/tickets/TicketDetailPage";

export default async function SupervisorTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TicketDetailPage id={id} basePath="/dashboard/supervisor/tickets" allowedRoles={["SUPER_ADMIN", "CENTER_ADMIN", "CENTER_SUPERVISOR", "FINANCE_ADMIN"]} />;
}
