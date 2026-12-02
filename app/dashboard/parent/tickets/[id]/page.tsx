import TicketDetailPage from "@/components/tickets/TicketDetailPage";

export default async function ParentTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TicketDetailPage id={id} basePath="/dashboard/parent/tickets" allowedRoles={["PARENT"]} audience="student" />;
}
