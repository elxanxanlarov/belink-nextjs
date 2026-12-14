// Fəaliyyət jurnalının növləri və mətnləri: həm serverdə (yazma), həm admin panelində (göstərmə) istifadə olunur.

export const ACTIVITY_TYPES = [
  "signup",
  "login",
  "logout",
  "order",
  "product_create",
  "product_delete",
  "shop_link",
  "plan_change",
  "plan_request",
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  signup: "Qeydiyyat",
  login: "Giriş",
  logout: "Çıxış",
  order: "WhatsApp sifarişi",
  product_create: "Məhsul əlavə edildi",
  product_delete: "Məhsul silindi",
  shop_link: "Mağaza linki seçildi",
  plan_change: "Paket dəyişdi",
  plan_request: "Paket sifarişi",
};

/** Admin panelindəki filtrlər. */
export const ACTIVITY_GROUPS = {
  all: { label: "Hamısı", types: null },
  auth: { label: "Giriş / çıxış", types: ["signup", "login", "logout"] },
  order: { label: "WhatsApp sifarişləri", types: ["order"] },
  product: { label: "Məhsullar", types: ["product_create", "product_delete"] },
  shop: { label: "Mağaza və paket", types: ["shop_link", "plan_change", "plan_request"] },
} as const satisfies Record<string, { label: string; types: readonly ActivityType[] | null }>;
export type ActivityGroup = keyof typeof ACTIVITY_GROUPS;

export const isActivityGroup = (value: unknown): value is ActivityGroup =>
  typeof value === "string" && value in ACTIVITY_GROUPS;

export interface OrderLine {
  title: string;
  price: number;
  quantity: number;
}

/** Hər növün `meta` sahəsi. */
export interface ActivityMeta {
  email?: string | null;
  name?: string | null;
  /** order: səbətdən (cart) və ya tək məhsuldan (product). */
  kind?: "cart" | "product";
  items?: OrderLine[];
  total?: number;
  source?: string;
  productId?: string;
  title?: string;
  username?: string;
  action?: string;
  /** plan_change / promo: tətbiq olunan promo kod. */
  code?: string;
  plan?: string;
  months?: number;
  amount?: number;
  staff?: string | null;
}

export interface ActivityUser {
  id: string;
  username: string | null;
  shopName: string | null;
  name: string | null;
  email: string | null;
  image: string | null;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  createdAt: string;
  meta: ActivityMeta | null;
  user: ActivityUser | null;
}

export interface ActivitySummary {
  logins: number;
  signups: number;
  orders: number;
  orderTotal: number;
}

export interface ActivityResponse {
  items: ActivityItem[];
  nextCursor: string | null;
  summary: ActivitySummary;
}
