-- R2-3: overdue is derived from the due date, the balance and the centre's day (lib/finance/display.ts isOverdue);
-- it is no longer stored. Existing OVERDUE rows go back to what was paid: part paid → PARTIAL, nothing paid → SENT.
-- Data only: no column, type or enum value changes (the OVERDUE enum value stays, unused, so old code and rows still parse).
UPDATE "Invoice"
SET "status" = CASE WHEN "paidAmount" > 0 THEN 'PARTIAL'::"InvoiceStatus" ELSE 'SENT'::"InvoiceStatus" END,
    "updatedAt" = NOW()
WHERE "status" = 'OVERDUE';
