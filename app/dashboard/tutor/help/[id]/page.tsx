// @featuretrace:help-queue — One help request: the same tutor queue with this item selected (template D).
// Layer: frontend
// Related: components/help/HelpQueue.tsx
import HelpQueue from "@/components/help/HelpQueue";
import type { SearchParams } from "@/lib/list-params";

export default async function TutorHelpRequestPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SearchParams> }) {
  const { id } = await params;
  return <HelpQueue basePath="/dashboard/tutor/help" allowedRoles={["TEACHER"]} searchParams={await searchParams} selectedId={id} />;
}
