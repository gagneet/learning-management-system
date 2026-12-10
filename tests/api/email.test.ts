// @featuretrace:session-report — sendEmail builds the SMTP transport from the environment and refuses header injection.
// Layer: test
// Data flow: tests → lib/email.ts sendEmail → mocked nodemailer.createTransport (global)
// Related: lib/email.ts
import type { Mock } from "vitest";

const sendMail = vi.fn(async () => ({}));
vi.mock("nodemailer", () => ({ default: { createTransport: vi.fn(() => ({ sendMail })) } }));

const ENV = ["EMAIL_SERVER_HOST", "EMAIL_SERVER_PORT", "EMAIL_SERVER_USER", "EMAIL_SERVER_PASSWORD", "EMAIL_FROM"] as const;
const message = { to: "parent@x.test", subject: "Session report", text: "Hello" };

/** A fresh module each time: lib/email.ts keeps its transport between calls. */
async function load() {
  vi.resetModules();
  const nodemailer = (await import("nodemailer")).default;
  const { sendEmail } = await import("@/lib/email");
  return { sendEmail, createTransport: nodemailer.createTransport as unknown as Mock };
}

beforeEach(() => {
  for (const key of ENV) delete process.env[key];
  sendMail.mockClear();
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("sendEmail", () => {
  it("is a no-op without EMAIL_SERVER_HOST", async () => {
    const { sendEmail, createTransport } = await load();
    expect(await sendEmail(message)).toBe(false);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("refuses an address or subject with CR/LF (header injection)", async () => {
    process.env.EMAIL_SERVER_HOST = "smtp.x.test";
    const { sendEmail } = await load();
    expect(await sendEmail({ ...message, to: "a@x.test\r\nBcc: b@x.test" })).toBe(false);
    expect(await sendEmail({ ...message, subject: "Hi\nBcc: b@x.test" })).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("builds the transport with host, port, auth and from", async () => {
    Object.assign(process.env, { EMAIL_SERVER_HOST: "smtp.x.test", EMAIL_SERVER_PORT: "2525", EMAIL_SERVER_USER: "u", EMAIL_SERVER_PASSWORD: "p", EMAIL_FROM: "A <a@x.test>" });
    const { sendEmail, createTransport } = await load();
    expect(await sendEmail(message)).toBe(true);
    expect(createTransport).toHaveBeenCalledWith({ host: "smtp.x.test", port: 2525, secure: false, auth: { user: "u", pass: "p" } });
    expect(sendMail).toHaveBeenCalledWith({ from: "A <a@x.test>", ...message });
  });

  it("uses secure on port 465 and not on 587", async () => {
    process.env.EMAIL_SERVER_HOST = "smtp.x.test";
    process.env.EMAIL_SERVER_PORT = "465";
    let loaded = await load();
    await loaded.sendEmail(message);
    expect(loaded.createTransport).toHaveBeenLastCalledWith(expect.objectContaining({ port: 465, secure: true }));

    process.env.EMAIL_SERVER_PORT = "587";
    loaded = await load();
    await loaded.sendEmail(message);
    expect(loaded.createTransport).toHaveBeenLastCalledWith({ host: "smtp.x.test", port: 587, secure: false });
  });

  it("reports a send failure as false", async () => {
    process.env.EMAIL_SERVER_HOST = "smtp.x.test";
    sendMail.mockRejectedValueOnce(new Error("down"));
    const { sendEmail } = await load();
    expect(await sendEmail(message)).toBe(false);
  });
});
