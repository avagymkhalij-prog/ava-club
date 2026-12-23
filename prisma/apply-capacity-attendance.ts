// Apply prisma/capacity-attendance.sql to the local dev SQLite DB.
// Idempotent: the unique index uses IF NOT EXISTS; the ALTER fails harmlessly
// if the column already exists.
import { createClient } from "@libsql/client";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const db = createClient({ url: "file:./prisma/dev.db" });
const sql = readFileSync(join(process.cwd(), "prisma", "capacity-attendance.sql"), "utf8");
const statements = sql
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(/;\s*\n/)
  .map((s) => s.trim())
  .filter(Boolean);

async function main() {
  for (const stmt of statements) {
    try {
      await db.execute(stmt);
      console.log("OK:", stmt.slice(0, 70).replace(/\s+/g, " "));
    } catch (e) {
      const msg = String(e);
      if (msg.includes("duplicate column")) {
        console.log("skip (exists):", stmt.slice(0, 50));
        continue;
      }
      console.error("FAILED:", stmt.slice(0, 120), "\n", msg);
      process.exit(1);
    }
  }

  const { columns } = (await db.execute('PRAGMA table_info("ScheduleSlot")')) as unknown as {
    columns: { name: string }[];
  };
  console.log("ScheduleSlot columns:", columns.map((c) => c.name).join(", "));
  const { rows } = await db.execute("SELECT COUNT(*) AS n FROM DailyAttendance");
  console.log("DailyAttendance rows:", rows[0].n);
  console.log("Migration applied OK.");
}

main();
