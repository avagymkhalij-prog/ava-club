/**
 * Normalize Persian (۰-۹) and Arabic (٠-٩) digits to ASCII 0-9.
 * Used for phone / height / weight and any other numeric-ish input.
 */
export function normalizeDigits(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else out += ch;
  }
  return out;
}
