import type { PlanPromo } from "@/data/shopPlans";

export const PROMO_CODE_PATTERN = /^[A-Z0-9_-]{3,20}$/;
export const MAX_PROMO_PRODUCTS = 10_000;
export const MAX_PROMO_DISCOUNT = 90;

const AZ_LETTERS: Record<string, string> = { Ə: "E", İ: "I", Ö: "O", Ü: "U", Ç: "C", Ş: "S", Ğ: "G" };

/** Böyük/kiçik hərf və Azərbaycan hərfləri fərq etmir: "tələbə10" → "TELEBE10". */
export function normalizePromoCode(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/\s/g, "")
    .replace(/ı/g, "i")
    .toUpperCase()
    .replace(/[ƏİÖÜÇŞĞ]/g, (c) => AZ_LETTERS[c])
    .slice(0, 20);
}

/** Kod bazada böyük hərflə saxlanır, ekranda kiçik hərflə göstərilir: "TELEBE10" → "telebe10". */
export const promoLabel = (code: string) => code.toLowerCase();

/** Kodun müştəriyə verdiyi güzəştlər: "Standart paketdə 500 məhsul, paketlərə 10% endirim". */
export function describePromo(promo: Pick<PlanPromo, "standardProducts" | "discountPercent">): string {
  return [
    promo.standardProducts ? `Standart paketdə ${promo.standardProducts} məhsul` : "",
    promo.discountPercent ? `bütün paketlərə ${promo.discountPercent}% endirim` : "",
  ]
    .filter(Boolean)
    .join(", ");
}

/** Nümunə səhifələrində (/hediyye/numune, /qeydiyyat/numune) işləyən kod; serverə sorğu getmir. */
export const SAMPLE_PROMO: PlanPromo = { code: "PROMO1", standardProducts: 500, discountPercent: 0 };

/** Admin panelində görünən kod. */
export interface AdminPromoCode {
  id: string;
  code: string;
  standardProducts: number | null;
  discountPercent: number;
  maxUses: number | null;
  usedCount: number;
  expiresAt: string | null;
  active: boolean;
  createdAt: string;
}
