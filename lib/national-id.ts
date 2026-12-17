/**
 * Normalize Persian/Arabic digits (۰-۹ / ٠-٩) to English 0-9 and trim.
 * No checksum validation — normalization + length check only.
 */
export function normalizeNationalId(raw: string): string {
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  let out = "";
  for (const ch of raw.trim()) {
    const pIdx = persian.indexOf(ch);
    const aIdx = arabic.indexOf(ch);
    if (pIdx !== -1) out += String(pIdx);
    else if (aIdx !== -1) out += String(aIdx);
    else out += ch;
  }
  return out.trim();
}

/** True for a syntactically valid normalized national id (5–15 digits). */
export function isValidNationalId(id: string): boolean {
  return /^\d{5,15}$/.test(id);
}
