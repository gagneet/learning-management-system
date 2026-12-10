# WEB-2 Book a demo form

**Status:** Done (2.4.0, PR #173) (with WEB-1). Base: master.

## Goal
`/contact` opens with a short **Book a demo** form that works without JavaScript and confirms in words.

## Scope
- `app/contact/EnquiryForm.tsx` (client, `useActionState`) + `app/contact/actions.ts` (server action, `clientIp(await headers())`).
- Fields: I am a… (Parent or carer / Tutoring centre), Your name, Email, Phone (optional), Child's Year level (parents),
  Suburb or centre name, Message (optional), consent checkbox linking to the privacy policy; hidden honeypot.
- `/privacy` gets a short "Enquiries" section: what we keep, why, who sees it, how to ask for it to be deleted (modest
  wording, Australian Privacy Principles named once, no legal claims).
- Header: **Book a demo** visible on phones (in the mobile menu); all demo links go to `/contact#book`.

## Acceptance
- Errors are listed per field, linked with `aria-describedby`, and the focus moves to the message.
- Success replaces the form with "Thanks. We will reply by email." No promised response time.

## Tests (`tests/api/enquiry-form.test.ts`, render)
- Negative: no `mailto:` demo button left; the form has no field that names a password.
- Positive: every field has a label; consent links to `/privacy#enquiries`; honeypot is `aria-hidden` and `tabindex=-1`.
- Edge: header mobile menu has the demo link.
