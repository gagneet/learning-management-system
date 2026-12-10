// @featuretrace:session-report — Outgoing email (WF-3f: a released session report); sends only when EMAIL_SERVER_HOST is set.
// Layer: service
// Data flow: lib/tutoring/session-report-db.ts notifyReleased → sendEmail → SMTP (global)
// Related: lib/tutoring/session-report-db.ts
// Tests: tests/api/session-report.test.ts, tests/api/email.test.ts
import nodemailer, { type Transporter } from "nodemailer";

let transport: Transporter | null = null;

/**
 * Sends one plain-text email through EMAIL_SERVER_HOST / _PORT (default 587) / _USER / _PASSWORD, from EMAIL_FROM
 * (.env.production.template). Never throws: email is a copy of what the app already shows, so a failure is logged and
 * reported as false. Without EMAIL_SERVER_HOST nothing is sent (the in-app notification still reaches the family).
 * A recipient or subject with CR/LF is refused (header injection), whatever nodemailer itself does with it.
 */
export async function sendEmail(message: { to: string; subject: string; text: string }): Promise<boolean> {
  const host = process.env.EMAIL_SERVER_HOST;
  if (!host) {
    console.info(`Email not sent (EMAIL_SERVER_HOST is not set): ${message.subject}`);
    return false;
  }
  if (/[\r\n]/.test(message.to + message.subject)) {
    console.error("sendEmail refused: line break in the recipient or subject");
    return false;
  }
  const port = Number(process.env.EMAIL_SERVER_PORT ?? 587);
  const user = process.env.EMAIL_SERVER_USER;
  transport ??= nodemailer.createTransport({ host, port, secure: port === 465, ...(user && { auth: { user, pass: process.env.EMAIL_SERVER_PASSWORD } }) });
  try {
    await transport.sendMail({ from: process.env.EMAIL_FROM ?? "AetherLearn <no-reply@lms.gagneet.com>", ...message });
    return true;
  } catch (error) {
    console.error("sendEmail failed:", error instanceof Error ? error.message : error);
    return false;
  }
}
