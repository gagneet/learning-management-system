// @featuretrace:marketing-site — WEB-3: the super admin's enquiries list (filters, search) and audited status changes.
// Layer: test
// Related: lib/marketing/enquiry.ts (setEnquiryStatus), lib/list-specs.ts (ENQUIRIES_SPEC), app/admin/enquiries/page.tsx
import { prisma } from "@/lib/prisma";
import { auditUpdate } from "@/lib/audit";
import { setEnquiryStatus } from "@/lib/marketing/enquiry";
import { ENQUIRIES_SPEC, enquiriesWhere } from "@/lib/list-specs";
import { parseListParams } from "@/lib/list-params";
import { getActionCardsForRole } from "@/components/dashboard/config/dashboardActions";

vi.mock("@/lib/prisma", () => ({ prisma: { enquiry: { findUnique: vi.fn(), update: vi.fn() } } }));
vi.mock("@/lib/audit", () => ({ auditUpdate: vi.fn() }));

const find = vi.mocked(prisma.enquiry.findUnique);
const update = vi.mocked(prisma.enquiry.update);
const admin = { id: "u1", name: "Sam", role: "SUPER_ADMIN", centerId: "c1" };

beforeEach(() => {
  vi.clearAllMocks();
  find.mockResolvedValue({ id: "e1", status: "NEW" } as never);
  update.mockResolvedValue({ id: "e1", status: "CONTACTED" } as never);
});

describe("setEnquiryStatus", () => {
  it("refuses anyone but the super admin", async () => {
    expect(await setEnquiryStatus({ ...admin, role: "CENTER_ADMIN" }, "e1", "CONTACTED", undefined)).toEqual({ error: "Only the super admin can change enquiries." });
    expect(update).not.toHaveBeenCalled();
  });
  it("refuses an unknown status", async () => {
    expect(await setEnquiryStatus(admin, "e1", "SPAM", undefined)).toEqual({ error: "Choose New, Contacted or Closed." });
  });
  it("refuses a missing enquiry", async () => {
    find.mockResolvedValue(null);
    expect(await setEnquiryStatus(admin, "nope", "CLOSED", undefined)).toEqual({ error: "That enquiry no longer exists." });
  });
  it("changes the status and audits before and after with the IP", async () => {
    expect(await setEnquiryStatus(admin, "e1", "CONTACTED", "203.0.113.9")).toEqual({ ok: true });
    expect(update).toHaveBeenCalledWith({ where: { id: "e1" }, data: { status: "CONTACTED" } });
    expect(auditUpdate).toHaveBeenCalledWith("u1", "Sam", "SUPER_ADMIN", "Enquiry", "e1", { status: "NEW" }, { status: "CONTACTED" }, "c1", "203.0.113.9");
  });
  it("does nothing when the status is unchanged", async () => {
    expect(await setEnquiryStatus(admin, "e1", "NEW", undefined)).toEqual({ ok: true });
    expect(update).not.toHaveBeenCalled();
    expect(auditUpdate).not.toHaveBeenCalled();
  });
});

describe("enquiries list", () => {
  it("filters by status and escapes search", () => {
    const p = parseListParams({ status: "NEW", q: "50%_off" }, ENQUIRIES_SPEC);
    const where = enquiriesWhere(p);
    expect(where.status).toBe("NEW");
    expect(JSON.stringify(where.OR)).toContain("50\\\\%\\\\_off");
  });
  it("ignores an unknown status", () => {
    expect(enquiriesWhere(parseListParams({ status: "SPAM" }, ENQUIRIES_SPEC)).status).toBeUndefined();
  });
  it("the super admin has an Enquiries card; a centre admin does not", () => {
    expect(getActionCardsForRole("SUPER_ADMIN").map((a) => a.href)).toContain("/admin/enquiries");
    expect(getActionCardsForRole("CENTER_ADMIN").map((a) => a.href)).not.toContain("/admin/enquiries");
  });
});
