"use server";
// @featuretrace:marketing-site — Book a demo form's server action: the client IP from the proxy header, then submitEnquiry.
// Layer: router
// Data flow: /contact EnquiryForm → sendEnquiry → submitEnquiry (lib/marketing/enquiry.ts) → Enquiry (global)
// Related: app/contact/EnquiryForm.tsx, lib/marketing/enquiry.ts, lib/request-ip.ts
// Tests: tests/api/enquiry.test.ts, tests/api/enquiry-form.test.ts
import { headers } from "next/headers";
import { clientIp } from "@/lib/request-ip";
import { submitEnquiry, type EnquiryResult } from "@/lib/marketing/enquiry";

export type EnquiryState = EnquiryResult | { status: "idle" };

export async function sendEnquiry(_prev: EnquiryState, form: FormData): Promise<EnquiryState> {
  return submitEnquiry(form, clientIp({ headers: await headers() }));
}
