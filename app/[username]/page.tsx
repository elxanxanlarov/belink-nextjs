import React from "react";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getAdminSession } from "@/lib/adminSession";
import { PRODUCT_ORDER } from "@/lib/planGuard";
import { PLAN_USER_SELECT, limitProductImages, resolvePlan } from "@/lib/shopPlan";
import { prisma } from "@/lib/prisma";
import PublicShopView from "@/components/shop/PublicShopView";
import StorefrontView from "@/components/shop/storefront/StorefrontView";
import {
  canPreviewTemplate,
  getShopTemplate,
  isRestrictedTemplate,
  isShopTemplateId,
  resolveShopTemplate,
} from "@/data/shopTemplates";
import { SHOP_PLANS } from "@/data/shopPlans";

type Param = string | string[] | undefined;

interface ShopPageProps {
  params: Promise<{ username: string }>;
  searchParams: Promise<{ template?: Param; palette?: Param; as?: Param }>;
}

export default async function UserShopPage({ params, searchParams }: ShopPageProps) {
  const { username } = await params;
  const { template: previewParam, palette: paletteParam, as: asParam } = await searchParams;

  const owner = await prisma.user.findUnique({
    where: { username: username.toLowerCase().trim() },
    select: { id: true, ...PLAN_USER_SELECT },
  });
  if (!owner) {
    notFound();
  }

  const plan = resolvePlan(owner);
  // ?as=free|full: admin limitli və limitsiz görünüşü müqayisə edə bilsin (alıcıya təsir etmir).
  const adminView = asParam === "free" || asParam === "full" ? (await getAdminSession()) !== null : false;
  const asFree = adminView && asParam === "free";
  const visibleLimit = adminView ? (asFree ? SHOP_PLANS.free.limits.products : null) : plan.visibleLimit;

  const user = await prisma.user.findUnique({
    where: { id: owner.id },
    select: {
      id: true,
      name: true,
      username: true,
      shopName: true,
      bio: true,
      image: true,
      whatsappPhone: true,
      instagram: true,
      tiktok: true,
      linkedin: true,
      twitter: true,
      facebook: true,
      youtube: true,
      shopTemplate: true,
      shopPalette: true,
      banners: true,
      products: {
        select: {
          id: true,
          title: true,
          price: true,
          imageUrl: true,
          images: true,
          description: true,
          featured: true,
          categoryId: true,
          category: {
            select: { id: true, name: true },
          },
        },
        orderBy: PRODUCT_ORDER,
        ...(visibleLimit !== null ? { take: visibleLimit } : {}),
      },
    },
  });

  if (!user) {
    notFound();
  }

  const { shopTemplate, shopPalette, ...rest } = user;
  const maxImages = asFree ? SHOP_PLANS.free.limits.images : plan.maxImages;
  const shop = { ...rest, products: rest.products.map((p) => limitProductImages(p, maxImages)) };

  // ?template=<id> şablona önbaxış üçündür; mağazanın saxlanmış seçimini dəyişmir.
  let isPreview = isShopTemplateId(previewParam);
  if (isPreview && isRestrictedTemplate(getShopTemplate(previewParam as string))) {
    const [session, admin] = await Promise.all([auth(), getAdminSession()]);
    isPreview = canPreviewTemplate(getShopTemplate(previewParam as string), {
      isAdmin: admin !== null,
      viewerId: session?.user?.id,
      shopUserId: shop.id,
    });
  }

  const template = isPreview
    ? getShopTemplate(previewParam as string)
    : resolveShopTemplate(shopTemplate, {
        userId: shop.id,
        hasPremium: plan.hasPremium && !asFree,
        hasCustomDesign: plan.hasCustomDesign && !asFree,
      });

  if (!template.premium) {
    return <PublicShopView user={shop} trackId={isPreview || adminView ? null : shop.id} />;
  }

  const previewPalette = Array.isArray(paletteParam) ? paletteParam[0] : paletteParam;

  return (
    <StorefrontView
      user={shop}
      template={template}
      paletteId={isPreview ? (previewPalette ?? shopPalette) : shopPalette}
      mode={isPreview ? "preview" : "live"}
    />
  );
}
