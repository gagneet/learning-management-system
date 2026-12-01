// Audit IP: only the proxy-appended (rightmost) X-Forwarded-For entry is trusted, and only if it is an IP.
jest.mock("@/lib/prisma", () => ({ prisma: {} }));
import { auditIp } from "@/lib/audit";

describe("auditIp", () => {
  it("keeps a single address", () => {
    expect(auditIp("203.0.113.7")).toBe("203.0.113.7");
    expect(auditIp("2001:db8::1")).toBe("2001:db8::1");
  });
  it("takes the rightmost entry, which Cloudflare appends, not the client-supplied leftmost one", () => {
    expect(auditIp("1.2.3.4, 203.0.113.7")).toBe("203.0.113.7");
  });
  it("drops anything that isn't an IP address", () => {
    expect(auditIp("evil\nFAKE LOG LINE")).toBeUndefined();
    expect(auditIp("")).toBeUndefined();
    expect(auditIp(undefined)).toBeUndefined();
  });
});
