// @featuretrace:marketing-site — WEB-1: Book a demo / enquiry validation, honeypot, per-IP limit and the owner email.
// Layer: test
// Related: lib/marketing/enquiry.ts
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { ENQUIRY_LIMIT, parseEnquiry, submitEnquiry } from "@/lib/marketing/enquiry";

vi.mock("@/lib/prisma", () => ({ prisma: { enquiry: { count: vi.fn(), create: vi.fn() } } }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));

const count = vi.mocked(prisma.enquiry.count);
const create = vi.mocked(prisma.enquiry.create);
const email = vi.mocked(sendEmail);

function form(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}
const parent = { kind: "PARENT", name: " Sam Lee ", email: "sam@example.com", yearLevel: "3", location: "Parramatta", message: "Maths help", consent: "on" };
const centre = { kind: "CENTRE", name: "Ada", email: "ada@centre.example", location: "Bright Minds, Hornsby", consent: "on" };

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.ENQUIRY_NOTIFY_TO;
  count.mockResolvedValue(0);
  create.mockResolvedValue({ id: "e1" } as never);
  email.mockResolvedValue(true);
});

describe("parseEnquiry", () => {
  it.each([
    ["missing name", { ...parent, name: "  " }, "name"],
    ["bad email", { ...parent, email: "sam@" }, "email"],
    ["no consent", { ...parent, consent: "" }, "consent"],
    ["Year 11", { ...parent, yearLevel: "11" }, "yearLevel"],
    ["unknown kind", { ...parent, kind: "STUDENT" }, "kind"],
    ["long message", { ...parent, message: "x".repeat(2001) }, "message"],
    ["letters in phone", { ...parent, phone: "call me" }, "phone"],
  ])("refuses %s", (_label, fields, field) => {
    const r = parseEnquiry(form(fields));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors)).toContain(field);
  });

  it("trims, keeps the Year level for a parent, and blanks become null", () => {
    const r = parseEnquiry(form({ ...parent, phone: " " }));
    expect(r).toEqual({ ok: true, data: { kind: "PARENT", name: "Sam Lee", email: "sam@example.com", phone: null, yearLevel: 3, location: "Parramatta", message: "Maths help" } });
  });

  it("drops a Year level sent with a centre enquiry, and a line break in the name", () => {
    const r = parseEnquiry(form({ ...centre, yearLevel: "4", name: "Ada\r\nBcc: x@y.z" }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.yearLevel).toBeNull();
      expect(r.data.name).not.toMatch(/[\r\n]/);
    }
  });
});

describe("submitEnquiry", () => {
  it("stores a valid enquiry as NEW with the consent time and IP", async () => {
    const r = await submitEnquiry(form(parent), "203.0.113.5");
    expect(r).toEqual({ status: "sent" });
    const data = create.mock.calls[0][0].data;
    expect(data).toMatchObject({ kind: "PARENT", name: "Sam Lee", yearLevel: 3, ipAddress: "203.0.113.5" });
    expect(data.consentAt).toBeInstanceOf(Date);
  });

  it("a filled honeypot looks like success but stores and sends nothing", async () => {
    const r = await submitEnquiry(form({ ...parent, website: "http://spam.example" }), "203.0.113.5");
    expect(r).toEqual({ status: "sent" });
    expect(create).not.toHaveBeenCalled();
    expect(email).not.toHaveBeenCalled();
  });

  it(`refuses the next enquiry once an IP has sent ${ENQUIRY_LIMIT} in the hour`, async () => {
    count.mockResolvedValue(ENQUIRY_LIMIT);
    const r = await submitEnquiry(form(parent), "203.0.113.5");
    expect(r.status).toBe("limited");
    expect(create).not.toHaveBeenCalled();
    expect(count.mock.calls[0][0]?.where).toMatchObject({ ipAddress: "203.0.113.5" });
  });

  it("with no IP, limits on the enquiries that had none", async () => {
    await submitEnquiry(form(parent), undefined);
    expect(count.mock.calls[0][0]?.where).toMatchObject({ ipAddress: null });
  });

  it("returns field errors and stores nothing when invalid", async () => {
    const r = await submitEnquiry(form({ ...parent, email: "" }), "203.0.113.5");
    expect(r.status).toBe("invalid");
    expect(create).not.toHaveBeenCalled();
  });

  it("emails the owner only when ENQUIRY_NOTIFY_TO is set", async () => {
    await submitEnquiry(form(centre), "203.0.113.5");
    expect(email).not.toHaveBeenCalled();
    process.env.ENQUIRY_NOTIFY_TO = "owner@example.com";
    await submitEnquiry(form(centre), "203.0.113.5");
    expect(email).toHaveBeenCalledTimes(1);
    expect(email.mock.calls[0][0]).toMatchObject({ to: "owner@example.com", subject: "New enquiry: centre, Ada" });
    expect(email.mock.calls[0][0].text).toContain("ada@centre.example");
  });
});
