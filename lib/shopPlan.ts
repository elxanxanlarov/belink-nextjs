import {
  EXPIRED_GRACE_DAYS,
  EXPIRING_SOON_DAYS,
  FREE_TRIAL_DAYS,
  LEGACY_GRACE_MAX_DAYS,
  MAX_PRODUCT_IMAGES,
  NOTICE_GRACE_DAYS,
  PLAN_LAUNCH_AT,
  PLAN_MONTH_LABELS,
  SHOP_PLANS,
  isPaidPlanId,
  planLimits,
  planPrice,
  type PaidPlanId,
  type PlanId,
  type PlanLimits,
  type PlanMonths,
  type PlanPromo,
  type StatsLevel,
} from "@/data/shopPlans";
import { contactModalData } from "@/data/modalData";
import { buildWhatsappUrl } from "@/lib/shopOrder";

const DAY_MS = 86_400_000;
/** Bakı il boyu UTC+4-dür. */
export const BAKU_OFFSET_MS = 4 * 3_600_000;

/**
 * free: ödənişsiz; legacyGrace: limitdən əvvəlki mağaza, güzəşt müddətində; active: ödənişli paket;
 * grace: paket bitib, əlavə günlər gedir; lifetime: köhnə müddətsiz premium;
 * trial: müştəri "14 gün ödənişsiz əldə et" düyməsinə basıb, 14 gün Standart paketin bütün imkanları açıqdır.
 */
export type PlanStatus = "free" | "trial" | "legacyGrace" | "active" | "grace" | "lifetime";

export interface PlanUser {
  isPremium?: boolean | null;
  plan?: string | null;
  planExpiresAt?: Date | string | null;
  planNoticeAt?: Date | string | null;
  trialStartedAt?: Date | string | null;
  giftClaimedAt?: Date | string | null;
  promoCode?: string | null;
  promoStandardProducts?: number | null;
  promoDiscountPercent?: number | null;
  createdAt: Date | string;
}

/** JSON ilə klientə ötürülə bilsin deyə tarixlər ISO sətirdir. */
export interface ResolvedPlan {
  plan: PlanId;
  status: PlanStatus;
  /** Limitlər artıq işə düşüb? */
  enforced: boolean;
  expiresAt: string | null;
  graceEndsAt: string | null;
  /** Ödənişsiz sınağın bitdiyi an; sınaq yoxdursa `null`. */
  trialEndsAt: string | null;
  /** Müştəri sınaqdan hələ istifadə etməyib və onu indi başlada bilər. */
  trialAvailable: boolean;
  /** Yeni məhsul/kateqoriya üçün limit; `null` — limitsiz. */
  limits: PlanLimits | null;
  /** İctimai mağazada görünən məhsul sayı; `null` — hamısı. */
  visibleLimit: number | null;
  /** Bir məhsulun şəkil sayı (yükləmə və mağazada göstərmə); limitlər işə düşməyibsə MAX_PRODUCT_IMAGES. */
  maxImages: number;
  hasPremium: boolean;
  hasCustomDesign: boolean;
  statsLevel: StatsLevel;
  statsDays: number;
  /** Hesaba tətbiq olunmuş promo kod. */
  promo: PlanPromo | null;
}

/** Prisma-da plan hesablamaq üçün lazım olan sahələr. */
export const PLAN_USER_SELECT = {
  isPremium: true,
  plan: true,
  planExpiresAt: true,
  planNoticeAt: true,
  trialStartedAt: true,
  giftClaimedAt: true,
  promoCode: true,
  promoStandardProducts: true,
  promoDiscountPercent: true,
  createdAt: true,
} as const;

const toDate = (value: Date | string | null | undefined): Date | null => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const plusDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** Paketlər və limitlər artıq işə düşüb? */
export function isPlansLaunched(now: Date = new Date()): boolean {
  const launch = toDate(PLAN_LAUNCH_AT);
  return launch !== null && now >= launch;
}

export function resolvePlan(
  user: PlanUser,
  now: Date = new Date(),
  launchAt: string | null = PLAN_LAUNCH_AT
): ResolvedPlan {
  const launch = toDate(launchAt);
  const enforced = launch !== null && now >= launch;
  const promo: PlanPromo | null = user.promoCode
    ? {
        code: user.promoCode,
        standardProducts: user.promoStandardProducts ?? null,
        discountPercent: user.promoDiscountPercent ?? 0,
      }
    : null;

  if (user.isPremium) {
    return {
      plan: "pro",
      status: "lifetime",
      enforced,
      expiresAt: null,
      graceEndsAt: null,
      trialEndsAt: null,
      trialAvailable: false,
      limits: null,
      visibleLimit: null,
      maxImages: MAX_PRODUCT_IMAGES,
      hasPremium: true,
      hasCustomDesign: true,
      statsLevel: "full",
      statsDays: SHOP_PLANS.pro.statsDays,
      promo,
    };
  }

  // Limitdən əvvəlki mağaza: mesajdan 7 gün və ya buraxılışdan 30 gün — hansı tezdirsə.
  let legacyGraceEnd: Date | null = null;
  const createdAt = toDate(user.createdAt);
  if (enforced && launch && createdAt && createdAt < launch) {
    legacyGraceEnd = plusDays(launch, LEGACY_GRACE_MAX_DAYS);
    const notice = toDate(user.planNoticeAt);
    if (notice) {
      const noticeEnd = plusDays(notice, NOTICE_GRACE_DAYS);
      if (noticeEnd < legacyGraceEnd) legacyGraceEnd = noticeEnd;
    }
  }
  const inLegacyGrace = legacyGraceEnd !== null && now < legacyGraceEnd;

  const expiresAt = toDate(user.planExpiresAt);
  if (isPaidPlanId(user.plan) && expiresAt) {
    const paidGraceEnd = plusDays(expiresAt, EXPIRED_GRACE_DAYS);
    if (now < paidGraceEnd) {
      const plan = SHOP_PLANS[user.plan];
      const limits = planLimits(user.plan, promo);
      return {
        plan: user.plan,
        status: now < expiresAt ? "active" : "grace",
        enforced,
        expiresAt: expiresAt.toISOString(),
        graceEndsAt: paidGraceEnd.toISOString(),
        trialEndsAt: null,
        trialAvailable: false,
        limits: enforced ? limits : null,
        visibleLimit: enforced && !inLegacyGrace ? limits.products : null,
        maxImages: enforced ? limits.images : MAX_PRODUCT_IMAGES,
        hasPremium: true,
        hasCustomDesign: user.plan === "pro",
        statsLevel: plan.statsLevel,
        statsDays: plan.statsDays,
        promo,
      };
    }
  }

  // Müştəri düyməyə basandan sonra 14 gün Standart paketi ödənişsiz istifadə edir: şablonlar, bannerlər,
  // Standart limitləri və statistikası. Sınaq bir dəfədir; bitəndə ödənişsiz paketə keçir (artıq məhsullar gizlənir, silinmir).
  const trialStart = toDate(user.trialStartedAt);
  const trialEnd = trialStart ? plusDays(trialStart, FREE_TRIAL_DAYS) : null;
  const inTrial = trialEnd !== null && now < trialEnd;
  const showLegacyGrace = inLegacyGrace && !inTrial;
  const base = inTrial ? SHOP_PLANS.standard : SHOP_PLANS.free;
  const baseLimits = planLimits(base.id, promo);
  return {
    plan: "free",
    status: inTrial ? "trial" : showLegacyGrace ? "legacyGrace" : "free",
    enforced,
    expiresAt: expiresAt ? expiresAt.toISOString() : null,
    graceEndsAt: showLegacyGrace && legacyGraceEnd ? legacyGraceEnd.toISOString() : null,
    trialEndsAt: inTrial && trialEnd ? trialEnd.toISOString() : null,
    // 2 aylıq hədiyyəni alan müştəriyə ayrıca 14 günlük sınaq təklif olunmur.
    trialAvailable: trialStart === null && !toDate(user.giftClaimedAt),
    limits: enforced ? baseLimits : null,
    visibleLimit: enforced && !inLegacyGrace ? baseLimits.products : null,
    maxImages: enforced ? baseLimits.images : MAX_PRODUCT_IMAGES,
    hasPremium: inTrial,
    hasCustomDesign: false,
    statsLevel: base.statsLevel,
    statsDays: base.statsDays,
    promo,
  };
}

/**
 * Mağazada göstəriləcək şəkillər: paketin limiti qədər, üz şəkli (imageUrl) həmişə qalır, sıra dəyişmir.
 * Bazadakı şəkillər silinmir; paket yüksələndə hamısı yenidən görünür.
 */
export function limitProductImages<T extends { imageUrl: string; images: string[] }>(product: T, max: number): T {
  if (product.images.length <= max) return product;
  let others = product.images.includes(product.imageUrl) ? max - 1 : max;
  const images = product.images.filter((url) => url === product.imageUrl || others-- > 0);
  return { ...product, images };
}

export function isOverLimit(plan: ResolvedPlan, products: number, categories: number): boolean {
  if (!plan.limits) return false;
  return products > plan.limits.products || categories > plan.limits.categories;
}

/** Təbrik/xəbərdarlıq mesajı yalnız ödənişsiz limiti keçmiş mağazalara çıxır. */
export function shouldShowPlanNotice(plan: ResolvedPlan, products: number, categories: number): boolean {
  return plan.plan === "free" && isOverLimit(plan, products, categories);
}

export function hiddenProductCount(plan: ResolvedPlan, products: number): number {
  return plan.visibleLimit === null ? 0 : Math.max(0, products - plan.visibleLimit);
}

/** Tarixə qalan günlər (yuxarı yuvarlaq), keçibsə 0. */
export function daysLeft(iso: string | null, now: Date = new Date()): number {
  const date = toDate(iso);
  return date ? Math.max(0, Math.ceil((date.getTime() - now.getTime()) / DAY_MS)) : 0;
}

export function isExpiringSoon(plan: ResolvedPlan, now: Date = new Date()): boolean {
  return plan.status === "active" && daysLeft(plan.expiresAt, now) <= EXPIRING_SOON_DAYS;
}

/** Bakı təqvimi ilə ay əlavə edir; ayın sonu daşmır (31 yanvar + 1 ay = 28/29 fevral). */
export function addMonths(date: Date, months: number): Date {
  const local = new Date(date.getTime() + BAKU_OFFSET_MS);
  const day = local.getUTCDate();
  const target = new Date(local);
  target.setUTCDate(1);
  target.setUTCMonth(target.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return new Date(target.getTime() - BAKU_OFFSET_MS);
}

/** Eyni paket vaxtından əvvəl uzadılırsa qalan günlər itmir; başqa paketə keçid bu gündən başlayır. */
export function nextPlanPeriod(
  user: Pick<PlanUser, "plan" | "planExpiresAt">,
  planId: PaidPlanId,
  months: PlanMonths,
  now: Date = new Date()
): { startsAt: Date; endsAt: Date } {
  const current = toDate(user.planExpiresAt);
  const startsAt = user.plan === planId && current && current > now ? current : now;
  return { startsAt, endsAt: addMonths(startsAt, months) };
}

const AZ_MONTHS = [
  "yanvar", "fevral", "mart", "aprel", "may", "iyun",
  "iyul", "avqust", "sentyabr", "oktyabr", "noyabr", "dekabr",
];

/** "30 dekabr 2026" — server və brauzerdə eyni nəticə verir. */
export function formatAzDate(value: Date | string | null | undefined): string {
  const date = toDate(value);
  if (!date) return "—";
  const local = new Date(date.getTime() + BAKU_OFFSET_MS);
  return `${local.getUTCDate()} ${AZ_MONTHS[local.getUTCMonth()]} ${local.getUTCFullYear()}`;
}

interface PlanCustomer {
  username?: string | null;
  shopName?: string | null;
  /** Promo kodun endirimi qiymətdə nəzərə alınsın. */
  plan?: Pick<ResolvedPlan, "promo">;
}

const belinkPhone = () => contactModalData.whatsappUrl;

const shopLine = (shop?: PlanCustomer | null) =>
  shop?.username ? `Mağaza: ${shop.shopName ? `${shop.shopName} — ` : ""}belink.az/${shop.username}` : "";

export function planOrderWhatsappUrl(planId: PaidPlanId, months: PlanMonths, shop?: PlanCustomer | null): string {
  return buildWhatsappUrl(
    belinkPhone(),
    [
      "Salam! Belink paketi almaq istəyirəm.",
      `Paket: ${SHOP_PLANS[planId].name}, ${PLAN_MONTH_LABELS[months]} — ${planPrice(planId, months, shop?.plan?.promo?.discountPercent)} AZN`,
      shopLine(shop),
    ]
      .filter(Boolean)
      .join("\n")
  );
}

export function customPlanWhatsappUrl(shop?: PlanCustomer | null): string {
  return buildWhatsappUrl(
    belinkPhone(),
    ["Salam! 500-dən çox məhsulum üçün fərdi paket barədə danışmaq istəyirəm.", shopLine(shop)].filter(Boolean).join("\n")
  );
}

export function customDesignWhatsappUrl(shop?: PlanCustomer | null): string {
  return buildWhatsappUrl(
    belinkPhone(),
    [
      "Salam! Mağazam üçün xüsusi dizayn sifariş etmək istəyirəm.",
      shopLine(shop),
      "Loqo, rəng və istəklərimi bu söhbətdə göndərirəm.",
    ]
      .filter(Boolean)
      .join("\n")
  );
}
