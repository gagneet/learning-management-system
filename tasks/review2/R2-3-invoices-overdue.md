# R2-3: Nothing marks an invoice Overdue (todo, P1)

**Seen**
- Supervisor overview: "Outstanding $3.2k · 3 invoices overdue". Fees & Invoices, same moment: "$950.00 past due", ageing chart
  "1–30 days (3)" and "61–90 days (1)": four invoices past their due date.
- Parent, invoice INV-2026-0002: "Total $250.00 · Paid so far $150.00 · To pay $100.00", and under Receipts one card payment of
  $250.00. Its one item is "Monthly Unlimited Access - February 2026" on an invoice issued 9 Nov 2026.

**Cause (checked in code)**
- The overview counts `status === "OVERDUE"` (`lib/supervisor/overview.ts`); the ageing chart goes by due date. No script or
  route sets OVERDUE (the only job with that word is for catch-ups), so an invoice that is sent and then passes its due date
  stays "Due" for ever, and a part-paid one past due stays "Part paid".
- The receipt mismatch is seed data (a $250 payment on an invoice whose paid amount is $150, the rest refunded), but the page
  has no line for the refund, so it does not add up for the parent.

**Scope**: `lib/finance/*` (one `isOverdue(invoice, now, tz)` by the centre's calendar day), the overview tile, fees list chips
and filter, parent payments; either a nightly `job:updateOverdueInvoices` or no stored OVERDUE at all (derive it; recommended,
one less job to forget); parent invoice: show refunds under receipts and "Paid so far = receipts − refunds"; seed.

**Acceptance**
- The overview's overdue count, the "Overdue" filter and the ageing chart agree, by the centre's day
- A part-paid invoice past its due date reads "Part paid · overdue" for staff and "Was due …" for the parent
- A parent's invoice adds up on the page: items, receipts, refunds, paid so far, to pay
- An invoice due today is not overdue until the day ends in the centre's zone

**Tests**
- Negative: paid and cancelled invoices are never overdue; due today is not overdue
- Positive: sent, one day past due → overdue everywhere; refund shown and subtracted
- Edge: due date stored as centre midnight (WF-1); credit note larger than the balance; currency other than AUD

**Enhancement to consider with it**: reminders to the family before and after the due date, and a statement per family
(several children on one page).
