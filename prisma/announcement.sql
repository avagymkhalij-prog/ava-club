-- Ava Gym — D1 migration: Announcement table (admin-editable club banner).
-- Safe: CREATE TABLE IF NOT EXISTS; no existing tables or data touched.

CREATE TABLE IF NOT EXISTS "Announcement" (
  "id" TEXT PRIMARY KEY NOT NULL,
  "text" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);
