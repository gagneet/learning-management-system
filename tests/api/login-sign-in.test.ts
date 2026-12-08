// WF-13b: sign-in opens the dashboard with one page load (no router.push + router.refresh).
import { signInAndOpenDashboard, type SignInDeps } from "@/app/login/sign-in";

function deps(result: Awaited<ReturnType<SignInDeps["signIn"]>> | Error) {
  return {
    signIn: vi.fn(async () => {
      if (result instanceof Error) throw result;
      return result;
    }),
    open: vi.fn(),
  };
}

describe("signInAndOpenDashboard", () => {
  afterEach(() => vi.restoreAllMocks());

  it("opens /dashboard once after a successful sign-in", async () => {
    const d = deps({ error: undefined, code: undefined, status: 200, ok: true, url: "https://x/login" });
    expect(await signInAndOpenDashboard("t@lms.com", "pw", d)).toBeNull();
    expect(d.signIn).toHaveBeenCalledWith("credentials", { email: "t@lms.com", password: "pw", redirect: false });
    expect(d.open).toHaveBeenCalledTimes(1);
    expect(d.open).toHaveBeenCalledWith("/dashboard");
  });

  it("stays on the form with a wrong password", async () => {
    const d = deps({ error: "CredentialsSignin", code: "credentials", status: 401, ok: false, url: null });
    expect(await signInAndOpenDashboard("t@lms.com", "bad", d)).toBe("Invalid email or password");
    expect(d.open).not.toHaveBeenCalled();
  });

  it("says something went wrong when signIn throws", async () => {
    const d = deps(new Error("network"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await signInAndOpenDashboard("t@lms.com", "pw", d)).toMatch(/error occurred/);
    expect(d.open).not.toHaveBeenCalled();
  });
});
