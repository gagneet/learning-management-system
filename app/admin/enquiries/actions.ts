"use server";
// @featuretrace:marketing-site — WEB-3: the status change on /admin/enquiries (super admin only, audited).
// Layer: router
// Data flow: status form → updateEnquiryStatus → setEnquiryStatus (lib/marketing/enquiry.ts) → Enquiry + AuditEvent (global)
// Related: app/admin/enquiries/page.tsx
// Tests: tests/api/admin-enquiries.test.ts
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { clientIp } from "@/lib/request-ip";
import { setEnquiryStatus } from "@/lib/marketing/enquiry";

export async function updateEnquiryStatus(form: FormData): Promise<void> {
  const session = await auth();
  if (!session) return;
  const result = await setEnquiryStatus(session.user, String(form.get("id") ?? ""), String(form.get("status") ?? ""), clientIp({ headers: await headers() }));
  if ("error" in result) console.warn(`Enquiry status not changed: ${result.error}`);
  else revalidatePath("/admin/enquiries");
}
