import { createClient } from "@libsql/client";
async function main() {
  const db = createClient({ url: "file:./prisma/dev.db" });
  try {
    await db.execute(
      'ALTER TABLE "Class" ADD COLUMN "sessionCount" INTEGER NOT NULL DEFAULT 1'
    );
    console.log("column added to local dev.db");
  } catch (e) {
    console.log("local:", (e as Error).message);
  }
  try {
    await db.execute(
      'ALTER TABLE "Class" ADD COLUMN "sessionCount" INTEGER NOT NULL DEFAULT 1'
    );
  } catch {
    // already added
  }
}
main();
