// @featuretrace:help-queue — Tutor help queue (template D): open requests, longest wait first, the top one shown on the right.
// Layer: frontend
// Related: components/help/HelpQueue.tsx
import HelpQueue from "@/components/help/HelpQueue";
import type { SearchParams } from "@/lib/list-params";

export default async function TutorHelpInboxPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return <HelpQueue basePath="/dashboard/tutor/help" allowedRoles={["TEACHER"]} searchParams={await searchParams} />;
}
