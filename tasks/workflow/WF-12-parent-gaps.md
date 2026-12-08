# WF-12: Parent: paying, never-run sessions, level story (partly done in 2.0.0-beta.6)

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

**Still to do**: payment instructions from Centre Settings on the invoice; the level card's story (seed and rule); "No homework set this term"; see also WF-14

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
