# OPS-20 Check the privacy page's legal claims before production

**Status (2026-12-11):** Todo, at the move to production (with OPS-4 and OPS-14 part 2). Owner, 2026-12-11: keep the
COPPA sentence on the demo; check it before anything goes into production.

## Found
`app/privacy/page.tsx`, section 8 (children): "We comply with COPPA and similar laws. For students under 13, we require
parental consent before collecting personal information." COPPA is a US law; the product is for Australian centres, where
the Privacy Act 1988 (APPs) applies, and the Children's Online Privacy Code (OAIC, under the Privacy and Other Legislation
Amendment Act 2024) is due.

## Before production
- Decide, with legal advice if needed, whether to keep, reword or remove the COPPA claim; a claim of compliance must be
  true of the product as run.
- Check the parental-consent sentence against how families are actually added (centre staff create the family;
  `lib/people.ts`, R2-5) and what consent the centre records.
- Re-read the rest of `/privacy` and `/terms` for claims the product does not enforce (as WEB-8 did for FERPA and retention).

## Acceptance
- Every legal claim on `/privacy` and `/terms` is true of the product, or removed; the owner has signed off.
