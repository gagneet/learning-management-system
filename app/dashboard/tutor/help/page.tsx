// @featuretrace:help-inbox — Tutor route for the shared help inbox.
// Layer: frontend
// Related: components/help/HelpRequestList.tsx
import HelpRequestList from "@/components/help/HelpRequestList";
import type { SearchParams } from "@/lib/list-params";

export default async function TutorHelpInboxPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <HelpRequestList basePath="/dashboard/tutor/help" allowedRoles={["TEACHER"]} searchParams={await searchParams} />;
}
