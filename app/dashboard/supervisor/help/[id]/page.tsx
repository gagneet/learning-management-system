// @featuretrace:help-request — Supervisor route for the shared help-request detail page.
// Layer: frontend
// Related: components/help/HelpRequestDetailPage.tsx
import HelpRequestDetailPage from "@/components/help/HelpRequestDetailPage";

export default async function SupervisorHelpRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HelpRequestDetailPage id={id} allowedRoles={["CENTER_ADMIN", "CENTER_SUPERVISOR", "SUPER_ADMIN"]} />;
}
