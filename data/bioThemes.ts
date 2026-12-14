import type { BioCollectionId, ShopPalette, ShopTemplate, ShopTemplateShape } from "@/types";

// Link-in-bio temaları: telefon ekranı kimi mərkəzləşmiş profil, şüşə link düymələri,
// animasiyalı 3D stikerlər və hissəciklər. Stikerlər public/themes qovluğundadır
// (Microsoft Fluent Emoji, MIT lisenziyası).

export interface BioCollection {
  id: BioCollectionId;
  name: string;
  icon: string;
}

export const BIO_COLLECTIONS: BioCollection[] = [
  { id: "gift", name: "Gül və hədiyyə", icon: "wrapped_gift" },
  { id: "pro", name: "Peşəkar", icon: "gem_stone" },
  { id: "flower", name: "Çiçək", icon: "cherry_blossom" },
  { id: "teddy", name: "Ayıcıq", icon: "teddy_bear" },
  { id: "butterfly", name: "Kəpənək", icon: "butterfly" },
  { id: "car", name: "Maşın", icon: "racing_car" },
  { id: "gaming", name: "Gaming", icon: "video_game" },
  { id: "moon", name: "Ay və ulduzlar", icon: "crescent_moon" },
  { id: "romantic", name: "Romantik", icon: "sparkling_heart" },
  { id: "luxury", name: "Lüks", icon: "crown" },
  { id: "shop", name: "Onlayn mağaza", icon: "shopping_bags" },
];

export const themeIcon = (name: string) => `/themes/${name}.png`;

const SANS = "var(--font-jakarta), system-ui, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

const soft: ShopTemplateShape = {
  radius: "24px",
  buttonRadius: "999px",
  headingFont: SANS,
  headingTransform: "none",
  headingSpacing: "-0.02em",
};
const elegant: ShopTemplateShape = { ...soft, headingFont: SERIF, headingSpacing: "0em" };
const sharp: ShopTemplateShape = {
  radius: "16px",
  buttonRadius: "14px",
  headingFont: SANS,
  headingTransform: "uppercase",
  headingSpacing: "0.06em",
};

type Tone = Omit<ShopPalette, "id" | "name" | "bg" | "surface" | "border"> &
  Partial<Pick<ShopPalette, "surface" | "border">>;

/** Açıq fonlu palitra: şüşə düymələr ağ, xətlər ağ-şəffaf. */
const light = (id: string, name: string, bg: string, t: Tone): ShopPalette => ({
  id,
  name,
  bg,
  surface: "rgba(255,255,255,0.58)",
  border: "rgba(255,255,255,0.85)",
  ...t,
});

/** Tünd fonlu palitra. */
const dark = (id: string, name: string, bg: string, t: Tone): ShopPalette => ({
  id,
  name,
  bg,
  surface: "rgba(255,255,255,0.07)",
  border: "rgba(255,255,255,0.14)",
  ...t,
});

export const BIO_TEMPLATES: ShopTemplate[] = [
  {
    id: "tema-gul",
    name: "Gül bağı",
    description: "Yağan ləçəklər, qızılgül və sakura stikerləri. Çiçəkçilər və zərif profillər üçün.",
    premium: true,
    layout: "bio",
    shape: soft,
    bio: {
      collection: "flower",
      stickers: ["rose", "cherry_blossom", "tulip", "hibiscus", "bouquet", "blossom", "ribbon"],
      effects: ["petals"],
      avatar: "rose",
      badge: "cherry_blossom",
    },
    palettes: [
      light("cehrayi", "Çəhrayı", "#fde8ef", {
        text: "#5b1a35",
        muted: "#9b5873",
        accent: "#e0457b",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #fff6f9 0%, #fcd6e3 48%, #f5aec7 100%)",
        particle: "#f48fb1",
        glow: "#ff8fb5",
      }),
      dark("qizilgul", "Qırmızı qızılgül", "#140507", {
        text: "#fff1f3",
        muted: "#e8a5b0",
        border: "rgba(255,120,140,0.26)",
        accent: "#e11d48",
        accentText: "#ffffff",
        backdrop: "radial-gradient(100% 70% at 50% 8%, #520b18 0%, #1d0508 58%, #0b0203 100%)",
        particle: "#e11d48",
        glow: "#f43f5e",
      }),
      light("lavanda", "Lavanda", "#efe9fb", {
        text: "#3b2366",
        muted: "#7d6aa3",
        accent: "#8b5cf6",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #fbf8ff 0%, #e6dafc 50%, #c8b3f3 100%)",
        particle: "#c4b5fd",
        glow: "#a78bfa",
      }),
    ],
  },
  {
    id: "tema-teddy",
    name: "Teddy",
    description: "Yumşaq krem tonlar, ayıcıqlar və yuxarı süzülən ürəklər. Hədiyyə və uşaq mağazaları üçün.",
    premium: true,
    layout: "bio",
    shape: soft,
    bio: {
      collection: "teddy",
      stickers: ["teddy_bear", "honey_pot", "balloon", "wrapped_gift", "pink_heart", "cloud", "teddy_bear"],
      effects: ["hearts", "bubbles"],
      avatar: "teddy_bear",
      badge: "pink_heart",
    },
    palettes: [
      light("krem", "Krem", "#f6ece0", {
        text: "#4a2f1d",
        muted: "#8c6a52",
        accent: "#b9773f",
        accentText: "#ffffff",
        backdrop: "radial-gradient(110% 80% at 50% 0%, #fffaf4 0%, #f3e2cf 55%, #e3c5a2 100%)",
        particle: "#e3a47a",
        glow: "#f0b67f",
      }),
      light("pambiq", "Pambıq şəkər", "#fde9f0", {
        text: "#5a2340",
        muted: "#a06683",
        accent: "#e8679a",
        accentText: "#ffffff",
        backdrop: "radial-gradient(110% 80% at 50% 0%, #fff8fb 0%, #fde0ec 50%, #f8c3da 100%)",
        particle: "#f9a8d4",
        glow: "#f472b6",
      }),
      dark("kakao", "Kakao", "#1e140e", {
        text: "#fbeee2",
        muted: "#cfae93",
        border: "rgba(255,220,190,0.18)",
        accent: "#e0a46b",
        accentText: "#1e140e",
        backdrop: "radial-gradient(100% 70% at 50% 0%, #503221 0%, #24170f 60%, #130c08 100%)",
        particle: "#e0a46b",
        glow: "#f0b67f",
      }),
    ],
  },
  {
    id: "tema-kepenek",
    name: "Kəpənək",
    description: "Qanad çalan kəpənəklər, yaşıl bağ və süzülən yarpaqlar. Təbiət, bitki və gözəllik səhifələri üçün.",
    premium: true,
    layout: "bio",
    shape: soft,
    bio: {
      collection: "butterfly",
      stickers: ["butterfly", "herb", "butterfly", "four_leaf_clover", "sunflower", "butterfly", "leaf_fluttering_in_wind"],
      effects: ["leaves", "sparkles"],
      avatar: "butterfly",
      badge: "four_leaf_clover",
      flutter: true,
    },
    palettes: [
      light("bag", "Bağ", "#e8f3e4", {
        text: "#1f3b22",
        muted: "#5e7e5f",
        accent: "#3f8f4a",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #f8fdf4 0%, #d8edcd 50%, #a7d398 100%)",
        particle: "#7cc06a",
        glow: "#9be08a",
      }),
      light("sema", "Səma", "#e6f1fb", {
        text: "#12304f",
        muted: "#55718f",
        accent: "#2f7fd8",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #f6fbff 0%, #d3e7fa 50%, #9cc8f2 100%)",
        particle: "#7db7ee",
        glow: "#7dd3fc",
      }),
      light("gunes", "Gün batımı", "#fff1e0", {
        text: "#4a2a10",
        muted: "#946a48",
        accent: "#e8792b",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #fffaf2 0%, #ffe0bd 50%, #ffb98a 100%)",
        particle: "#f6a25e",
        glow: "#fdba74",
      }),
    ],
  },
  {
    id: "tema-suret",
    name: "Sürət",
    description: "Gecə yolu, sürət xətləri və idman maşınları. Avto, tüninq və sürücü profilləri üçün.",
    premium: true,
    layout: "bio",
    shape: sharp,
    bio: {
      collection: "car",
      stickers: ["racing_car", "automobile", "chequered_flag", "fire", "trophy"],
      effects: ["streaks"],
      avatar: "racing_car",
      badge: "chequered_flag",
    },
    palettes: [
      dark("gece", "Gecə", "#0a0a0b", {
        text: "#f5f5f5",
        muted: "#a1a1aa",
        accent: "#e5e5e5",
        accentText: "#0a0a0b",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #2c2c31 0%, #111113 55%, #050506 100%)",
        particle: "#ffffff",
        glow: "#a1a1aa",
      }),
      dark("ralli", "Ralli", "#0c0505", {
        text: "#fff3f2",
        muted: "#d9a19c",
        border: "rgba(255,80,80,0.22)",
        accent: "#ef2b2b",
        accentText: "#ffffff",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #4a0c0c 0%, #170606 55%, #070202 100%)",
        particle: "#ff4d4d",
        glow: "#ef4444",
      }),
      dark("neon", "Neon", "#04070f", {
        text: "#ecfeff",
        muted: "#94b8c4",
        border: "rgba(34,211,238,0.24)",
        accent: "#22d3ee",
        accentText: "#04070f",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #0b3a4a 0%, #07121f 55%, #02040a 100%)",
        particle: "#22d3ee",
        glow: "#22d3ee",
      }),
    ],
  },
  {
    id: "tema-gamer",
    name: "Gamer",
    description: "Neon tor, parıldayan piksellər və oyun stikerləri. Stream, Discord və gaming profilləri üçün.",
    premium: true,
    layout: "bio",
    shape: sharp,
    bio: {
      collection: "gaming",
      stickers: ["video_game", "joystick", "alien_monster", "game_die", "trophy", "rocket"],
      effects: ["pixels"],
      overlay: "grid",
      avatar: "alien_monster",
      badge: "video_game",
    },
    palettes: [
      dark("neon", "Neon", "#0b0618", {
        text: "#f3edff",
        muted: "#b3a3d9",
        border: "rgba(168,85,247,0.34)",
        accent: "#a855f7",
        accentText: "#ffffff",
        backdrop: "radial-gradient(80% 60% at 50% 0%, #3f1171 0%, #140728 55%, #07030f 100%)",
        particle: "#c084fc",
        glow: "#a855f7",
      }),
      dark("toksik", "Toksik", "#030a06", {
        text: "#eafff2",
        muted: "#8fbfa2",
        border: "rgba(34,224,122,0.28)",
        accent: "#22e07a",
        accentText: "#03140a",
        backdrop: "radial-gradient(80% 60% at 50% 0%, #0b4a26 0%, #061a0e 55%, #020604 100%)",
        particle: "#22e07a",
        glow: "#22e07a",
      }),
      dark("kiber", "Kiber", "#0a0410", {
        text: "#fff0f7",
        muted: "#c99bb6",
        border: "rgba(255,46,136,0.3)",
        accent: "#ff2e88",
        accentText: "#ffffff",
        backdrop: "radial-gradient(80% 60% at 30% 0%, #5a0b3a 0%, #1a0716 50%, #05020a 100%)",
        particle: "#22d3ee",
        glow: "#ff2e88",
      }),
    ],
  },
  {
    id: "tema-ay",
    name: "Ay işığı",
    description: "Parıldayan ulduzlar, buludlar və böyük ay. Sakit, xəyalpərəst profillər üçün.",
    premium: true,
    layout: "bio",
    shape: soft,
    bio: {
      collection: "moon",
      stickers: ["crescent_moon", "cloud", "glowing_star", "cloud", "star", "ringed_planet"],
      effects: ["stars", "sparkles"],
      overlay: "moon",
      avatar: "crescent_moon",
      badge: "sparkles",
    },
    palettes: [
      dark("gece", "Gecə", "#070b1f", {
        text: "#eef2ff",
        muted: "#a5b0d6",
        accent: "#c7d2fe",
        accentText: "#0b1030",
        backdrop: "radial-gradient(90% 60% at 70% 0%, #2b3674 0%, #0f1535 50%, #05071a 100%)",
        particle: "#ffffff",
        glow: "#818cf8",
      }),
      dark("benovse", "Bənövşəyi", "#0f0720", {
        text: "#f5edff",
        muted: "#b9a5d8",
        accent: "#d8b4fe",
        accentText: "#1a0b33",
        backdrop: "radial-gradient(90% 60% at 70% 0%, #4c1d95 0%, #1d0b3a 50%, #08030f 100%)",
        particle: "#ffffff",
        glow: "#c084fc",
      }),
      light("sema", "Buludlu səma", "#dfe7ff", {
        text: "#2a2f6b",
        muted: "#6a70a8",
        accent: "#7c83f2",
        accentText: "#ffffff",
        backdrop: "linear-gradient(180deg, #a9b8ff 0%, #d6c8ff 52%, #ffd7ec 100%)",
        particle: "#ffffff",
        glow: "#c7b8ff",
      }),
    ],
  },
  {
    id: "tema-romantik",
    name: "Romantik",
    description: "Yuxarı süzülən ürəklər, məktublar və lentlər. Sevgi, hədiyyə və toy səhifələri üçün.",
    premium: true,
    layout: "bio",
    shape: elegant,
    bio: {
      collection: "romantic",
      stickers: ["red_heart", "heart_with_ribbon", "love_letter", "sparkling_heart", "revolving_hearts", "ribbon", "kiss_mark"],
      effects: ["hearts"],
      avatar: "heart_with_ribbon",
      badge: "red_heart",
    },
    palettes: [
      light("sevgi", "Sevgi", "#ffe4ec", {
        text: "#5c0f2c",
        muted: "#a0506d",
        accent: "#ff3d7f",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #fff2f6 0%, #ffcadb 50%, #ff9dbc 100%)",
        particle: "#ff5c93",
        glow: "#ff6b9d",
      }),
      dark("bordo", "Bordo", "#1a0610", {
        text: "#ffeef4",
        muted: "#e0a3b8",
        border: "rgba(255,77,141,0.24)",
        accent: "#ff4d8d",
        accentText: "#ffffff",
        backdrop: "radial-gradient(100% 70% at 50% 0%, #5e0f2f 0%, #250815 55%, #0d0207 100%)",
        particle: "#ff4d8d",
        glow: "#ff4d8d",
      }),
      light("pastel", "Pastel", "#fbeefa", {
        text: "#4b1f5c",
        muted: "#90699e",
        accent: "#c06ad8",
        accentText: "#ffffff",
        backdrop: "radial-gradient(120% 80% at 50% 0%, #fff8fe 0%, #f6dcf5 50%, #e4b9f0 100%)",
        particle: "#e3a6f2",
        glow: "#e879f9",
      }),
    ],
  },
  {
    id: "tema-luks",
    name: "Lüks",
    description: "Qızılı mərmər damarları, tac və brilyant parıltısı. Zərgərlik, butik və premium brendlər üçün.",
    premium: true,
    layout: "bio",
    shape: elegant,
    bio: {
      collection: "luxury",
      stickers: ["crown", "gem_stone", "ring", "bottle_with_popping_cork", "sparkles", "gem_stone"],
      effects: ["sparkles"],
      overlay: "veins",
      avatar: "gem_stone",
      badge: "crown",
    },
    palettes: [
      dark("qizil", "Qızılı mərmər", "#0b0a08", {
        text: "#f7efe0",
        muted: "#bfae8e",
        border: "rgba(212,175,55,0.34)",
        accent: "#d4af37",
        accentText: "#120e04",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #2d2415 0%, #110e09 55%, #060504 100%)",
        particle: "#f5d77a",
        glow: "#d4af37",
      }),
      dark("platin", "Platin", "#0a0b0d", {
        text: "#f4f5f7",
        muted: "#a8adb7",
        border: "rgba(229,231,235,0.24)",
        accent: "#e5e7eb",
        accentText: "#0a0b0d",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #2a2d33 0%, #111317 55%, #050607 100%)",
        particle: "#ffffff",
        glow: "#cbd5e1",
      }),
      dark("zumrud", "Zümrüd", "#04100b", {
        text: "#f0f7f2",
        muted: "#a3bba9",
        border: "rgba(231,200,115,0.3)",
        accent: "#e7c873",
        accentText: "#0b1208",
        backdrop: "radial-gradient(90% 60% at 50% 0%, #0f3b29 0%, #071a12 55%, #020805 100%)",
        particle: "#e7c873",
        glow: "#34d399",
      }),
    ],
  },
  {
    id: "tema-magaza",
    name: "Mağaza linki",
    description: "Link səhifəsi ilə vitrin bir yerdə: profil, sosial linklər və səbətli məhsul kartları.",
    premium: true,
    layout: "bio",
    shape: soft,
    bio: {
      collection: "shop",
      stickers: ["shopping_bags", "wrapped_gift", "sparkles", "shopping_cart", "ribbon", "balloon"],
      effects: ["bubbles"],
      avatar: "shopping_bags",
      badge: "sparkles",
    },
    palettes: [
      light("lavanda", "Lavanda", "#f3effe", {
        text: "#24164a",
        muted: "#6f6590",
        accent: "#7c3aed",
        accentText: "#ffffff",
        backdrop:
          "radial-gradient(90% 60% at 0% 0%, #e2d4ff 0%, transparent 60%), radial-gradient(90% 60% at 100% 100%, #ffd6ec 0%, transparent 60%), #f7f4ff",
        particle: "#a78bfa",
        glow: "#a78bfa",
      }),
      light("nane", "Nanə", "#ecf8f3", {
        text: "#0f2f25",
        muted: "#577568",
        accent: "#0f9d76",
        accentText: "#ffffff",
        backdrop:
          "radial-gradient(90% 60% at 0% 0%, #c9f2e2 0%, transparent 60%), radial-gradient(90% 60% at 100% 100%, #d7ecff 0%, transparent 60%), #f3fbf8",
        particle: "#5fd3ab",
        glow: "#34d399",
      }),
      dark("gece", "Gecə", "#0b0b10", {
        text: "#f5f5f7",
        muted: "#a1a1b0",
        accent: "#f5f5f7",
        accentText: "#0b0b10",
        backdrop:
          "radial-gradient(80% 50% at 0% 0%, #2a1d4d 0%, transparent 60%), radial-gradient(80% 50% at 100% 100%, #3b1530 0%, transparent 60%), #0b0b10",
        particle: "#a78bfa",
        glow: "#a78bfa",
      }),
    ],
  },
];

/** Qalereyada hər şablonun kolleksiyası; bio olmayan premium şablonlar "Onlayn mağaza"dadır. */
export function templateCollection(template: ShopTemplate): BioCollectionId {
  if (template.pro) return template.pro.collection ?? "pro";
  return template.bio?.collection ?? "shop";
}
