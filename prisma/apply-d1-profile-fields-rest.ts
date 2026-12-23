// Remaining columns from prisma/d1-profile-fields.sql (first batch already applied).
import { execSync } from "node:child_process";

const statements = [
  'ALTER TABLE "User" ADD COLUMN "address" TEXT',
  'ALTER TABLE "User" ADD COLUMN "height" TEXT',
  'ALTER TABLE "User" ADD COLUMN "weight" TEXT',
  'ALTER TABLE "User" ADD COLUMN "howFound" TEXT',
  'ALTER TABLE "User" ADD COLUMN "sportsHistory" TEXT',
  'ALTER TABLE "User" ADD COLUMN "medicalHistory" TEXT',
];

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
console.log("Remaining D1 profile-fields migration applied.");
