// @featuretrace:demo-logins — Demo logins are opt-in for production and list one student per age band plus the Assessor.
// Layer: test
// Data flow: env (DEMO_LOGINS, NODE_ENV) → demoAccounts → /login list (global)
// Related: lib/demo-accounts.ts, app/login/page.tsx
import { renderToStaticMarkup } from "react-dom/server";
import { demoAccounts, demoLoginsEnabled } from "@/lib/demo-accounts";

vi.mock("next-auth/react", () => ({ signIn: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/lib/auth", () => ({ auth: async () => null, signOut: vi.fn() })); // signed out (WEB-9: signed in → tests/api/signed-in-visitors.test.ts)
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

describe("demoLoginsEnabled", () => {
  it("positive: on in development by default, and in production only when DEMO_LOGINS=true", () => {
    expect(demoLoginsEnabled({ NODE_ENV: "development" })).toBe(true);
    expect(demoLoginsEnabled({ NODE_ENV: "production", DEMO_LOGINS: "true" })).toBe(true);
    expect(demoLoginsEnabled({ NODE_ENV: "production", DEMO_LOGINS: " TRUE " })).toBe(true);
  });
  it("negative: off in production by default, and anywhere DEMO_LOGINS=false", () => {
    expect(demoLoginsEnabled({ NODE_ENV: "production" })).toBe(false);
    expect(demoLoginsEnabled({ NODE_ENV: "development", DEMO_LOGINS: "false" })).toBe(false);
    expect(demoAccounts({ NODE_ENV: "production" })).toEqual([]);
  });
});

describe("demo list", () => {
  it("has the three age-band students and the Assessor", () => {
    const emails = demoAccounts({ NODE_ENV: "development" }).map((d) => d.email);
    expect(emails).toEqual(expect.arrayContaining(["student.young@lms.com", "student.middle@lms.com", "student.teen@lms.com", "assessor@lms.com"]));
  });
});

describe("/login page", () => {
  const OLD = { ...process.env };
  afterEach(() => { process.env = { ...OLD }; });
  it("renders no credentials when demo logins are off", async () => {
    process.env = { ...OLD, DEMO_LOGINS: "false" };
    const { default: LoginPage } = await import("@/app/login/page");
    const html = renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }));
    expect(html).not.toContain("Try a demo account");
    expect(html).not.toContain("admin123");
    expect(html).not.toContain("@lms.com");
  });
  it("renders the buttons when on", async () => {
    process.env = { ...OLD, DEMO_LOGINS: "true" };
    const { default: LoginPage } = await import("@/app/login/page");
    expect(renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }))).toContain("Assessor");
  });
  it("R2-5c: after an invitation, ?password=set says the password is set", async () => {
    const { default: LoginPage } = await import("@/app/login/page");
    expect(renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({ password: "set" }) }))).toContain("Password set");
    expect(renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve({}) }))).not.toContain("Password set");
  });
});
