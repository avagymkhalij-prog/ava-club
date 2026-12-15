-- Ava Club: کد ملی (nationalId) support + relaxed NOT NULLs on User.
-- Applied to remote D1 database `ava-club-db`:
--   npx wrangler d1 execute ava-club-db --remote --file=prisma/d1-national-id.sql
-- SQLite cannot ALTER COLUMN, so nullable name/phone and the new nationalId
-- column are applied by rebuilding ONLY the User table (all data preserved).

PRAGMA foreign_keys=OFF;

-- 1) Rebuild User: nationalId (new), nullable name/email/phone/password fields.
CREATE TABLE "User_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT,
    "nationalId" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "passwordHash" TEXT,
    "password" TEXT,
    "role" TEXT NOT NULL DEFAULT 'MEMBER',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2) Copy legacy rows. Backfill nationalId with a unique placeholder so the
--    UNIQUE index can be created without colliding NULLs / duplicates.
INSERT INTO "User_new" ("id", "name", "nationalId", "email", "phone", "passwordHash", "password", "role", "createdAt")
SELECT "id", "name", 'legacy-' || "id", "email", "phone", "passwordHash", NULL, "role", "createdAt"
FROM "User";

-- 3) Swap tables.
DROP TABLE "User";
ALTER TABLE "User_new" RENAME TO "User";

-- 4) Unique index on کد ملی.
CREATE UNIQUE INDEX "User_nationalId_key" ON "User"("nationalId");

PRAGMA foreign_keys=ON;
