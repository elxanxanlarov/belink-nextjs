import React, { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getShopTitle } from "@/lib/shopTitle";
import { prisma } from "@/lib/prisma";
import { PRODUCT_ORDER, isProductHidden } from "@/lib/planGuard";
import { PLAN_USER_SELECT, limitProductImages, resolvePlan } from "@/lib/shopPlan";
import ProductDetailView from "@/components/shop/ProductDetailView";
import StorefrontProductView from "@/components/shop/storefront/StorefrontProductView";
import { resolveShopTemplate } from "@/data/shopTemplates";

interface ProductPageProps {
  params: Promise<{ username: string; productId: string }>;
}

const productSelect = {
  id: true,
  title: true,
  price: true,
  imageUrl: true,
  images: true,
  description: true,
  categoryId: true,
  category: {
    select: { id: true, name: true },
  },
} as const;

const getProduct = cache(async (username: string, productId: string) => {
  if (!/^[a-f0-9]{24}$/i.test(productId)) return null;

  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      user: { username: username.toLowerCase().trim() },
    },
    select: {
      ...productSelect,
      createdAt: true,
      user: {
        select: {
          id: true,
          username: true,
          shopName: true,
          name: true,
          image: true,
          whatsappPhone: true,
          ...PLAN_USER_SELECT,
          shopTemplate: true,
          shopPalette: true,
        },
      },
    },
  });
  if (!product) return null;

  // Paket limitinə görə gizlədilmiş məhsul birbaşa linklə də açılmır.
  const plan = resolvePlan(product.user);
  if (await isProductHidden(product.user.id, product, plan)) return null;
  return { product, plan };
});

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { username, productId } = await params;
  const found = await getProduct(username, productId);
  if (!found) return {};

  const { product } = found;
  const shopTitle = getShopTitle(product.user);
  return {
    title: `${product.title} — ${shopTitle} | Belink`,
    description: product.description || `${product.title} — ${product.price} AZN`,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { username, productId } = await params;
  const found = await getProduct(username, productId);

  if (!found || !found.product.user.username) {
    notFound();
  }

  const { product, plan } = found;

  const otherProducts = await prisma.product.findMany({
    where: { userId: product.user.id, id: { not: product.id } },
    select: productSelect,
    orderBy: PRODUCT_ORDER,
    take: 8,
  });

  const { user, createdAt: _createdAt, ...rawProduct } = product;
  const productData = limitProductImages(rawProduct, plan.maxImages);
  const shop = {
    id: user.id,
    username: user.username ?? username,
    shopName: user.shopName,
    name: user.name,
    image: user.image,
    whatsappPhone: user.whatsappPhone,
  };

  // Premium şablonu olan mağazada məhsul səhifəsi də həmin dizaynda göstərilir.
  const template = resolveShopTemplate(user.shopTemplate, {
    userId: user.id,
    hasPremium: plan.hasPremium,
    hasCustomDesign: plan.hasCustomDesign,
  });
  if (template.premium) {
    return (
      <StorefrontProductView
        key={productData.id}
        shop={shop}
        product={productData}
        otherProducts={otherProducts}
        template={template}
        paletteId={user.shopPalette}
        shopPath={`/${shop.username}`}
      />
    );
  }

  return <ProductDetailView key={productData.id} shop={shop} product={productData} otherProducts={otherProducts} />;
}
