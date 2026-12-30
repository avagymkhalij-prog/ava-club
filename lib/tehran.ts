/**
 * Tehran-timezone date/time helpers — used by the admin "live class" page
 * to know which class is running right now, and by attendance pages to
 * key DailyAttendance rows on the local (Tehran) calendar date.
 */

/** "YYYY-MM-DD" for the current moment in Tehran. */
export function tehranDateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d); // en-CA gives YYYY-MM-DD
}

/** "HH:MM" (24h) for the current moment in Tehran. */
export function tehranTime(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Tehran",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

/**
 * Persian day-of-week (0 = شنبه … 6 = جمعه) for the current moment in Tehran.
 * JS getDay(): 0 = Sunday … 6 = Saturday → Persian: 0 = Saturday.
 */
export function tehranDayOfWeek(d: Date = new Date()): number {
  const jsDow = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tehran",
      weekday: "short",
    })
      .format(d)
      .replace(/,/g, "")
  );
  // Map short name → JS dow
  const map: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  const js = map[jsDow] ?? 0;
  return (js + 1) % 7;
}

export const DAY_LABELS_FA = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

/** Compare "HH:MM" strings numerically (a < b → -1, equal → 0, a > b → 1). */
export function compareTime(a: string, b: string): number {
  const [ah, am] = a.split(":").map(Number);
  const [bh, bm] = b.split(":").map(Number);
  const x = (ah || 0) * 60 + (am || 0);
  const y = (bh || 0) * 60 + (bm || 0);
  return x === y ? 0 : x < y ? -1 : 1;
}

/**
 * Is the slot currently running (or finished today)? Useful for the live page.
 * now within [start, end] → "running"; now > end → "done"; else "upcoming".
 */
export function slotPhase(
  startTime: string,
  endTime: string,
  now: string = tehranTime()
): "running" | "done" | "upcoming" {
  const end = endTime && endTime.includes(":") ? endTime : startTime;
  if (compareTime(now, startTime) < 0) return "upcoming";
  if (compareTime(now, end) > 0) return "done";
  return "running";
}
