import type { User } from "@prisma/client";
import { earlyGiftState } from "@/lib/earlyGift";
import { resolvePlan } from "@/lib/shopPlan";
import type { UserProfileData } from "@/types";

type ProfileUser = User & { _count: { products: number; categories: number } };

/** Müştəri panelinin gördüyü profil; admin önbaxışı da eyni formatdan istifadə edir. */
export function serializeProfile(user: ProfileUser): UserProfileData {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    username: user.username,
    shopName: user.shopName,
    bio: user.bio,
    whatsappPhone: user.whatsappPhone,
    instagram: user.instagram,
    tiktok: user.tiktok,
    linkedin: user.linkedin,
    twitter: user.twitter,
    facebook: user.facebook,
    youtube: user.youtube,
    plan: resolvePlan(user),
    giftAvailable: earlyGiftState(user) === "offer",
    shopTemplate: user.shopTemplate,
    shopPalette: user.shopPalette,
    banners: user.banners,
    productCount: user._count.products,
    categoryCount: user._count.categories,
  };
}
