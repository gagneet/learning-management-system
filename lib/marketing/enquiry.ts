// @featuretrace:marketing-site — Book a demo / enquiry (WEB-1): server-side validation, honeypot, per-IP limit, store, owner email.
// Layer: service
// Data flow: /contact form → app/contact/actions.ts → submitEnquiry(form, clientIp) → Enquiry (+ sendEmail to ENQUIRY_NOTIFY_TO) (global)
// Related: prisma/schema.prisma (Enquiry), lib/email.ts, lib/request-ip.ts
// Tests: tests/api/enquiry.test.ts, tests/api/admin-enquiries.test.ts (setEnquiryStatus)
// Never looks up users: the reply is the same whether or not the email has an account.
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { yearLabel } from "@/lib/curriculum/terms";
import { auditUpdate } from "@/lib/audit";

/** Enquiries one IP may send per hour. Counted from stored rows, so it holds across every PM2 process. */
export const ENQUIRY_LIMIT = 5;
const WINDOW_MS = 60 * 60 * 1000;
/** The hidden field bots fill in. */
export const HONEYPOT = "website";

export type EnquiryField = "kind" | "name" | "email" | "phone" | "yearLevel" | "location" | "message" | "consent";
export type EnquiryData = Pick<Prisma.EnquiryCreateInput, "kind" | "name" | "email"> & {
  phone: string | null;
  yearLevel: number | null;
  location: string | null;
  message: string | null;
};
export type ParsedEnquiry = { ok: true; data: EnquiryData } | { ok: false; errors: Partial<Record<EnquiryField, string>> };
export type EnquiryResult =
  | { status: "sent" }
  | { status: "invalid"; errors: Partial<Record<EnquiryField, string>> }
  | { status: "limited" }
  | { status: "failed" };

/** One line of text: trimmed, line breaks folded to spaces (nothing reaches an email header with a CR/LF). */
const line = (v: FormDataEntryValue | null): string => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ").trim() : "");
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^[+\d\s()-]{6,20}$/;

export function parseEnquiry(form: FormData): ParsedEnquiry {
  const errors: Partial<Record<EnquiryField, string>> = {};
  const kind = line(form.get("kind"));
  const name = line(form.get("name"));
  const email = line(form.get("email")).toLowerCase();
  const phone = line(form.get("phone"));
  const year = line(form.get("yearLevel"));
  const location = line(form.get("location"));
  const message = typeof form.get("message") === "string" ? String(form.get("message")).trim() : "";

  if (kind !== "PARENT" && kind !== "CENTRE") errors.kind = "Choose parent or carer, or tutoring centre.";
  if (!name) errors.name = "Enter your name.";
  else if (name.length > 100) errors.name = "Keep your name under 100 characters.";
  if (!EMAIL.test(email) || email.length > 254) errors.email = "Enter an email address like name@example.com.";
  if (phone && !PHONE.test(phone)) errors.phone = "Enter a phone number using digits, spaces and +.";
  const yearLevel = kind === "PARENT" && year !== "" ? Number(year) : null;
  if (yearLevel !== null && !(Number.isInteger(yearLevel) && yearLevel >= 0 && yearLevel <= 10)) errors.yearLevel = "Choose Foundation to Year 10.";
  if (location.length > 120) errors.location = "Keep this under 120 characters.";
  if (message.length > 2000) errors.message = "Keep your message under 2,000 characters.";
  if (!form.get("consent")) errors.consent = "Tick the box so we can keep your details and reply.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: { kind: kind as EnquiryData["kind"], name, email, phone: phone || null, yearLevel, location: location || null, message: message || null },
  };
}

function ownerEmail(d: EnquiryData): { subject: string; text: string } {
  const who = d.kind === "PARENT" ? "parent" : "centre";
  return {
    subject: `New enquiry: ${who}, ${d.name}`,
    text: [
      `A ${who} asked for a demo on the AetherLearn website.`,
      "",
      `Name: ${d.name}`,
      `Email: ${d.email}`,
      d.phone && `Phone: ${d.phone}`,
      d.yearLevel !== null && `Child's year: ${yearLabel(d.yearLevel)}`,
      d.location && `Suburb or centre: ${d.location}`,
      d.message && `\n${d.message}`,
      "",
      "See every enquiry under Enquiries when signed in as the super admin.",
    ].filter((l) => l !== null && l !== false).join("\n"),
  };
}

/** Validates, drops bots quietly, applies the per-IP limit, stores, then emails the owner if ENQUIRY_NOTIFY_TO is set. */
export async function submitEnquiry(form: FormData, ip: string | undefined): Promise<EnquiryResult> {
  // A bot that fills the hidden field is told it worked, so it has no reason to try again.
  if (line(form.get(HONEYPOT))) return { status: "sent" };

  const parsed = parseEnquiry(form);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors };

  // ponytail: requests without a proxy-set IP share one bucket; fine behind Nginx, which always sets X-Real-IP.
  const recent = await prisma.enquiry.count({ where: { ipAddress: ip ?? null, createdAt: { gte: new Date(Date.now() - WINDOW_MS) } } });
  if (recent >= ENQUIRY_LIMIT) return { status: "limited" };

  try {
    await prisma.enquiry.create({ data: { ...parsed.data, consentAt: new Date(), ipAddress: ip ?? null } });
  } catch (error) {
    console.error("submitEnquiry failed:", error instanceof Error ? error.message : error);
    return { status: "failed" };
  }

  const to = process.env.ENQUIRY_NOTIFY_TO;
  if (to) await sendEmail({ to, ...ownerEmail(parsed.data) });
  return { status: "sent" };
}

const STATUSES = ["NEW", "CONTACTED", "CLOSED"] as const;
type EnquiryStatusValue = (typeof STATUSES)[number];

/** WEB-3: the super admin marks an enquiry New, Contacted or Closed; each change is audited (in their home centre's log). */
export async function setEnquiryStatus(
  user: { id: string; name?: string | null; role: string; centerId: string },
  id: string,
  status: string,
  ip: string | undefined,
): Promise<{ ok: true } | { error: string }> {
  if (user.role !== "SUPER_ADMIN") return { error: "Only the super admin can change enquiries." };
  if (!STATUSES.includes(status as EnquiryStatusValue)) return { error: "Choose New, Contacted or Closed." };
  const before = await prisma.enquiry.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!before) return { error: "That enquiry no longer exists." };
  if (before.status === status) return { ok: true };
  await prisma.enquiry.update({ where: { id }, data: { status: status as EnquiryStatusValue } });
  await auditUpdate(user.id, user.name ?? "", "SUPER_ADMIN", "Enquiry", id, { status: before.status }, { status }, user.centerId, ip);
  return { ok: true };
}
