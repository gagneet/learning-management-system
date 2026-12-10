# WF-12: Parent: paying, never-run sessions, level story (done, unreleased; first part in 2.0.0-beta.6)

**Seen** (Robert Johnson, child Jane)
- Overview: "2 unpaid invoices · Was due Wed 18 Nov · $200.00 · **Pay now**" → the Payments list filtered to "To pay". There is nothing to pay with:
  no payment action, no bank details, no "how to pay". A button that says Pay must pay or say how
- Sessions page, today: five sessions "Not marked" (they never ran, see WF-5); "Recent sessions" on the overview lists sessions with
  no word on whether Jane attended
- Year levels: English shows "Year 3", with a level change "Moved up Year 3 → Year 4, 2 Dec" directly beneath; "Ready for the next
  level test" at 6 of 25 lessons; every subject "Started at Year N on 8 Dec 2026" (the seed date). The English chart has Term 1–3
  points for "age-expected" only. Mostly seed data, but the page should not be able to show a level below the last promotion without saying why
- "homework done —" in This term
- Report absence: works (dialog, reason, "Absence reported"). The seven "Report absence" buttons on Sessions have the same accessible name (WF-13)

**Done in beta.6**
- The overview button reads "See what is owing" (it opens the list; there is no online payment), not "Pay now"
- Recent sessions on the overview say "· Attended / Late / Absent / Excused" once the register is taken
- Payment dates are day-first and on the centre's day (WF-1); `money()` defaults to AUD in en-AU

**Goal (this slice)**: a family can see how to pay, the level card tells one consistent story, and an empty figure says what it means.

**Done (unreleased)**
- **Payment instructions**: `lib/payment-instructions.ts` (read, validate, `howToPay`, `payLabel`); Centre Settings → Payments
  (`components/PaymentInstructionsForm.tsx`, `GET/PUT /api/academic/centre-settings/payment`, `Center.settings.payment`, audited;
  no migration). New parent invoice page `/dashboard/parent/payments/[id]` (`lib/parent-invoice.ts`: the parent's own children only,
  never drafts; 404 otherwise) with the balance to pay and each way to pay, the invoice number as the reference. The overview button
  opens the soonest unpaid invoice and reads "Pay now" only with instructions set, else "View invoice"; every invoice on Payments links
  to its page
- **Level story**: `readyForLevelTest()` / `nextStep()` in `lib/parent-overview.ts` follow the centre's rule (25 lessons at the level,
  as `refreshLessonProgress`), not the stored `readyForPromotion` flag. `levelStory()` names changes by direction and, when the latest
  recorded change ends above or below the current level, adds that move ("Moved back from Year 4", no date) instead of staying silent;
  the overview card shows `latestChange()`. Seed: Jane's English placement moves to Year 4 after her promotion, placements start two
  terms ago (not the seed date), and `syncPlacementCounts` recounts marked lessons at the current level only and sets ready by the rule
  (`placementProgress()` in `prisma/seed-demo-term.ts`)
- **Empty figures**: "No homework set this term", "No sessions marked this term" (`termFigure()`)
- **Recent sessions**: cancelled sessions are included and read "Did not run" (`recentAttendance()` in `lib/parent-sessions.ts`)
- Tests: `tests/api/payment-instructions.test.ts`, additions in `parent-overview`, `parent-dashboard-view`, `parent-assessment-view`,
  `parent-sessions` and `demo-term-seed` tests

**Still to do**: a session that never started still reads "Not marked" on the parent Sessions page until someone resolves it (WF-5
follow-up, with WF-14); online payment once a provider is chosen; a BPAY customer reference with a check digit (the invoice number
is used as is)

**Scope**: `app/dashboard/parent/*`, `lib/parent-overview.ts`, `lib/parent-sessions.ts`, `prisma/seed-demo-extras.ts`, finance settings.

**Acceptance**
- "Pay now" opens an invoice with the centre's payment instructions (bank transfer / BPAY reference / pay at reception) from Centre
  Settings, until an online payment provider is chosen; with no instructions set the button reads "View invoice"
- Recent sessions on the overview carry Attended / Absent / Did not run
- The level card states the current level and the latest change consistently; "ready for the test" follows the centre's rule
  (lessons mastered), and the seed obeys it
- Empty figures say what they mean ("No homework set this term")

**Tests**
- Negative: no payment instructions → no Pay wording; another family's invoice is 404
- Positive: instructions shown with the invoice number as the reference
- Edge: part-paid invoice; a demotion after a promotion is shown as a level change, not silently
