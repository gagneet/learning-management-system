# Decisions, 2026-12-10

The owner asked for each open decision to be settled from research and the code. Each entry: the decision, why, and
the slice that carries it. Sources at the end.

## 1. Centre admins approve and reject refunds: **yes**
- **Decision:** `CENTER_ADMIN` gets `FINANCE_REFUND_APPROVE` (one line in `lib/rbac.ts`).
- **Why:** today a centre with no finance admin can only get a refund decided by the super admin. The approve and reject
  routes already refuse the person who asked for the refund ("not your own request"), so two people are still involved:
  the maker–checker split that internal-control guidance asks for. Every decision is audited, and the super admin sees
  every centre's refunds once OPS-12 lands (the compensating review for small teams).
- **Slice:** OPS-13 (with OPS-12). Guides: centre admin, finance admin, super admin.

## 2. Super admin pages that show all centres: **the OPS-12 proposal, as written**
- Fees & Invoices, Transactions, Support Tickets, Audit Log: all centres, with a centre column and a centre filter
  (`?centreId=`, read through `getCentreIdForQuery`, never from a body).
- Centre Settings and Today in the centre: a centre picker, home centre first (settings are per centre, and a run-sheet
  for every centre is too long to read).
- People in other centres: **stay read-only.** Editing another centre's people is the riskiest change on the list, and
  nothing needs it yet; the centre's own admin edits them.
- **Why:** an audit log or money view that hides other centres is not oversight; this matches CLAUDE.md's tenancy rule
  (SUPER_ADMIN reads across centres, everyone else is scoped by the session).

## 3. Forgot password: **design approved; build it now, switched off until email works**
- The OPS-11 design matches the OWASP Forgot Password Cheat Sheet: the same answer and timing for known and unknown
  addresses, a single-use hashed token bound to one user, short expiry (30 minutes, inside the 15–60 minutes commonly
  advised), the same rate-limit response whether or not the account exists, and no account lock-out.
- With no `EMAIL_SERVER_HOST`, the link is hidden and the route answers 404, so it can ship before OPS-4.

## 4. Who edits lessons (LP-5): **leaders edit, tutors suggest**
- Supervisors and centre admins edit their centre's copy; a tutor's change is a suggestion a leader accepts.
- **Why:** the content is curriculum for the whole centre and feeds promotion readiness; one reviewer keeps it
  consistent. The approvals pattern (`ROLE_CHANGE`) already exists, so this is the smaller build too.
- Also confirmed from the lessons README: each content PR ships a teacher-review checklist and goes live on merge;
  Foundation–Year 2 use the paper pack by default in tutor-led groups, the screen lesson from the same plan.

## 5. Tour flag: **keep `User.accessibilitySettings.tourSeenAt`**
- It works, needs no migration, and nothing queries it across users. Move it to a column only if a report ever needs it.

## 6. Remainders: **words in number sentences, "r" taught as shorthand**
- Plans write "59 ÷ 7 is 8 remainder 3 (7 × 8 + 3 = 59)", so every sentence written with "=" stays true. Teachers may
  show "8 r 3" as a shorthand in Years 4–5, never after "=". Already the rule in the Year 5 plans; no change.

## 7. CUR-12 (Science, Reading, Writing, STEM steps): **confirmed as shipped in 2.4.0**
- The built defaults stand: steps per band as seeded, ±1 year around the band, 45-minute F–2 band lessons.

## 8. Student notices for ages 5–13 (NOT-6): **a "News" card on the student Home**
- No bell for these bands (their shells have no dropdowns by design). The card lists unread notices, picture-led for
  5–8, marked read when shown. Plain wording stays ("You earned the "X" badge."), with a short cheer on the 5–8 card
  ("Well done!") rather than "Congratulations!" in the stored text.

## 9. The `/gdpr` page: **remove it; Australian privacy rights go on `/privacy`**
- AetherLearn serves Australian centres. The GDPR applies to an Australian business only with an EU establishment or
  when it targets or monitors people in the EU (OAIC guidance, GDPR Art. 3). Claiming GDPR compliance is a claim we
  can't back. `/privacy` gains "Your rights": access (APP 12) and correction (APP 13), and how to ask. Footer and
  sitemap link there.

## 10. Audit-log retention: **state "at least 7 years"**
- Nothing in the app deletes audit rows, and refunds, invoices and payments are financial records: a company keeps them
  7 years (Corporations Act s286), the ATO asks for 5. Seven years covers both; the privacy page says so.

## 11. `public/aether-learn.png`: **delete** (2.2 MB, used nowhere).

## 12. Try one answer can be fetched early: **accept.** Try one is never marked.

## 13. Demo data and the real organisation: **separate them before any real data goes in** (needs the owner)
Found in the code:
- `prisma/seed.ts` starts by deleting every row of about 50 tables. Run against a database with a real organisation in
  it, it erases that organisation.
- Production shows the demo logins on `/login` (`DEMO_LOGINS: 'true'` in `ecosystem.config.cjs`), including the
  super admin `admin@lms.com` / `admin123`. In a database with real children's records, anyone could read them.
Decision:
- The seed refuses to run when any centre that is not a demo centre exists, unless an explicit override is set.
- The real organisation runs on its own database with no demo accounts; the demo moves to its own database and its own
  address (for example `demo.lms.gagneet.com`, a second PM2 app on another port). Production stops being re-seeded.
- Needs the owner: the demo address (Cloudflare tunnel and DNS) and the go-ahead to create the second database.
- Slice: OPS-14.

## Still the owner's
- `ENQUIRY_NOTIFY_TO` and OPS-4 (a mail account): needs an address and SMTP details.
- OPS-2 cron install, OPS-3 throwaway E2E database (`createdb -O lms_user lms_e2e`): need the owner's shell.

## Sources
- OWASP Forgot Password Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html
- OAIC, Australian entities and the EU GDPR: https://www.oaic.gov.au/privacy/guidance-and-advice/australian-entities-and-the-eu-general-data-protection-regulation
- ASIC, company record keeping (7 years): https://www.asic.gov.au/for-business-and-companies/companies/company-building-blocks/company-record-keeping
- ATO, records to keep longer than five years: https://www.ato.gov.au/businesses-and-organisations/preparing-lodging-and-paying/record-keeping-for-business/overview-of-record-keeping-rules-for-business/records-to-keep-longer-than-five-years
- Segregation of duties for small businesses: https://fitsmallbusiness.com/segregation-of-duties-in-accounting/
