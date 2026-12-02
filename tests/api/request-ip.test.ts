// @featuretrace:audit-ip — The audit log's client IP comes only from the header our own proxy sets, never X-Forwarded-For.
// Layer: test
// Data flow: request headers → clientIp → audit ipAddress; source sweep: no X-Forwarded-For reads (global)
// Related: lib/request-ip.ts, config/nginx/lms (real_ip_header CF-Connecting-IP; proxy_set_header X-Real-IP $remote_addr)
import { clientIp } from "@/lib/request-ip";

const req = (h: Record<string, string>) => ({ headers: new Headers(h) });

describe("clientIp", () => {
  afterEach(() => { delete process.env.CLIENT_IP_HEADER; });
  it("positive: takes X-Real-IP, which Nginx overwrites with the real client address", () => {
    expect(clientIp(req({ "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
    expect(clientIp(req({ "x-real-ip": "2001:db8::1" }))).toBe("2001:db8::1");
  });
  it("negative: ignores X-Forwarded-For (a client can prepend anything to it)", () => {
    expect(clientIp(req({ "x-forwarded-for": "6.6.6.6" }))).toBeUndefined();
    expect(clientIp(req({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "203.0.113.7" }))).toBe("203.0.113.7");
  });
  it("negative: a value that isn't one IP address is dropped, not stored", () => {
    expect(clientIp(req({ "x-real-ip": "1.2.3.4, 5.6.7.8" }))).toBeUndefined();
    expect(clientIp(req({ "x-real-ip": "<script>" }))).toBeUndefined();
    expect(clientIp(req({}))).toBeUndefined();
  });
  it("the trusted header can be changed per deployment (e.g. cf-connecting-ip without Nginx)", () => {
    process.env.CLIENT_IP_HEADER = "cf-connecting-ip";
    expect(clientIp(req({ "cf-connecting-ip": "198.51.100.4", "x-real-ip": "10.0.0.1" }))).toBe("198.51.100.4");
  });
});

describe("no code reads X-Forwarded-For for an IP", () => {
  it("only lib/request-ip.ts decides the client IP (admin-login-log keeps the raw chain for diagnosis only)", async () => {
    const { readdirSync, readFileSync, statSync } = await import("node:fs");
    const { join } = await import("node:path");
    const ALLOWED = new Set(["lib/request-ip.ts", "lib/admin-login-log.ts"]);
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (/\.tsx?$/.test(name) && !ALLOWED.has(p) && /x-forwarded-for/i.test(readFileSync(p, "utf8"))) offenders.push(p);
      }
    };
    for (const dir of ["app", "lib", "components"]) walk(dir);
    expect(offenders).toEqual([]);
  });
});
