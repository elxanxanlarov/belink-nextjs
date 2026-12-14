export interface ShopCategory {
  id: string;
  name: string;
}

export interface ShopProduct {
  id: string;
  title: string;
  price: number;
  imageUrl: string;
  images?: string[];
  description?: string | null;
  categoryId?: string | null;
  category?: ShopCategory | null;
  /** Şablonun yuxarısındakı "Seçilmiş" sliderində göstərilir. */
  featured?: boolean;
}

export interface ShopCartItem {
  product: ShopProduct;
  quantity: number;
}

export type ShopCart = Record<string, ShopCartItem>;

export type ShopLayout =
  | "classic"
  | "boutique"
  | "showcase"
  | "catalog"
  | "bento"
  | "classicPlus"
  | "menu"
  | "market"
  | "bio"
  | "pro";

/** Peşəkar link-in-bio şablonlarının quruluşu: hər biri ayrıca kompozisiyadır. */
export type ProVariant =
  | "editorial"
  | "cover"
  | "bento"
  | "glass"
  | "noir"
  | "pastel"
  | "poster"
  | "card"
  | "arch"
  | "ribbon"
  | "showcase"
  | "carousel";

/** Link-in-bio temalarının kolleksiyaları (qalereyada filtr kimi göstərilir). */
export type BioCollectionId =
  | "pro"
  | "gift"
  | "flower"
  | "teddy"
  | "butterfly"
  | "car"
  | "gaming"
  | "moon"
  | "romantic"
  | "luxury"
  | "shop";

/** Arxa fonda uçuşan hissəciklər. */
export type BioEffect = "petals" | "leaves" | "hearts" | "stars" | "sparkles" | "bubbles" | "streaks" | "pixels";

/** Fonun üstündəki əlavə qat. */
export type BioOverlay = "grid" | "veins" | "moon";

export interface BioMotif {
  collection: BioCollectionId;
  /** public/themes içindəki 3D stikerlər (fayl adı, uzantısız). */
  stickers: string[];
  effects: BioEffect[];
  overlay?: BioOverlay;
  /** Profil şəkli olmayanda avatarda göstərilən stiker. */
  avatar: string;
  /** Adın yanındakı kiçik nişan. */
  badge: string;
  /** Kəpənək kimi stikerlər qanad çalır. */
  flutter?: boolean;
}

export interface ShopPalette {
  id: string;
  name: string;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  /** Bio temaları: tam fon (CSS background), hissəcik və parıltı rəngi. */
  backdrop?: string;
  particle?: string;
  glow?: string;
}

export interface ShopTemplateShape {
  radius: string;
  buttonRadius: string;
  headingFont: string;
  headingTransform: "none" | "uppercase";
  headingSpacing: string;
}

export interface ShopTemplate {
  id: string;
  name: string;
  description: string;
  premium: boolean;
  /** "draft" — yalnız admin görür; yazılmayıbsa dərc olunub. */
  status?: "draft" | "published";
  /** Xüsusi dizayn: yalnız bu istifadəçi id-sinin mağazası işlədə bilər. */
  exclusiveTo?: string;
  layout: ShopLayout;
  /** Yalnız "bio" düzülüşü üçün: dekor və kolleksiya. */
  bio?: BioMotif;
  /** Yalnız "pro" düzülüşü üçün: kompozisiya növü. */
  pro?: { variant: ProVariant; collection?: BioCollectionId };
  shape: ShopTemplateShape;
  /** İlk palitra şablonun standart rəngidir. */
  palettes: ShopPalette[];
}

export interface ShopPageData {
  id: string;
  name?: string | null;
  username?: string | null;
  shopName?: string | null;
  bio?: string | null;
  image?: string | null;
  whatsappPhone?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  facebook?: string | null;
  youtube?: string | null;
  banners: string[];
  products: ShopProduct[];
}

export interface ShopSummary {
  /** Statistika üçün; nümunə mağazada boşdur. */
  id?: string;
  username: string;
  shopName?: string | null;
  name?: string | null;
  image?: string | null;
  whatsappPhone?: string | null;
}
