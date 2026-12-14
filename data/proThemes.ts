import type { ShopPalette, ShopTemplate, ShopTemplateShape } from "@/types";

// Peşəkar link-in-bio şablonları: stikersiz, hər biri ayrıca kompozisiya
// (components/shop/storefront/pro/ProLayout.tsx). Nümunə profillər data/shopDemos.ts-dədir.

const SANS = "var(--font-jakarta), system-ui, sans-serif";
const SERIF = "var(--font-serif-display), Georgia, serif";
const MONO = "var(--font-mono-pro), ui-monospace, monospace";

const shape = (s: Partial<ShopTemplateShape>): ShopTemplateShape => ({
  radius: "20px",
  buttonRadius: "999px",
  headingFont: SANS,
  headingTransform: "none",
  headingSpacing: "-0.02em",
  ...s,
});

const p = (
  id: string,
  name: string,
  bg: string,
  text: string,
  muted: string,
  accent: string,
  accentText: string,
  extra: Partial<ShopPalette> = {}
): ShopPalette => ({
  id,
  name,
  bg,
  surface: "#ffffff",
  border: "rgba(0,0,0,0.08)",
  text,
  muted,
  accent,
  accentText,
  ...extra,
});

const STUDIO_TEMPLATES: ShopTemplate[] = [
  {
    id: "pro-editorial",
    name: "Editorial",
    description: "Jurnal üslubu: iri serif başlıq, nazik xətlər və geniş boşluq. Butik, dizayner və kafe üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "editorial" },
    shape: shape({ radius: "4px", buttonRadius: "0px", headingFont: SERIF, headingSpacing: "-0.01em" }),
    palettes: [
      p("krem", "Krem", "#f3ede3", "#2a2420", "#7a6e63", "#2a2420", "#f3ede3", { border: "rgba(42,36,32,0.18)", surface: "#ebe3d6" }),
      p("terrakota", "Terrakota", "#f1e4d8", "#4a2516", "#94634c", "#b5532f", "#ffffff", { border: "rgba(74,37,22,0.2)", surface: "#ead6c5" }),
      p("zeytun", "Zeytun", "#ecebe0", "#2c3121", "#6f7460", "#56603b", "#ffffff", { border: "rgba(44,49,33,0.2)", surface: "#e1e0d1" }),
      p("gece", "Gecə", "#171512", "#f1ebe1", "#a59c8f", "#e3c58f", "#171512", { border: "rgba(241,235,225,0.18)", surface: "#211e1a" }),
    ],
  },
  {
    id: "pro-cover",
    name: "Üz qabığı",
    description: "Səhifənin yuxarısında tam enli foto, adınız fotonun üstündə. Brend və foto çəkən mağazalar üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "cover" },
    shape: shape({ radius: "22px" }),
    palettes: [
      p("qum", "Qum", "#f7f3ee", "#1f1a15", "#776c61", "#1f1a15", "#ffffff"),
      p("okean", "Okean", "#eef3f6", "#0f2533", "#5b7183", "#0e6ba8", "#ffffff"),
      p("qara", "Qara", "#0e0e0f", "#f4f4f5", "#a1a1aa", "#ffffff", "#0e0e0f", { surface: "#1a1a1c", border: "rgba(255,255,255,0.1)" }),
      p("gul", "Gül", "#fbf1f1", "#3a1d22", "#8e6369", "#c2415a", "#ffffff"),
    ],
  },
  {
    id: "pro-bento",
    name: "Bento",
    description: "Linklər və məhsullar müxtəlif ölçülü kafellərdə. Müasir, səliqəli, çox məlumatlı profillər üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "bento" },
    shape: shape({ radius: "28px", buttonRadius: "18px", headingSpacing: "-0.03em" }),
    palettes: [
      p("ag", "Ağ", "#f0f0ee", "#111111", "#6b6b6b", "#111111", "#ffffff"),
      p("nane", "Nanə", "#e9f2ee", "#0f2a20", "#557064", "#1a7a4a", "#ffffff"),
      p("saftali", "Şaftalı", "#f8ece4", "#3a2216", "#8a6a5a", "#e8743b", "#ffffff"),
      p("qrafit", "Qrafit", "#111214", "#f2f2f3", "#9b9ca1", "#d7ff5a", "#111214", { surface: "#1c1d20", border: "rgba(255,255,255,0.08)" }),
    ],
  },
  {
    id: "pro-glass",
    name: "Şüşə",
    description: "Bulanıq foto fon üzərində buzlu şüşə kart. Gözəllik, moda və yaradıcı profillər üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "glass" },
    shape: shape({ radius: "26px" }),
    palettes: [
      p("gece", "Gecə", "#0d0f14", "#ffffff", "rgba(255,255,255,0.72)", "#ffffff", "#0d0f14", {
        surface: "rgba(255,255,255,0.12)",
        border: "rgba(255,255,255,0.22)",
        backdrop: "linear-gradient(180deg, rgba(8,10,16,0.35), rgba(8,10,16,0.75))",
      }),
      p("gunbatimi", "Gün batımı", "#2a1410", "#ffffff", "rgba(255,255,255,0.75)", "#ffb38a", "#2a1410", {
        surface: "rgba(255,255,255,0.14)",
        border: "rgba(255,255,255,0.25)",
        backdrop: "linear-gradient(180deg, rgba(120,40,20,0.35), rgba(40,10,20,0.78))",
      }),
      p("deniz", "Dəniz", "#0b1c24", "#ffffff", "rgba(255,255,255,0.75)", "#8ee3f5", "#0b1c24", {
        surface: "rgba(255,255,255,0.13)",
        border: "rgba(255,255,255,0.24)",
        backdrop: "linear-gradient(180deg, rgba(10,60,80,0.35), rgba(5,20,30,0.8))",
      }),
    ],
  },
  {
    id: "pro-noir",
    name: "Mono",
    description: "Qara fon, monospace yazı, nömrələnmiş kontur linklər. Musiqi, texnologiya və streetwear üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "noir" },
    shape: shape({ radius: "0px", buttonRadius: "0px", headingFont: MONO, headingTransform: "uppercase", headingSpacing: "0.02em" }),
    palettes: [
      p("klassik", "Klassik", "#0a0a0a", "#f5f5f5", "#8a8a8a", "#f5f5f5", "#0a0a0a", { surface: "#141414", border: "rgba(255,255,255,0.16)" }),
      p("neon", "Neon", "#0a0a0a", "#f5f5f5", "#8a8a8a", "#c6ff3d", "#0a0a0a", { surface: "#141414", border: "rgba(198,255,61,0.28)" }),
      p("qirmizi", "Qırmızı", "#0a0a0a", "#f5f5f5", "#8a8a8a", "#ff4d2e", "#0a0a0a", { surface: "#141414", border: "rgba(255,77,46,0.3)" }),
      p("kagiz", "Kağız", "#efede8", "#0a0a0a", "#6b6b6b", "#0a0a0a", "#efede8", { surface: "#e5e2db", border: "rgba(0,0,0,0.2)" }),
    ],
  },
  {
    id: "pro-pastel",
    name: "Pastel",
    description: "Yumşaq rəng keçidli fon və ağ yumru kartlar. Uşaq, şirniyyat və hədiyyə mağazaları üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "pastel" },
    shape: shape({ radius: "26px" }),
    palettes: [
      p("saftali", "Şaftalı", "#fdf0ea", "#3b2a24", "#8c736a", "#f07b5a", "#ffffff", {
        backdrop:
          "radial-gradient(70% 50% at 0% 0%, #ffd9c7 0%, transparent 70%), radial-gradient(70% 50% at 100% 30%, #ffe9b8 0%, transparent 70%), radial-gradient(80% 60% at 50% 100%, #ffd1dc 0%, transparent 70%), #fff5f0",
      }),
      p("nane", "Nanə", "#edf8f3", "#173328", "#5d7a6d", "#1f9d6c", "#ffffff", {
        backdrop:
          "radial-gradient(70% 50% at 0% 0%, #c8f1df 0%, transparent 70%), radial-gradient(70% 50% at 100% 30%, #d4ecff 0%, transparent 70%), radial-gradient(80% 60% at 50% 100%, #e6f7c8 0%, transparent 70%), #f4fbf8",
      }),
      p("sema", "Səma", "#eef4fd", "#172640", "#5c6d8a", "#3b74e0", "#ffffff", {
        backdrop:
          "radial-gradient(70% 50% at 0% 0%, #cfe0ff 0%, transparent 70%), radial-gradient(70% 50% at 100% 30%, #d6f4f7 0%, transparent 70%), radial-gradient(80% 60% at 50% 100%, #ffe3ec 0%, transparent 70%), #f5f8ff",
      }),
      p("limon", "Limon", "#fdfbe8", "#2f2a12", "#7b7350", "#c99a06", "#ffffff", {
        backdrop:
          "radial-gradient(70% 50% at 0% 0%, #fff3a8 0%, transparent 70%), radial-gradient(70% 50% at 100% 30%, #ffe0c2 0%, transparent 70%), radial-gradient(80% 60% at 50% 100%, #e3f6c9 0%, transparent 70%), #fffdf2",
      }),
    ],
  },
  {
    id: "pro-poster",
    name: "Poster",
    description: "Nəhəng başlıq, qalın xətlər və sərt kölgələr. Cəsarətli brendlər və gənc auditoriya üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "poster" },
    shape: shape({ radius: "14px", buttonRadius: "14px", headingTransform: "uppercase", headingSpacing: "-0.04em" }),
    palettes: [
      p("sari", "Sarı", "#ffd23f", "#111111", "#3d3510", "#111111", "#ffd23f", { border: "#111111" }),
      p("narinci", "Narıncı", "#ff6b35", "#111111", "#4a1d0c", "#111111", "#ff6b35", { surface: "#fff4ec", border: "#111111" }),
      p("mavi", "Mavi", "#4d7cff", "#ffffff", "#dce5ff", "#111111", "#ffffff", { border: "#111111" }),
      p("yasil", "Yaşıl", "#2ec27e", "#111111", "#0d3d27", "#111111", "#2ec27e", { border: "#111111" }),
    ],
  },
  {
    id: "pro-card",
    name: "Vizit kartı",
    description: "Mərkəzdə səliqəli kart: üz şəkli, əlaqə düymələri və xətlərlə ayrılmış linklər. Xidmət və ekspertlər üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "card" },
    shape: shape({ radius: "24px", buttonRadius: "14px" }),
    palettes: [
      p("das", "Daş", "#e8e6e1", "#1c1c1a", "#71706b", "#1c1c1a", "#ffffff"),
      p("mese", "Meşə", "#e3e9e4", "#14261c", "#5f7066", "#1a7a4a", "#ffffff"),
      p("qum", "Qum", "#efe6da", "#2d2318", "#857462", "#a8743f", "#ffffff"),
      p("qrafit", "Qrafit", "#141517", "#f1f1f2", "#9a9ba0", "#f1f1f2", "#141517", { surface: "#1e1f22", border: "rgba(255,255,255,0.08)" }),
    ],
  },
];

/** Kiçik nöqtəli naxış: hədiyyə kağızı kimi fon. */
const dots = (color: string, base: string, size = 22) =>
  `radial-gradient(${color} 1.6px, transparent 2.2px) 0 0 / ${size}px ${size}px, ${base}`;
/** İki rəngli konfetti nöqtələri. */
const confetti = (a: string, b: string, base: string) =>
  `radial-gradient(${a} 2px, transparent 2.6px) 0 0 / 34px 34px, radial-gradient(${b} 2px, transparent 2.6px) 17px 17px / 34px 34px, ${base}`;
/** Yumşaq çiçək ləkələri. */
const bloom = (a: string, b: string, base: string) =>
  `radial-gradient(60% 40% at 0% 0%, ${a} 0%, transparent 70%), radial-gradient(60% 40% at 100% 60%, ${b} 0%, transparent 70%), ${base}`;
/** Konfet kağızı kimi çəp zolaqlar. */
const stripes = (color: string, base: string, size = 18) =>
  `repeating-linear-gradient(135deg, ${color} 0 ${size}px, transparent ${size}px ${size * 2}px), ${base}`;
/** Piknik süfrəsi kimi dama naxışı. */
const gingham = (color: string, base: string, size = 26) =>
  `repeating-linear-gradient(0deg, ${color} 0 ${size / 2}px, transparent ${size / 2}px ${size}px), repeating-linear-gradient(90deg, ${color} 0 ${size / 2}px, transparent ${size / 2}px ${size}px), ${base}`;
/** Müxtəlif ölçülü qar dənələri. */
const snow = (color: string, base: string) =>
  `radial-gradient(${color} 1.4px, transparent 2px) 0 0 / 28px 28px, radial-gradient(${color} 2.4px, transparent 3px) 14px 9px / 46px 46px, ${base}`;
/** Gecə səması kimi üç rəngli parıltı. */
const aurora = (a: string, b: string, c: string, base: string) =>
  `radial-gradient(70% 45% at 10% 0%, ${a} 0%, transparent 70%), radial-gradient(60% 40% at 100% 35%, ${b} 0%, transparent 70%), radial-gradient(70% 45% at 30% 100%, ${c} 0%, transparent 70%), ${base}`;

// Gül, hədiyyə və şirniyyat mağazaları üçün: məhsullar səhifənin önündədir.
const GIFT_TEMPLATES: ShopTemplate[] = [
  {
    id: "gift-gul-butiki",
    name: "Gül butiki",
    description: "Tağ formalı foto çərçivələr, zərif serif yazı. Seçilmiş buket səhifənin başında.",
    premium: true,
    layout: "pro",
    pro: { variant: "arch", collection: "gift" },
    shape: shape({ radius: "22px", headingFont: SERIF, headingSpacing: "-0.01em" }),
    palettes: [
      p("pudra", "Pudra", "#fbf1ee", "#4a2a2c", "#9a7374", "#c25b6b", "#ffffff", { backdrop: bloom("#f7d6d9", "#fde7d8", "#fcf4f1") }),
      p("ag-gul", "Ağ gül", "#f6f5ef", "#24332a", "#6f7c72", "#3f6b4f", "#ffffff", { backdrop: bloom("#e3ecdf", "#f4ead9", "#f8f7f2") }),
      p("bordo", "Bordo", "#2a0f14", "#fbecee", "#d6a5ad", "#e7b4bd", "#2a0f14", { surface: "#3a1820", border: "rgba(255,255,255,0.1)", backdrop: bloom("#5b1d2a", "#3d1520", "#250c11") }),
    ],
  },
  {
    id: "gift-hediyye-qutusu",
    name: "Hədiyyə qutusu",
    description: "Lentli qutu başlığı, hədiyyə kağızı naxışlı fon və asma qiymət etiketləri.",
    premium: true,
    layout: "pro",
    pro: { variant: "ribbon", collection: "gift" },
    shape: shape({ radius: "20px", buttonRadius: "14px" }),
    palettes: [
      p("qirmizi-lent", "Qırmızı lent", "#fbf6ef", "#2b1a17", "#866b63", "#d23c3c", "#ffffff", { backdrop: dots("rgba(210,60,60,0.16)", "#fbf6ef") }),
      p("nane-lent", "Nanə lent", "#f1f8f4", "#14302a", "#5f7b72", "#17a07a", "#ffffff", { backdrop: dots("rgba(23,160,122,0.16)", "#f1f8f4") }),
      p("qizili", "Qızılı", "#121212", "#f7f1e3", "#b8ac92", "#d9b45b", "#121212", { surface: "#1d1c1a", border: "rgba(217,180,91,0.25)", backdrop: dots("rgba(217,180,91,0.18)", "#121212") }),
      p("cehrayi", "Çəhrayı", "#fdf0f4", "#3d1a28", "#93687a", "#e05a8a", "#ffffff", { backdrop: dots("rgba(224,90,138,0.16)", "#fdf0f4") }),
    ],
  },
  {
    id: "gift-cicek-vitrini",
    name: "Çiçək vitrini",
    description: "Mağaza kimi: yuxarıda seçilmiş buket, dərhal altında məhsul şəbəkəsi və kateqoriyalar.",
    premium: true,
    layout: "pro",
    pro: { variant: "showcase", collection: "gift" },
    shape: shape({ radius: "18px" }),
    palettes: [
      p("ag", "Ağ", "#ffffff", "#1d1d1b", "#73726c", "#1d1d1b", "#ffffff", { surface: "#f5f4f0" }),
      p("yasil", "Yaşıl", "#f4f7f2", "#1b2e22", "#64766a", "#2f6b46", "#ffffff", { surface: "#ffffff" }),
      p("pudra", "Pudra", "#fdf5f3", "#3b2224", "#8f6d6f", "#c9566b", "#ffffff", { surface: "#ffffff" }),
    ],
  },
  {
    id: "gift-sevgi",
    name: "Sevgi hədiyyəsi",
    description: "Sevgililər günü və yubileylər üçün: tünd qırmızı tonlar, lentli qutu və ürək naxışı.",
    premium: true,
    layout: "pro",
    pro: { variant: "ribbon", collection: "gift" },
    shape: shape({ radius: "24px", headingFont: SERIF, headingSpacing: "0em" }),
    palettes: [
      p("al", "Al qırmızı", "#1c0709", "#fff0f1", "#e3a9b0", "#ff4d6d", "#ffffff", { surface: "#2b0e12", border: "rgba(255,77,109,0.25)", backdrop: dots("rgba(255,77,109,0.2)", "#1c0709", 26) }),
      p("gul-qurusu", "Gül qurusu", "#f6ebe8", "#4b2a2a", "#9b7774", "#b4525a", "#ffffff", { backdrop: dots("rgba(180,82,90,0.15)", "#f6ebe8", 26) }),
    ],
  },
  {
    id: "gift-shirin",
    name: "Şirin hədiyyə",
    description: "Kateqoriyalar üzrə sürüşən rəflər: tortlar, qutular, buketlər. Çox məhsullu mağazalar üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "carousel", collection: "gift" },
    shape: shape({ radius: "22px" }),
    palettes: [
      p("krem", "Krem", "#fff8ef", "#3a2617", "#8d7360", "#e07a3f", "#ffffff", { backdrop: bloom("#ffe7cc", "#ffe0e6", "#fffaf3") }),
      p("ciyelek", "Çiyələk", "#fff1f3", "#4a1b26", "#9a6672", "#e8466b", "#ffffff", { backdrop: bloom("#ffd3dc", "#ffe7d1", "#fff6f7") }),
      p("sokolad", "Şokolad", "#1f1511", "#f8ece2", "#c3a998", "#f2b67c", "#1f1511", { surface: "#2c201a", border: "rgba(255,255,255,0.08)", backdrop: bloom("#3a2519", "#2d1c15", "#1b120e") }),
    ],
  },
  {
    id: "gift-bahar",
    name: "Bahar",
    description: "Lalə və yaz tonları, tağ formalı çərçivələr. Mövsümi çiçək kolleksiyaları üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "arch", collection: "gift" },
    shape: shape({ radius: "26px" }),
    palettes: [
      p("bahar", "Bahar yaşılı", "#f2f8ec", "#1f3320", "#64785f", "#4c8b3f", "#ffffff", { backdrop: bloom("#dcefcf", "#fff1c9", "#f6faf1") }),
      p("nergiz", "Nərgiz", "#fffbea", "#3a3214", "#857a50", "#d1a106", "#ffffff", { backdrop: bloom("#fff0a6", "#e7f4d4", "#fffdf3") }),
      p("lale", "Lalə", "#fff2f2", "#45201f", "#97706e", "#e0484f", "#ffffff", { backdrop: bloom("#ffd4d1", "#e8f3dc", "#fff8f7") }),
    ],
  },
  {
    id: "gift-luks",
    name: "Lüks hədiyyə",
    description: "Tünd fon, qızılı detallar, mağaza vitrini. Zərgərlik, saat və premium hədiyyələr üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "showcase", collection: "gift" },
    shape: shape({ radius: "6px", buttonRadius: "6px", headingFont: SERIF, headingSpacing: "0.01em" }),
    palettes: [
      p("qara-qizili", "Qara-qızılı", "#0e0d0b", "#f3ecdc", "#a89e88", "#d4af61", "#0e0d0b", { surface: "#191714", border: "rgba(212,175,97,0.22)" }),
      p("sampan", "Şampan", "#f6f0e4", "#2d261a", "#857a65", "#9c7a3c", "#ffffff", { surface: "#fffaf0", border: "rgba(45,38,26,0.12)" }),
    ],
  },
  {
    id: "gift-ad-gunu",
    name: "Ad günü",
    description: "Konfetti fonlu şən dizayn, kateqoriya rəfləri. Tort, şar və hədiyyə dəstləri üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "carousel", collection: "gift" },
    shape: shape({ radius: "24px", buttonRadius: "999px", headingSpacing: "-0.03em" }),
    palettes: [
      p("konfetti", "Konfetti", "#fffaf3", "#22223b", "#6c6c86", "#ff5d8f", "#ffffff", { backdrop: confetti("rgba(255,93,143,0.35)", "rgba(77,150,255,0.35)", "#fffaf3") }),
      p("mavi", "Mavi", "#eff5ff", "#16233f", "#5f6f8f", "#3b6cf6", "#ffffff", { backdrop: confetti("rgba(59,108,246,0.3)", "rgba(255,190,60,0.4)", "#f3f7ff") }),
      p("gunes", "Günəş", "#fff8e6", "#3b2d0a", "#8a7748", "#f08c00", "#ffffff", { backdrop: confetti("rgba(240,140,0,0.35)", "rgba(46,196,126,0.35)", "#fffbef") }),
    ],
  },
  {
    id: "gift-florist-jurnal",
    name: "Florist jurnalı",
    description: "Jurnal üslubunda florist səhifəsi: iri serif başlıq, kolleksiya önə çıxır.",
    premium: true,
    layout: "pro",
    pro: { variant: "editorial", collection: "gift" },
    shape: shape({ radius: "4px", buttonRadius: "0px", headingFont: SERIF, headingSpacing: "-0.01em" }),
    palettes: [
      p("pudra", "Pudra", "#f7ebe7", "#3e2325", "#8e6b6c", "#3e2325", "#f7ebe7", { border: "rgba(62,35,37,0.18)", surface: "#f0dfda" }),
      p("evkalipt", "Evkalipt", "#e9efe9", "#1f2f27", "#64746b", "#1f2f27", "#e9efe9", { border: "rgba(31,47,39,0.18)", surface: "#dde6de" }),
    ],
  },
  {
    id: "gift-usaq",
    name: "Uşaq hədiyyələri",
    description: "Pastel rənglər, yumru kartlar. Oyuncaq, şirniyyat və uşaq hədiyyə dəstləri üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "pastel", collection: "gift" },
    shape: shape({ radius: "28px" }),
    palettes: [
      p("sema", "Səma", "#eef6ff", "#1c2b45", "#5e6f8c", "#4f8df5", "#ffffff", { backdrop: confetti("rgba(79,141,245,0.25)", "rgba(255,170,90,0.3)", "#f3f8ff") }),
      p("saftali", "Şaftalı", "#fff3ec", "#40271c", "#8f7163", "#f2795a", "#ffffff", { backdrop: confetti("rgba(242,121,90,0.28)", "rgba(80,190,150,0.28)", "#fff7f2") }),
    ],
  },
];

// Əlavə hədiyyə şablonları: hər biri öz mövzusu, fon naxışı və kompozisiyası ilə.
const GIFT_TEMPLATES_MORE: ShopTemplate[] = [
  {
    id: "gift-konfet",
    name: "Konfet qutusu",
    description: "Konfet kağızı kimi zolaqlı fon, lentli qutu başlığı. Şokolad, konfet və şirin dəstlər üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "ribbon", collection: "gift" },
    shape: shape({ radius: "22px", buttonRadius: "999px", headingSpacing: "-0.03em" }),
    palettes: [
      p("nane-seker", "Nanə şəkər", "#f2fbf7", "#11332a", "#5b7c72", "#e8436b", "#ffffff", { backdrop: stripes("rgba(232,67,107,0.08)", "#f2fbf7") }),
      p("moruq", "Moruq", "#fff1f5", "#45132a", "#9a6378", "#c2185b", "#ffffff", { backdrop: stripes("rgba(194,24,91,0.08)", "#fff1f5") }),
      p("karamel", "Karamel", "#2a1a12", "#fbeee0", "#cfae94", "#f0a35e", "#2a1a12", { surface: "#37241a", border: "rgba(240,163,94,0.22)", backdrop: stripes("rgba(240,163,94,0.09)", "#2a1a12") }),
    ],
  },
  {
    id: "gift-piknik",
    name: "Piknik səbəti",
    description: "Dama naxışlı süfrə fonu, yumru kartlar. Meyvə səbəti, ev şirniyyatı və səhər yeməyi qutuları üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "pastel", collection: "gift" },
    shape: shape({ radius: "26px", buttonRadius: "16px" }),
    palettes: [
      p("qirmizi-dama", "Qırmızı dama", "#fffaf5", "#3a1c16", "#8c6a60", "#d9473b", "#ffffff", { backdrop: gingham("rgba(217,71,59,0.07)", "#fffaf5") }),
      p("mavi-dama", "Mavi dama", "#f6f9ff", "#15264a", "#5f6e8e", "#3466d6", "#ffffff", { backdrop: gingham("rgba(52,102,214,0.07)", "#f6f9ff") }),
      p("yasil-dama", "Yaşıl dama", "#f7fbf3", "#1e3319", "#647a5d", "#4a8f3a", "#ffffff", { backdrop: gingham("rgba(74,143,58,0.08)", "#f7fbf3") }),
    ],
  },
  {
    id: "gift-yeni-il",
    name: "Yeni il",
    description: "Qar dənəli fon, tağ formalı foto çərçivələr. Yeni il hədiyyələri, şam və bayram dəstləri üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "arch", collection: "gift" },
    shape: shape({ radius: "24px", headingFont: SERIF, headingSpacing: "0em" }),
    palettes: [
      p("sam-yasili", "Şam yaşılı", "#0f2a1f", "#f4f1e6", "#b7c2b2", "#e0b85a", "#0f2a1f", { surface: "#173728", border: "rgba(224,184,90,0.22)", backdrop: snow("rgba(255,255,255,0.22)", "#0f2a1f") }),
      p("bayram-qirmizi", "Bayram qırmızısı", "#5a0f16", "#fff3ef", "#e7b3ae", "#ffd27a", "#5a0f16", { surface: "#6e1820", border: "rgba(255,210,122,0.25)", backdrop: snow("rgba(255,255,255,0.2)", "#5a0f16") }),
      p("qar", "Qar", "#f3f7fb", "#13283d", "#5d7187", "#c8323c", "#ffffff", { backdrop: snow("rgba(19,40,61,0.1)", "#f3f7fb") }),
    ],
  },
  {
    id: "gift-gece-bagi",
    name: "Gecə bağı",
    description: "Gecə səması kimi parıltılı fon, buzlu şüşə kart. Axşam çatdırılması, şam və romantik sürprizlər üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "glass", collection: "gift" },
    shape: shape({ radius: "28px", headingFont: SERIF, headingSpacing: "0em" }),
    palettes: [
      p("benovse", "Bənövşə", "#140d24", "#ffffff", "rgba(255,255,255,0.74)", "#f5b8ff", "#140d24", {
        surface: "rgba(255,255,255,0.12)",
        border: "rgba(255,255,255,0.22)",
        backdrop: aurora("rgba(168,85,247,0.55)", "rgba(236,72,153,0.45)", "rgba(59,130,246,0.35)", "#140d24"),
      }),
      p("zumrud", "Zümrüd", "#06201c", "#ffffff", "rgba(255,255,255,0.74)", "#a7f3d0", "#06201c", {
        surface: "rgba(255,255,255,0.12)",
        border: "rgba(255,255,255,0.22)",
        backdrop: aurora("rgba(16,185,129,0.5)", "rgba(250,204,21,0.3)", "rgba(14,116,144,0.45)", "#06201c"),
      }),
    ],
  },
  {
    id: "gift-nar",
    name: "Nar",
    description: "Nar qırmızısı və qızılı tonlar, tağ çərçivələr. Milli suvenir, Novruz xonçası və hədiyyə dəstləri üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "arch", collection: "gift" },
    shape: shape({ radius: "20px", headingFont: SERIF, headingSpacing: "0.01em" }),
    palettes: [
      p("nar", "Nar", "#3b0a12", "#fdf0e6", "#e0b2a8", "#f2c46d", "#3b0a12", { surface: "#4a1119", border: "rgba(242,196,109,0.25)", backdrop: bloom("#7a1424", "#5e2a12", "#3b0a12") }),
      p("xonca", "Xonça", "#fdf6ea", "#3e1c12", "#8e6d5c", "#b3262f", "#ffffff", { backdrop: bloom("#f8dcc4", "#f5e3b0", "#fdf9f1") }),
    ],
  },
  {
    id: "gift-afisa",
    name: "Bayram afişası",
    description: "Afişa kimi iri, qalın başlıq və parlaq rənglər. Kampaniya, endirim və bayram satışları üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "poster", collection: "gift" },
    shape: shape({ radius: "14px", buttonRadius: "10px", headingTransform: "uppercase", headingSpacing: "-0.02em" }),
    palettes: [
      p("novruz", "Novruz", "#fff4cf", "#1d3a17", "#55704b", "#e5462f", "#ffffff"),
      p("valentin", "Valentin", "#ff4d6d", "#ffffff", "rgba(255,255,255,0.82)", "#2b0a14", "#ffffff", { surface: "#ff6b85", border: "rgba(255,255,255,0.3)" }),
      p("gece-satisi", "Gecə satışı", "#111111", "#f5f5f5", "#a3a3a3", "#ffd23f", "#111111", { surface: "#1c1c1c", border: "rgba(255,255,255,0.1)" }),
    ],
  },
  {
    id: "gift-mozaika",
    name: "Hədiyyə mozaikası",
    description: "Hədiyyələr müxtəlif ölçülü kafellərdə: bir baxışda çox seçim. Konsept mağazalar üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "bento", collection: "gift" },
    shape: shape({ radius: "26px", buttonRadius: "16px", headingSpacing: "-0.03em" }),
    palettes: [
      p("pudra", "Pudra", "#f8ecea", "#3a1f22", "#8e6d6f", "#c25b6b", "#ffffff"),
      p("lavanda", "Lavanda", "#efeafb", "#261a45", "#6e6390", "#7c5cd6", "#ffffff"),
      p("qrafit-qizili", "Qrafit-qızılı", "#121212", "#f4efe2", "#a39b88", "#d9b45b", "#121212", { surface: "#1d1c1a", border: "rgba(217,180,91,0.18)" }),
    ],
  },
  {
    id: "gift-tebrik-karti",
    name: "Təbrik kartı",
    description: "Səhifə açıqca kimi: ortada kart, altında hədiyyələr. Fərdi təbrik, ad yazılı hədiyyələr üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "card", collection: "gift" },
    shape: shape({ radius: "22px", buttonRadius: "14px", headingFont: SERIF, headingSpacing: "0em" }),
    palettes: [
      p("kraft", "Kraft", "#e9dcc6", "#3a2a1a", "#7d6a52", "#a4532c", "#ffffff", { surface: "#f6efe2" }),
      p("ag-zerf", "Ağ zərf", "#eef0f3", "#1c2433", "#667085", "#d24a63", "#ffffff"),
      p("tund-mavi", "Tünd mavi", "#121b33", "#f1f3f9", "#9aa4c0", "#f3c969", "#121b33", { surface: "#1b2645", border: "rgba(255,255,255,0.1)" }),
    ],
  },
  {
    id: "gift-butik-foto",
    name: "Hədiyyə butiki",
    description: "Yuxarıda tam enli foto, adınız fotonun üstündə. Gözəl çəkilmiş hədiyyə və gül mağazaları üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "cover", collection: "gift" },
    shape: shape({ radius: "22px", headingFont: SERIF, headingSpacing: "-0.01em" }),
    palettes: [
      p("krem-gul", "Krem gül", "#fbf3ef", "#3b2124", "#8f6c6e", "#b84a5e", "#ffffff"),
      p("zeytun", "Zeytun", "#f1f2ea", "#26301f", "#6b7461", "#5b6b3a", "#ffffff"),
      p("gece", "Gecə", "#141012", "#f6eef0", "#b3a3a8", "#f0a6b6", "#141012", { surface: "#201a1d", border: "rgba(255,255,255,0.1)" }),
    ],
  },
  {
    id: "gift-toy",
    name: "Toy və nişan",
    description: "Şampan tonları, iri serif başlıq, geniş boşluq. Nişan dəsti, toy hədiyyəsi və dekor üçün.",
    premium: true,
    layout: "pro",
    pro: { variant: "editorial", collection: "gift" },
    shape: shape({ radius: "2px", buttonRadius: "0px", headingFont: SERIF, headingSpacing: "-0.01em" }),
    palettes: [
      p("sampan", "Şampan", "#f6efe3", "#3a2f22", "#85765f", "#3a2f22", "#f6efe3", { border: "rgba(58,47,34,0.18)", surface: "#efe5d3" }),
      p("ag-ipek", "Ağ ipək", "#fbfaf7", "#22201c", "#76716a", "#22201c", "#fbfaf7", { border: "rgba(34,32,28,0.14)", surface: "#f3f1ec" }),
      p("bordo-qizil", "Bordo-qızıl", "#2b0d12", "#f8ede4", "#c9a59a", "#e2c07f", "#2b0d12", { border: "rgba(226,192,127,0.22)", surface: "#36131a" }),
    ],
  },
];

export const PRO_TEMPLATES: ShopTemplate[] = [...GIFT_TEMPLATES, ...GIFT_TEMPLATES_MORE, ...STUDIO_TEMPLATES];
