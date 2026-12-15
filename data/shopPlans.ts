// Mağaza paketlərinin vahid mənbəyi: limit, qiymət və müddətlər yalnız burada dəyişdirilir.
// s
export type PlanId = "free" | "standard" | "pro";
export type PaidPlanId = Exclude<PlanId, "free">;
export type PlanMonths = 1 | 3 | 6 | 12;

/** Statistikanın dərinliyi: basic — baxış sayı; standard — klik və top məhsullar; full — hər şey. */
export type StatsLevel = "basic" | "standard" | "full";

export interface PlanLimits {
  products: number;
  categories: number;
  /** Bir məhsula yüklənə bilən şəkil sayı. */
  images: number;
}

export interface ShopPlan {
  id: PlanId;
  name: string;
  tagline: string;
  limits: PlanLimits;
  statsLevel: StatsLevel;
  statsDays: number;
  prices: Record<PlanMonths, number> | null;
  features: string[];
}

/**
 * Limitlərin işə düşdüyü an (Bakı vaxtı ilə). `null` olanda heç bir limit tətbiq olunmur
 * və müştəriyə mesaj çıxmır. Buraxılış günü tarix yazılır, məs: "2026-12-10T00:00:00+04:00".
 */
export const PLAN_LAUNCH_AT: string | null = "2026-12-16T00:00:00+04:00";

/** Xəbərdarlığı görən köhnə mağazaya verilən vaxt. */
export const NOTICE_GRACE_DAYS = 7;
/** Panelə heç girməyən köhnə mağaza üçün buraxılışdan ən çox bu qədər gün. */
export const LEGACY_GRACE_MAX_DAYS = 30;
/** Ödənişli paket bitəndən sonra hər şeyin işlədiyi əlavə günlər. */
export const EXPIRED_GRACE_DAYS = 5;
/** Qeydiyyatdan sonra bu qədər gün Standart paket ödənişsiz sınanır; sonra mağaza ödənişsiz paketə (Klassik dizayn) keçir. */
export const FREE_TRIAL_DAYS = 14;
/**
 * İlk müştərilərə hədiyyə: `registeredBefore` tarixindən əvvəl qeydiyyatdan keçənlər belink.az/hediyye linkində
 * Standart paketi `months` ay ödənişsiz aktiv edə bilər (bir dəfə). `claimUntil` — son aktivləşdirmə tarixi (`null`: limitsiz).
 * Admin eyni hədiyyəni paneldən istənilən müştəriyə verə bilər, bu tarixlər ona aid deyil.
 */
export const EARLY_GIFT = {
  plan: "standard" as const,
  months: 2,
  registeredBefore: "2026-12-15T00:00:00+04:00",
  claimUntil: null as string | null,
};

/** Hədiyyənin ödəniş qeydində `staffEmail` bununla başlayır. */
export const GIFT_STAFF = "hədiyyə";

/** Paketlər işə düşməmişdən əvvəlki son gün göstərilən qeyd; başqa vaxt `null`. */
export function planLaunchNote(now: Date = new Date()): string | null {
  if (!PLAN_LAUNCH_AT) return null;
  const left = new Date(PLAN_LAUNCH_AT).getTime() - now.getTime();
  if (left <= 0 || left > 86_400_000) return null;
  return "Qeyd: mağazanız Bakı vaxtı ilə 15 dekabr saat 23:00-dək hal-hazırkı vəziyyətində qalacaq. Paketlər bundan sonra işə düşür. Hədiyyəni aktiv etsəniz, Standart paketiniz aktiv olacaq.";
}

/**
 * İlk müştərilərə WhatsApp/Instagram-da göndəriləcək hazır mesaj (admin → Müştəri görünüşü → İlk müştəri).
 * `promo`: müştəriyə ayrıca promo kod da verilirsə.
 */
export function earlyGiftMessage(siteUrl = "belink.az", promo?: { code: string; products: number }): string {
  const note = planLaunchNote();
  const s = SHOP_PLANS.standard;
  return [
    "Salam! 👋 Belink komandasından yazırıq.",
    "",
    `Bizimlə ilk gündən olduğunuz üçün təşəkkür edirik. Sizə ${EARLY_GIFT.months} aylıq Standart paketi hədiyyə edirik 🎁`,
    "",
    `✅ ${s.limits.products} məhsul, hər məhsula ${s.limits.images} şəkil`,
    "✅ Bütün hazır şablonlar və rəng palitraları",
    "✅ Mağazanın yuxarısında reklam bannerləri (endirim, yeni kolleksiya)",
    `✅ ${s.statsDays} günlük statistika: baxışlar, səbətə atılanlar, WhatsApp klikləri`,
    "",
    `Aktiv etmək üçün linkə daxil olub "Hədiyyəni aktiv et" düyməsinə basın:`,
    `👉 ${siteUrl}/hediyye`,
    "",
    ...(promo
      ? [`🎟 Sizə özəl promo kod: ${promo.code}. Həmin səhifədə "Promo kod" yerinə yazın, Standart paketdə ${promo.products} məhsula qədər əlavə edə biləcəksiniz.`, ""]
      : []),
    ...(note ? [note, ""] : []),
    `Hədiyyə ${EARLY_GIFT.months} ay sonra avtomatik bitir, heç bir ödəniş tələb olunmur. Məhsullarınız heç vaxt silinmir.`,
    "",
    "Bütün paketlərə, imkanlara və qiymətlərə burada baxa bilərsiniz:",
    `👉 ${siteUrl}/paketler?hediyye=1`,
    "",
    "Sualınız olsa, bu nömrəyə yazın 🙂",
  ].join("\n");
}

/** Paketin bitməsinə bu qədər gün qalmış xəbərdarlıq göstərilir. */
export const EXPIRING_SOON_DAYS = 7;

/** Paketlərdən asılı olmayaraq bir məhsulun ən çox şəkil sayı (limitlər işə düşməmiş də bu qədərdir). */
export const MAX_PRODUCT_IMAGES = 8;

export const PLAN_MONTHS: PlanMonths[] = [1, 3, 6, 12];
export const PLAN_MONTH_LABELS: Record<PlanMonths, string> = { 1: "1 ay", 3: "3 ay", 6: "6 ay", 12: "1 il" };

export const SHOP_PLANS: Record<PlanId, ShopPlan> = {
  free: {
    id: "free",
    name: "Ödənişsiz",
    tagline: "Əsas mağaza, Klassik dizayn",
    limits: { products: 30, categories: 5, images: 1 },
    statsLevel: "basic",
    statsDays: 7,
    prices: null,
    features: [
      "30 məhsul, hər məhsula 1 şəkil",
      "5 kateqoriya",
      "Səbət və WhatsApp ilə sifariş",
      "Klassik dizayn (şablon və reklam bannerləri yoxdur)",
      "Son 7 günün baxış sayı",
    ],
  },
  standard: {
    id: "standard",
    name: "Standart",
    tagline: "Böyüyən mağazalar üçün",
    limits: { products: 300, categories: 30, images: 5 },
    statsLevel: "standard",
    statsDays: 30,
    prices: { 1: 9, 3: 25, 6: 45, 12: 80 },
    features: [
      "300 məhsul, hər məhsula 5 şəkilə qədər",
      "30 kateqoriya",
      "Bütün hazır şablonlar və rəng palitraları",
      "Mağazanın yuxarısında 5-ə qədər reklam şəkli: endirim, yeni kolleksiya, bayram afişası (avtomatik dəyişən slayder)",
      "30 günlük statistika: baxışlar, ziyarətçilər, səbətə atılanlar və WhatsApp klikləri",
      "Ən çox baxılan 5 məhsul",
    ],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Böyük kataloqlar və brendlər üçün",
    limits: { products: 500, categories: 100, images: 8 },
    statsLevel: "full",
    statsDays: 365,
    prices: { 1: 15, 3: 40, 6: 75, 12: 135 },
    features: [
      "500 məhsul, hər məhsula 8 şəkilə qədər",
      "100 kateqoriya",
      "Standart paketdəki hər şey",
      "12 aylıq tam statistika: hər məhsulun baxış, səbət və WhatsApp nəticələri",
      "Müştərilərin haradan gəldiyi: Instagram, TikTok, Facebook, WhatsApp, Google",
    ],
  },
};

export const PAID_PLANS: ShopPlan[] = [SHOP_PLANS.standard, SHOP_PLANS.pro];

export function isPaidPlanId(value: unknown): value is PaidPlanId {
  return value === "standard" || value === "pro";
}

export function isPlanMonths(value: unknown): value is PlanMonths {
  return value === 1 || value === 3 || value === 6 || value === 12;
}

/** Müştərinin hesabına tətbiq olunmuş promo kodun güzəştləri. */
export interface PlanPromo {
  code: string;
  /** Standart paketdə məhsul limiti; `null` — dəyişmir. */
  standardProducts: number | null;
  /** Bütün paketlərə endirim faizi. */
  discountPercent: number;
}

const roundPrice = (value: number) => Math.round(value * 100) / 100;

export function planPrice(planId: PaidPlanId, months: PlanMonths, discountPercent = 0): number {
  return roundPrice((SHOP_PLANS[planId].prices![months] * (100 - discountPercent)) / 100);
}

/** Paketin limitləri, promo kodun Standart güzəşti nəzərə alınmaqla. */
export function planLimits(planId: PlanId, promo?: PlanPromo | null): PlanLimits {
  const { limits } = SHOP_PLANS[planId];
  if (planId !== "standard" || !promo?.standardProducts) return limits;
  return { ...limits, products: Math.max(limits.products, promo.standardProducts) };
}

/** Paketin imkan siyahısı; promo kod Standartın məhsul sayını dəyişirsə birinci sətir də dəyişir. */
export function planFeatures(planId: PlanId, promo?: PlanPromo | null): string[] {
  const { features, limits: base } = SHOP_PLANS[planId];
  const limits = planLimits(planId, promo);
  if (limits.products === base.products) return features;
  return [`${limits.products} məhsul, hər məhsula ${limits.images} şəkilə qədər`, ...features.slice(1)];
}

/** Paket səhifələrində Standartın yanında göstərilən ödənişsiz təklif. */
export type PlanOffer = "trial" | "gift" | "giftClaimed";

export function planOfferLabel(offer: PlanOffer): string {
  if (offer === "trial") return `${FREE_TRIAL_DAYS} gün ödənişsiz sına`;
  if (offer === "gift") return `${EARLY_GIFT.months} ay sizə özəl hədiyyə`;
  return `${EARLY_GIFT.months} ay hədiyyəniz aktivdir`;
}

/** Aylıq qiymətlə müqayisədə neçə AZN qənaət olunur. */
export function planSaving(planId: PaidPlanId, months: PlanMonths, discountPercent = 0): number {
  return roundPrice(planPrice(planId, 1) * months - planPrice(planId, months, discountPercent));
}

/** Pro kartında ayrıca hədiyyə kimi göstərilən özəl dizayn təklifi. */
export const CUSTOM_DESIGN_GIFT = {
  title: "Hədiyyə: sizə özəl dizayn",
  text: "Mağazanıza uyğun dizayn sizin üçün sıfırdan yığılır: istədiyiniz rənglər, üslub və quruluş. 24 saat ərzində hazır olur.",
  condition: "Bütün Pro paketlərə hədiyyədir",
} as const;

/** Xüsusi dizayn bütün Pro paketlərə (istənilən müddət) daxildir. */
export function includesCustomDesign(planId: PaidPlanId): boolean {
  return planId === "pro";
}

/** Sayğaclara uyğun ən kiçik ödənişli paket; heç biri çatmırsa `null` (fərdi əlaqə). */
export function recommendPlan(products: number, categories: number, promo?: PlanPromo | null): PaidPlanId | null {
  const fit = PAID_PLANS.find((p) => products <= planLimits(p.id, promo).products && categories <= p.limits.categories);
  return fit ? (fit.id as PaidPlanId) : null;
}
