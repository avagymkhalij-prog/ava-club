// Seed the local SQLite dev DB (prisma/dev.db) from the prepared seed files:
//   seed-sessions.json      → one row per weekly session
//   seed-descriptions.json  → rich Persian description per sport slug
//
// This mirrors prisma/seed.ts but reads from the standalone JSON files so the
// seed data lives in one place. Run with: node seed-d1.js
const { createClient } = require("@libsql/client");
const fs = require("fs");
const path = require("path");

const sessions = JSON.parse(fs.readFileSync(path.join(__dirname, "seed-sessions.json"), "utf8"));
const descriptions = JSON.parse(fs.readFileSync(path.join(__dirname, "seed-descriptions.json"), "utf8"));

const DAY_TYPE_ORDER = {
  "روزهای فرد": 0,
  "روزهای زوج": 1,
  "پنجشنبه و جمعه": 2,
};

function uid() {
  return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

async function main() {
  const db = createClient({ url: "file:./prisma/dev.db" });

  // Ensure tables exist (no-op if 1-schema.js already ran)
  const table = await db.execute(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='Class'`
  );
  if (table.rows.length === 0) {
    console.error("Class table missing — run `node 1-schema.js` first.");
    process.exit(1);
  }

  // Optional admin user (safe to re-run)
  await db.execute({
    sql: `INSERT INTO "User" ("id","name","phone","role") VALUES (?,?,?,?)
          ON CONFLICT("phone") DO NOTHING`,
    args: [uid(), "مدیر آوا", "09120000000", "ADMIN"],
  });

  let created = 0;
  for (const s of sessions) {
    const description =
      descriptions[s.slug] ?? `${s.title} — کلاس تخصصی باشگاه آوا.`;

    // Upsert-style: find an existing session with the same unique combo first
    const existing = await db.execute({
      sql: `SELECT "id" FROM "Class"
            WHERE "slug"=? AND "dayType"=? AND "startTime"=? AND "trainerName"=? LIMIT 1`,
      args: [s.slug, s.dayType, s.time, s.trainerName],
    });

    if (existing.rows.length > 0) {
      await db.execute({
        sql: `UPDATE "Class" SET "title"=?, "description"=?, "price"=? WHERE "id"=?`,
        args: [s.title, description, s.price, existing.rows[0].id],
      });
      continue;
    }

    await db.execute({
      sql: `INSERT INTO "Class"
              ("id","slug","title","description","dayType","trainerName",
               "dayOfWeek","startTime","endTime","capacity","price")
            VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
      args: [
        uid(),
        s.slug,
        s.title,
        description,
        s.dayType,
        s.trainerName,
        DAY_TYPE_ORDER[s.dayType] ?? 0,
        s.time,
        s.time,
        15,
        s.price,
      ],
    });
    created++;
  }

  const total = await db.execute(`SELECT COUNT(*) AS n FROM "Class"`);
  console.log(
    `Seed complete. ${created} new rows inserted, ${total.rows[0].n} total class sessions.`
  );
  await db.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
