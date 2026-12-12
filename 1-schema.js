// Local schema helper: creates the Class table in the local SQLite dev DB.
// This mirrors the Prisma schema (prisma/schema.prisma) so the seed scripts and
// the app agree on the same shape. Run with: node 1-schema.js
const { createClient } = require("@libsql/client");

async function main() {
  const db = createClient({ url: "file:./prisma/dev.db" });

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "User" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "email" TEXT,
      "phone" TEXT NOT NULL UNIQUE,
      "passwordHash" TEXT,
      "role" TEXT NOT NULL DEFAULT 'MEMBER',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "Trainer" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "bio" TEXT,
      "photoUrl" TEXT,
      "specialty" TEXT
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "Class" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "slug" TEXT,
      "title" TEXT NOT NULL,
      "description" TEXT,
      "dayType" TEXT NOT NULL DEFAULT 'روزهای فرد',
      "trainerId" TEXT,
      "trainerName" TEXT NOT NULL DEFAULT '',
      "dayOfWeek" INTEGER NOT NULL DEFAULT 0,
      "startTime" TEXT NOT NULL DEFAULT '08:00',
      "endTime" TEXT NOT NULL DEFAULT '19:00',
      "capacity" INTEGER NOT NULL DEFAULT 15,
      "price" INTEGER NOT NULL DEFAULT 0,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Class_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE SET NULL ON UPDATE CASCADE
    );
  `);
  await db.execute(`CREATE INDEX IF NOT EXISTS "Class_slug_idx" ON "Class" ("slug");`);
  await db.execute(`CREATE INDEX IF NOT EXISTS "Class_dayOfWeek_startTime_idx" ON "Class" ("dayOfWeek", "startTime");`);
  await db.execute(`CREATE INDEX IF NOT EXISTS "Class_trainerId_idx" ON "Class" ("trainerId");`);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "Booking" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "classId" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "Booking_classId_fkey" FOREIGN KEY ("classId") REFERENCES "Class" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
  await db.execute(`CREATE INDEX IF NOT EXISTS "Booking_classId_idx" ON "Booking" ("classId");`);
  await db.execute(`CREATE INDEX IF NOT EXISTS "Booking_userId_status_idx" ON "Booking" ("userId", "status");`);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "Payment" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "amount" INTEGER NOT NULL,
      "plan" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'PENDING',
      "refId" TEXT,
      "authority" TEXT,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "Payment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "Membership" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "userId" TEXT NOT NULL,
      "plan" TEXT NOT NULL,
      "startDate" DATETIME NOT NULL,
      "endDate" DATETIME NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'ACTIVE',
      CONSTRAINT "Membership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "OtpToken" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "phone" TEXT NOT NULL,
      "code" TEXT NOT NULL,
      "expiresAt" DATETIME NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  await db.execute(`CREATE INDEX IF NOT EXISTS "OtpToken_phone_idx" ON "OtpToken" ("phone");`);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS "ContactMessage" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "name" TEXT NOT NULL,
      "phone" TEXT NOT NULL,
      "message" TEXT NOT NULL,
      "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);

  console.log("Local schema created/verified in prisma/dev.db");
  await db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
