// Apply prisma/d1-profile-fields.sql to the REMOTE Cloudflare D1 database
// using wrangler d1 execute --remote. Non-destructive ALTER TABLE statements;
// duplicate-column errors are ignored so re-running is safe.
import { execSync } from "node:child_process";

const SQL_FILE = "prisma/d1-profile-fields.sql";

const statements = [
  'ALTER TABLE "User" ADD COLUMN "fatherName" TEXT',
  'ALTER TABLE "User" ADD COLUMN "birthDate" TEXT',
  'ALTER TABLE "User" ADD COLUMN "issuePlace" TEXT',
  'ALTER TABLE "User" ADD COLUMN "job" TEXT',
  'ALTER TABLE "User" ADD COLUMN "emergencyPhone" TEXT',
  'ALTER TABLE "User" ADD COLUMN "address" TEXT',
  'ALTER TABLE "User" ADD COLUMN "height" TEXT',
  'ALTER TABLE "User" ADD COLUMN "weight" TEXT',
  'ALTER TABLE "User" ADD COLUMN "howFound" TEXT',
  'ALTER TABLE "User" ADD COLUMN "sportsHistory" TEXT',
  'ALTER TABLE "User" ADD COLUMN "medicalHistory" TEXT',
];

async function main() {
  // Run each ALTER separately: a column that already exists errors, and we
  // treat that specific failure as success (idempotent re-run).
  for (const stmt of statements) {
    try {
      execSync(
        `npx wrangler d1 execute ava-club-db --remote --command "${stmt.replace(/"/g, '\\"')}" --json`,
        { stdio: ["ignore", "pipe", "pipe"] }
      );
      console.log("OK:", stmt.slice(0, 60));
    } catch (e) {
      const msg = String(e);
      if (msg.includes("duplicate column name")) {
        console.log("SKIP (exists):", stmt.slice(0, 60));
        continue;
      }
      console.error("FAILED:", stmt, "\n", msg.slice(0, 500));
      process.exit(1);
    }
  }
  console.log("Remote D1 profile-fields migration applied.");
}

main();
