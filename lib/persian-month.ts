/**
 * Shared Persian (Jalali) month helpers.
 * NOTE: plain synchronous utilities — must NOT live in a "use server" module,
 * because Next.js only allows async function exports from server-action files.
 */

/** Current Persian month key, e.g. "1404-09" (Jalali year-month). */
export function currentJalaliMonthKey(): string {
  const parts = new Intl.DateTimeFormat("en-u-ca-persian", {
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === "year")?.value ?? "1404";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/** Alias kept for readability at call sites. */
export const currentMonthKey = currentJalaliMonthKey;

/** Persian month names, index 0 = فروردین … index 11 = اسفند. */
export const FA_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/** Human-readable label for a month key like "1404-09" → "آذر 1404". */
export function monthLabel(monthKey: string): string {
  // Guard: monthKey can be undefined/null from legacy rows with a NULL month.
  const key = typeof monthKey === "string" ? monthKey : "";
  const [year, month] = key.split("-");
  const m = Number(month ?? "1") || 1;
  return `${FA_MONTHS[(m - 1) % 12] ?? ""} ${year ?? ""}`;
}
