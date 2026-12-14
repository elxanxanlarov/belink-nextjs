import { getShopDemo } from "@/data/shopDemos";
import { EARLY_GIFT, recommendPlan, type PlanPromo } from "@/data/shopPlans";
import { addMonths, resolvePlan, type PlanUser, type ResolvedPlan } from "@/lib/shopPlan";
import type { DashboardProduct, UserProfileData } from "@/types";

const DAY_MS = 86_400_000;

/** Admin "Müştəri görünüşü" bölməsindəki vəziyyətlər. */
export const PREVIEW_STATES = [
  { id: "notice", label: "İlk giriş", hint: "Limiti keçən müştəri ilk dəfə daxil olur, təbrik mesajı çıxır." },
  { id: "countdown", label: "Geri sayım", hint: "Mesajı 4 gün əvvəl görüb, 3 gün qalıb. Bütün məhsullar hələ görünür." },
  { id: "hidden", label: "Müddət bitib", hint: "Mağazada ən yeni 30 məhsul görünür, qalanı panelda “Gizli” nişanlıdır." },
  { id: "addProduct", label: "31-ci məhsul", hint: "Limit dolub, müştəri yeni məhsul əlavə etmək istəyir." },
  { id: "addCategory", label: "6-cı kateqoriya", hint: "Limit dolub, müştəri yeni kateqoriya yaratmaq istəyir." },
  { id: "newShop", label: "Yeni mağaza", hint: "Təzə qeydiyyat: ödənişsiz paket, 14 günlük sınaq düyməsi görünür." },
  { id: "trialActive", label: "Sınaq aktiv", hint: "14 günlük sınaq 4 gün əvvəl başlayıb, 10 gün qalıb." },
  { id: "trialEnding", label: "Sınaq bitir", hint: "Sınağın bitməsinə 2 gün qalıb." },
  { id: "trialEnded", label: "Sınaq bitib", hint: "Sınaq bitib, mağaza ödənişsiz paketdədir; artıq məhsullar gizlidir." },
  { id: "active", label: "Paket aktiv", hint: "Uyğun paket alıb, bitməyə 20 gün var. Hər şey açıqdır." },
  { id: "expiring", label: "Bitməyə az qalıb", hint: "Paketin bitməsinə 4 gün qalıb." },
  { id: "grace", label: "5 günlük möhlət", hint: "Paket 2 gün əvvəl bitib, hər şey hələ işləyir." },
  { id: "giftActive", label: "Hədiyyə aktiv", hint: `İlk müştəri ${EARLY_GIFT.months} aylıq Standart hədiyyəni aktiv edib.` },
  { id: "giftExpiring", label: "Hədiyyə bitir", hint: "Hədiyyənin bitməsinə 4 gün qalıb." },
  { id: "giftEnded", label: "Hədiyyə bitib", hint: "Hədiyyə və 5 günlük möhlət bitib, mağaza ödənişsiz paketdədir." },
  { id: "lifetime", label: "İndiki premium", hint: "Müddətsiz premium mağaza: heç bir mesaj və limit görmür." },
] as const;

export type PreviewStateId = (typeof PREVIEW_STATES)[number]["id"];

export const isPreviewStateId = (value: unknown): value is PreviewStateId =>
  PREVIEW_STATES.some((s) => s.id === value);

/** Seçilmiş vəziyyəti real qayda mühərriki ilə hesablayır; bazaya heç nə yazmır. */
export function previewPlan(
  state: PreviewStateId,
  products: number,
  categories: number,
  now: Date = new Date(),
  promo: PlanPromo | null = null
): ResolvedPlan {
  const promoFields = promo && {
    promoCode: promo.code,
    promoStandardProducts: promo.standardProducts,
    promoDiscountPercent: promo.discountPercent,
  };
  const days = (n: number) => new Date(now.getTime() + n * DAY_MS);
  const base: PlanUser = { createdAt: days(-200), isPremium: false, plan: null, planExpiresAt: null, ...promoFields };
  const paid = recommendPlan(products, categories) ?? "pro";
  const launch = days(-15).toISOString();
  // Hədiyyə buraxılışdan sonra verilir: köhnə mağazanın 30 günlük güzəşti artıq bitmiş olur.
  const giftLaunch = days(-70).toISOString();
  const gift = (expiresAt: Date) =>
    resolvePlan({ ...base, plan: EARLY_GIFT.plan, planExpiresAt: expiresAt, giftClaimedAt: days(-1) }, now, giftLaunch);

  switch (state) {
    case "notice":
      return resolvePlan({ ...base, planNoticeAt: now }, now, launch);
    case "countdown":
    case "addProduct":
    case "addCategory":
      return resolvePlan({ ...base, planNoticeAt: days(-4) }, now, launch);
    case "hidden":
      return resolvePlan({ ...base, planNoticeAt: days(-10) }, now, launch);
    case "newShop":
      return resolvePlan({ createdAt: days(-1), ...promoFields }, now, launch);
    case "trialActive":
      return resolvePlan({ createdAt: days(-5), trialStartedAt: days(-4) }, now, launch);
    case "trialEnding":
      return resolvePlan({ createdAt: days(-13), trialStartedAt: days(-12) }, now, launch);
    case "trialEnded":
      return resolvePlan({ createdAt: days(-21), trialStartedAt: days(-20) }, now, launch);
    case "active":
      return resolvePlan({ ...base, plan: paid, planExpiresAt: days(20), planNoticeAt: days(-10) }, now, launch);
    case "expiring":
      return resolvePlan({ ...base, plan: paid, planExpiresAt: days(4), planNoticeAt: days(-10) }, now, launch);
    case "grace":
      return resolvePlan({ ...base, plan: paid, planExpiresAt: days(-2), planNoticeAt: days(-10) }, now, launch);
    case "giftActive":
      return gift(addMonths(now, EARLY_GIFT.months));
    case "giftExpiring":
      return gift(days(4));
    case "giftEnded":
      return gift(days(-8));
    case "lifetime":
      return resolvePlan({ ...base, isPremium: true }, now, launch);
  }
}

/** Say ilə verilmiş nümunə mağaza; məhsullar demo şəkillərdən təkrarlanır. */
export function sampleShop(
  products: number,
  categories: number
): { profile: Omit<UserProfileData, "plan">; products: DashboardProduct[] } {
  const demo = getShopDemo("vitrin")!.products;
  const now = Date.now();
  return {
    profile: {
      id: "preview",
      name: "Aysel Məmmədova",
      username: "ayselflowers",
      shopName: "Aysel Flowers",
      whatsappPhone: "+994500000000",
      shopTemplate: "classic",
      banners: [],
      productCount: products,
      categoryCount: categories,
    },
    products: Array.from({ length: products }, (_, i) => {
      const source = demo[i % demo.length];
      const cat = categories > 0 ? i % categories : null;
      const createdAt = new Date(now - i * 3_600_000).toISOString();
      return {
        id: `preview-${i}`,
        title: source.title,
        price: source.price,
        imageUrl: source.imageUrl,
        images: [source.imageUrl],
        description: source.description,
        userId: "preview",
        categoryId: cat === null ? null : `cat-${cat}`,
        category: cat === null ? null : { id: `cat-${cat}`, name: `Kateqoriya ${cat + 1}`, userId: "preview", createdAt },
        createdAt,
      };
    }),
  };
}

// ───────────────────────── Ssenarilər (yan-yana telefonlar) ─────────────────────────

export type PreviewScreenKind = "dashboard" | "onboarding" | "gift";

export interface PreviewScreen {
  label: string;
  hint: string;
  kind: PreviewScreenKind;
  params: Record<string, string>;
}

export interface PreviewFlow {
  id: string;
  label: string;
  description: string;
  screens: PreviewScreen[];
}

const dash = (label: string, hint: string, params: Record<string, string>): PreviewScreen => ({
  label,
  hint,
  kind: "dashboard",
  params,
});
const onb = (label: string, hint: string, step: string): PreviewScreen => ({ label, hint, kind: "onboarding", params: { step } });
const gift = (label: string, hint: string, state: string): PreviewScreen => ({ label, hint, kind: "gift", params: { state } });

export const PREVIEW_FLOWS: PreviewFlow[] = [
  {
    id: "new",
    label: "Yeni müştəri",
    description: "Google ilə qeydiyyatdan keçir, mağazanı addım-addım qurur və panelə düşür.",
    screens: [
      onb("İstifadəçi adı", "Google ilə daxil olandan sonra ilk çıxan pəncərə: belink.az/ad.", "username"),
      onb("Mağaza adı", "1/4: profil şəkli, mağazanın adı və qısa təsviri.", "0"),
      onb("Dizayn", "2/4: şablon seçimi. Ödənişli şablonlar kilidlidir.", "1"),
      onb("Əlaqə", "3/4: WhatsApp nömrəsi və sosial şəbəkələr (menyudan seçilir).", "2"),
      onb("İlk məhsul", "4/4: paneldəki kimi məhsul forması: şəkillər, ad, qiymət, kateqoriya.", "3"),
      onb("Mağaza hazırdır", "Təbrik, hazırkı paket və «Paketlərə bax» düyməsi.", "done"),
      dash("Panel", "Panelə ilk giriş: 1 məhsul, ödənişsiz paket.", { state: "newShop", tab: "products", products: "1", categories: "0" }),
      dash("Paketlər", "Paketlər bölməsi: 14 gün ödənişsiz düyməsi.", { state: "newShop", tab: "plans", products: "1", categories: "0" }),
    ],
  },
  {
    id: "trial",
    label: "14 gün sınaq",
    description: "Yeni müştəri sınağı başladır, 14 gün Standart paketlə işləyir, sonra ödənişsiz paketə keçir.",
    screens: [
      dash("Sınağı başladır", "“14 gün ödənişsiz əldə et” düyməsinə basın, nə dəyişdiyinə baxın.", { state: "newShop", tab: "plans", products: "6", categories: "2" }),
      dash("Sınaq aktiv", "10 gün qalıb: Standart paketin bütün imkanları açıqdır.", { state: "trialActive", tab: "plans", products: "12", categories: "3" }),
      dash("Dizaynı qur", "“Şablon seç”-dən sonra: şablon → rəng → banner addım-addım. Gəzib baxın.", { state: "trialActive", tab: "design", products: "12", categories: "3", setup: "1" }),
      dash("Dizayn bölməsi", "Sınaqda bütün şablonlar və bannerlər açıqdır.", { state: "trialActive", tab: "design", products: "12", categories: "3" }),
      dash("2 gün qalıb", "Sınağın bitməsinə 2 gün qalıb.", { state: "trialEnding", tab: "products", products: "40", categories: "4" }),
      dash("Sınaq bitdi", "Ödənişsiz paket: 30 məhsul görünür, qalanı gizlidir (silinmir).", { state: "trialEnded", tab: "products", products: "40", categories: "4" }),
      dash("Alıcı nə görür", "Sınaq bitəndən sonra alıcının gördüyü mağaza.", { state: "trialEnded", tab: "shop", products: "40", categories: "4" }),
    ],
  },
  {
    id: "buy",
    label: "Paket alır",
    description: "Müştəri paket seçir, karta köçürüb çeki göndərir, siz təsdiqləyirsiniz.",
    screens: [
      dash("Paket seçimi", "Paketlər və müddətlər. “Sifariş et” ödəniş pəncərəsini açır.", { state: "trialEnded", tab: "plans", products: "40", categories: "4" }),
      dash("Ödəniş", "Kart nömrəsi və çek yükləmə. “Təsdiqə göndər”-ə basıb yoxlayın.", { state: "trialEnded", tab: "plans", products: "40", categories: "4", checkout: "standard-1" }),
      dash("Çek yoxlanılır", "Çek göndərilib, təsdiq gözlənilir.", { state: "trialEnded", tab: "plans", products: "40", categories: "4", pending: "1" }),
      dash("Paket aktiv", "Siz təsdiqləyəndən sonra: paket aktivdir.", { state: "active", tab: "plans", products: "40", categories: "4" }),
      dash("Dizayn", "Dizayn bölməsində “Addım-addım qur” kartı.", { state: "active", tab: "design", products: "40", categories: "4" }),
      dash("Bitməyə az qalıb", "Bitməyə 4 gün qalıb: uzatma xatırlatması.", { state: "expiring", tab: "products", products: "40", categories: "4" }),
    ],
  },
  {
    id: "early",
    label: "İlk müştəri (hədiyyə)",
    description: `Köhnə müştəri mesajdakı linkə daxil olur və ${EARLY_GIFT.months} aylıq Standart hədiyyəni aktiv edir.`,
    screens: [
      gift("Linkə daxil olur", "Giriş etməyibsə: Google ilə daxil ol.", "signin"),
      gift("Hədiyyə", "Giriş edib: “Hədiyyəni aktiv et” düyməsi.", "offer"),
      gift("Aktiv edildi", "Bir basışdan sonra: hədiyyə aktivdir.", "claimed"),
      dash("Dizaynı qur", "“Şablon seç”-dən sonra: Klassik seçilidir, istənilən şablonu seçib davam edir.", { state: "giftActive", tab: "design", products: "80", categories: "8", setup: "1" }),
      dash("Panel", "Hədiyyə aktiv: Standart paket.", { state: "giftActive", tab: "products", products: "80", categories: "8" }),
      dash("Paketlər", "Paketlər bölməsində hədiyyənin bitmə tarixi.", { state: "giftActive", tab: "plans", products: "80", categories: "8" }),
      dash("Bitməyə 4 gün", "Hədiyyə bitmək üzrədir: paket almaq təklifi.", { state: "giftExpiring", tab: "products", products: "80", categories: "8" }),
      dash("Hədiyyə bitdi", "Ödənişsiz paketə keçib: artıq məhsullar gizlidir (silinmir).", { state: "giftEnded", tab: "products", products: "80", categories: "8" }),
      gift("Yeni hesab girsə", "Hədiyyə tarixindən sonra açılan hesab linkə girsə.", "notEligible"),
    ],
  },
  {
    id: "limits",
    label: "Limitlər",
    description: "Paket almayan böyük mağaza: xəbərdarlıq, geri sayım və limit pəncərələri.",
    screens: [
      dash("İlk giriş", "Limiti keçən mağazaya təbrik mesajı.", { state: "notice", tab: "products", products: "159", categories: "20" }),
      dash("Geri sayım", "3 gün qalıb, hər şey hələ görünür.", { state: "countdown", tab: "products", products: "159", categories: "20" }),
      dash("Müddət bitdi", "30 məhsul görünür, qalanı gizli.", { state: "hidden", tab: "products", products: "159", categories: "20" }),
      dash("31-ci məhsul", "Yeni məhsul əlavə etmək istəyir.", { state: "addProduct", tab: "products", products: "159", categories: "20" }),
      dash("6-cı kateqoriya", "Yeni kateqoriya yaratmaq istəyir.", { state: "addCategory", tab: "products", products: "159", categories: "20" }),
      dash("Alıcı nə görür", "Müddət bitəndən sonra alıcının gördüyü mağaza.", { state: "hidden", tab: "shop", products: "159", categories: "20" }),
    ],
  },
];

export function previewScreenSrc(secretId: string, screen: PreviewScreen): string {
  const base = `/admin-panel/${secretId}/preview`;
  const path = screen.kind === "dashboard" ? base : `${base}/${screen.kind}`;
  return `${path}?${new URLSearchParams(screen.params)}`;
}
