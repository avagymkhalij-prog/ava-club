-- Additive sync for remote D1 (batch 2): tables that don't exist yet remotely.
CREATE TABLE IF NOT EXISTS "Attendance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "note" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Attendance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "Attendance_userId_month_idx" ON "Attendance"("userId","month");
CREATE UNIQUE INDEX IF NOT EXISTS "Attendance_userId_month_key" ON "Attendance"("userId","month");
