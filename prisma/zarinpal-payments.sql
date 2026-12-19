-- Ava Gym — D1 migration: Zarinpal-ready Payment columns.
-- Safe: ALTER TABLE ADD COLUMN only; no tables dropped, no user data touched.
-- Re-running is harmless (guarded tries in the apply script).

ALTER TABLE "Payment" ADD COLUMN "monthLabel" TEXT;
ALTER TABLE "Payment" ADD COLUMN "method" TEXT NOT NULL DEFAULT 'RECEIPT';
ALTER TABLE "Payment" ADD COLUMN "receiptCode" TEXT;
ALTER TABLE "Payment" ADD COLUMN "description" TEXT;
ALTER TABLE "Payment" ADD COLUMN "paidAt" DATETIME;
ALTER TABLE "Payment" ADD COLUMN "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS "Payment_authority_key" ON "Payment"("authority");
CREATE INDEX IF NOT EXISTS "Payment_userId_month_status_idx" ON "Payment"("userId", "month", "status");
