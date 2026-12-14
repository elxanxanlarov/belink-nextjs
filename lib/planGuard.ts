import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT, resolvePlan, type ResolvedPlan } from "@/lib/shopPlan";
import { SHOP_PLANS } from "@/data/shopPlans";

export interface PlanUsage {
  plan: ResolvedPlan;
  products: number;
  categories: number;
}

export async function getPlanUsage(userId: string): Promise<PlanUsage | null> {
  const [user, products, categories] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: PLAN_USER_SELECT }),
    prisma.product.count({ where: { userId } }),
    prisma.category.count({ where: { userId } }),
  ]);
  return user ? { plan: resolvePlan(user), products, categories } : null;
}

/** Yeni məhsul/kateqoriya üçün yer yoxdursa müştəriyə göstəriləcək mətn, varsa `null`. */
export async function planLimitError(userId: string, kind: "products" | "categories"): Promise<string | null> {
  const usage = await getPlanUsage(userId);
  if (!usage?.plan.limits) return null;

  const limit = usage.plan.limits[kind];
  if (usage[kind] < limit) return null;

  const what = kind === "products" ? "məhsul" : "kateqoriya";
  return `${SHOP_PLANS[usage.plan.plan].name} paketdə ən çox ${limit} ${what} ola bilər. Daha çoxu üçün paketinizi yeniləyin.`;
}

/**
 * Məhsulun şəkil sayı paketə sığmırsa müştəriyə göstəriləcək mətn, sığırsa `null`.
 * `alreadyHas`: redaktədə məhsulda onsuz da olan şəkil sayı. Paket kiçilsə də köhnə şəkillər silinmir, sadəcə yenisi əlavə olunmur.
 */
export async function imageLimitError(userId: string, count: number, alreadyHas = 0): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: PLAN_USER_SELECT });
  if (!user) return null;
  const plan = resolvePlan(user);
  if (count <= Math.max(plan.maxImages, alreadyHas)) return null;
  return `${SHOP_PLANS[plan.plan].name} paketdə hər məhsula ən çox ${plan.maxImages} şəkil yükləmək olar. Daha çoxu üçün paketinizi yeniləyin.`;
}

/** Mağazanın ictimai səhifəsində görünən məhsulların sırası; hər yerdə eyni olmalıdır. */
export const PRODUCT_ORDER = [{ createdAt: "desc" as const }, { id: "desc" as const }];

/** Məhsul paket limitinə görə gizlədilibmi? */
export async function isProductHidden(
  userId: string,
  product: { id: string; createdAt: Date },
  plan: ResolvedPlan
): Promise<boolean> {
  if (plan.visibleLimit === null) return false;
  const newer = await prisma.product.count({
    where: {
      userId,
      OR: [{ createdAt: { gt: product.createdAt } }, { createdAt: product.createdAt, id: { gt: product.id } }],
    },
  });
  return newer >= plan.visibleLimit;
}
