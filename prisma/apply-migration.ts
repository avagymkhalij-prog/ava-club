// Apply prisma/admin-content.sql to the local dev SQLite DB and seed,
// using the libsql client directly (no native deps needed).
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const url = process.env.DATABASE_URL?.replace("file:", "file:") ?? "file:./prisma/dev.db";
const file = url.startsWith("file:") ? join(process.cwd(), url.slice(5).replace(/^\.\//, "")) : url;
const db = createClient({ url: `file:${file}` });

const sql = readFileSync(join(process.cwd(), "prisma", "admin-content.sql"), "utf8");
// Split on semicolons at line ends (no tricky triggers in this file).
const statements = sql
  .split(/;\s*\n/)
  .map((s) => s.trim())
  .filter(Boolean);

async function main() {
  for (const stmt of statements) {
    try {
      await db.execute(stmt);
    } catch (e) {
      console.error("FAILED:", stmt.slice(0, 120).replace(/\n/g, " "), "\n", e);
      process.exit(1);
    }
  }

  const { rows } = await db.execute("SELECT (SELECT COUNT(*) FROM Trainer) t, (SELECT COUNT(*) FROM Class) c, (SELECT COUNT(*) FROM ScheduleSlot) s");
  console.log("Trainers:", rows[0].t, "Classes:", rows[0].c, "Slots:", rows[0].s);
  console.log("Migration applied OK.");
}

main();
