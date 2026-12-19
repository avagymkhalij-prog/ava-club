// Apply prisma/zarinpal-payments.sql to a SQLite file (local dev DB).
// Idempotent: skips columns/indexes that already exist.
import { createClient } from "@libsql/client";

async function main() {
  const db = createClient({ url: "file:./prisma/dev.db" });

  const { columns } = (await db.execute('PRAGMA table_info("Payment")')) as unknown as {
    columns: { name: string }[];
  };
  const existing = columns.map((c) => c.name);

  const wanted: [string, string][] = [
    ["monthLabel", 'ALTER TABLE "Payment" ADD COLUMN "monthLabel" TEXT'],
    ["method", "ALTER TABLE \"Payment\" ADD COLUMN \"method\" TEXT NOT NULL DEFAULT 'RECEIPT'"],
    ["receiptCode", 'ALTER TABLE "Payment" ADD COLUMN "receiptCode" TEXT'],
    ["description", 'ALTER TABLE "Payment" ADD COLUMN "description" TEXT'],
    ["paidAt", 'ALTER TABLE "Payment" ADD COLUMN "paidAt" DATETIME'],
    ["updatedAt", 'ALTER TABLE "Payment" ADD COLUMN "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP'],
  ];
  for (const [col, sql] of wanted) {
    if (existing.includes(col)) {
      console.log(`column ${col} already exists — skip`);
      continue;
    }
    try {
      await db.execute(sql);
      console.log(`added column ${col}`);
    } catch (e) {
      console.error(`FAILED adding ${col}:`, e);
    }
  }

  for (const [name, sql] of [
    ["Payment_authority_key", 'CREATE UNIQUE INDEX IF NOT EXISTS "Payment_authority_key" ON "Payment"("authority")'],
    ["Payment_userId_month_status_idx", 'CREATE INDEX IF NOT EXISTS "Payment_userId_month_status_idx" ON "Payment"("userId", "month", "status")'],
  ] as const) {
    try {
      await db.execute(sql);
      console.log(`index ${name} OK`);
    } catch (e) {
      console.error(`FAILED index ${name}:`, e);
    }
  }
}

main();
