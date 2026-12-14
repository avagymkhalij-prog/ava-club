-- Additive sync: bring the remote D1 schema in line with prisma/schema.prisma.
-- Only ADDs columns/indexes that are missing on the live tables; no destructive
-- statements, so it is safe to run on production data.

-- Booking indexes + unique pair
CREATE INDEX IF NOT EXISTS "Booking_classId_idx" ON "Booking"("classId");
CREATE INDEX IF NOT EXISTS "Booking_userId_status_idx" ON "Booking"("userId","status");
CREATE UNIQUE INDEX IF NOT EXISTS "Booking_userId_classId_key" ON "Booking"("userId","classId");

-- Payment indexes (remote already has "month" column)
CREATE UNIQUE INDEX IF NOT EXISTS "Payment_userId_plan_month_key" ON "Payment"("userId","plan","month");
CREATE INDEX IF NOT EXISTS "Payment_userId_idx" ON "Payment"("userId");
CREATE INDEX IF NOT EXISTS "Payment_authority_idx" ON "Payment"("authority");

-- Membership: month column (missing remotely per PRAGMA)
ALTER TABLE "Membership" ADD COLUMN "month" TEXT;
