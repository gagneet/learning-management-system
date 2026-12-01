import TicketDetailPage from "@/components/tickets/TicketDetailPage";

export default async function TutorTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TicketDetailPage id={id} basePath="/dashboard/tutor/tickets" allowedRoles={["TEACHER"]} />;
}
