// Ana səhifədəki "belink.az/ad" sahəsinə yazılan ad girişdən sonra istifadəçi adı pəncərəsinə ötürülür.
const KEY = "belink:claim-username";

const AZ_LETTERS: Record<string, string> = { ə: "e", ı: "i", ö: "o", ü: "u", ç: "c", ş: "s", ğ: "g" };

/** Yazdıqca istifadəçi adına çevirir: "Gül Bağçası" → "gul_bagcasi". Server də yalnız a-z, 0-9 və _ qəbul edir. */
export function normalizeUsername(value: string): string {
  return value
    .replace(/İ/g, "i")
    .toLowerCase()
    .replace(/[əıöüçşğ]/g, (c) => AZ_LETTERS[c])
    .replace(/[\s.-]+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 30);
}

export function saveClaim(value: string) {
  const name = normalizeUsername(value);
  try {
    if (name) sessionStorage.setItem(KEY, name);
  } catch {
    // Gizli rejimdə sessionStorage əlçatan olmaya bilər.
  }
}

export function peekClaim(): string {
  try {
    return sessionStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearClaim() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // yoxdursa heç nə etmir
  }
}
