import type { ResolvedPlan } from "@/lib/shopPlan";

export type DashboardTab = "products" | "design" | "profile" | "plans" | "stats";

export interface Category {
  id: string;
  name: string;
  userId: string;
  createdAt: string | Date;
}

export interface DashboardProduct {
  id: string;
  title: string;
  price: number;
  imageUrl: string;
  images: string[];
  description?: string | null;
  userId: string;
  categoryId?: string | null;
  category?: Category | null;
  featured?: boolean;
  createdAt: string | Date;
}

export interface ProductFormData {
  title: string;
  price: number | string;
  imageUrl: string;
  description?: string;
}

export interface UserProfileData {
  id: string;
  name?: string | null;
  email?: string | null;
  image?: string | null;
  username?: string | null;
  shopName?: string | null;
  bio?: string | null;
  whatsappPhone?: string | null;
  instagram?: string | null;
  tiktok?: string | null;
  linkedin?: string | null;
  twitter?: string | null;
  facebook?: string | null;
  youtube?: string | null;
  plan: ResolvedPlan;
  /** İlk müştəri hədiyyəsini hələ aktiv edə bilər (/hediyye). */
  giftAvailable?: boolean;
  shopTemplate?: string;
  shopPalette?: string | null;
  banners?: string[];
  productCount: number;
  categoryCount: number;
}
