-- Additive, idempotent D1/SQLite migration:
-- 1) ScheduleSlot.capacity (default 15) — never drops existing data.
-- 2) DailyAttendance table for per-class daily attendance.
-- Apply to local dev.db AND the remote D1 with:
--   npx wrangler d1 execute ava-club-db --remote --file=prisma/capacity-attendance.sql

-- 1. capacity column (skip if exists)
ALTER TABLE "ScheduleSlot" ADD COLUMN "capacity" INTEGER NOT NULL DEFAULT 15;

-- 2. Daily attendance table
CREATE TABLE IF NOT EXISTS "DailyAttendance" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "userId" TEXT NOT NULL,
  "classId" TEXT,
  "slotId" TEXT,
  "date" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'PRESENT',
  "note" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  FOREIGN KEY ("classId") REFERENCES "Class"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  FOREIGN KEY ("slotId") REFERENCES "ScheduleSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "DailyAttendance_userId_classId_date_key" ON "DailyAttendance"("userId", "classId", "date");
CREATE INDEX IF NOT EXISTS "DailyAttendance_userId_date_idx" ON "DailyAttendance"("userId", "date");
CREATE INDEX IF NOT EXISTS "DailyAttendance_classId_date_idx" ON "DailyAttendance"("classId", "date");
CREATE INDEX IF NOT EXISTS "DailyAttendance_slotId_idx" ON "DailyAttendance"("slotId");
