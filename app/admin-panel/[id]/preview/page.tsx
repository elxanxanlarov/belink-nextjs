import { notFound, redirect } from "next/navigation";
import CustomerPreviewClient from "@/components/admin/CustomerPreviewClient";
import type { PlansPreview } from "@/components/dashboard/PlansView";
import PublicShopView from "@/components/shop/PublicShopView";
import { isPaidPlanId, isPlanMonths, planPrice } from "@/data/shopPlans";
import { validateAdminSecretId } from "@/lib/adminAuth";
import { getAdminSession } from "@/lib/adminSession";
import { PRODUCT_ORDER } from "@/lib/planGuard";
import { isPreviewStateId, previewPlan, sampleShop } from "@/lib/planPreview";
import { prisma } from "@/lib/prisma";
import { serializeProfile } from "@/lib/profileData";
import type { DashboardProduct, DashboardTab, UserProfileData } from "@/types";

type Query = Record<string, string | string[] | undefined>;

interface PreviewPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<Query>;
}

const TABS: DashboardTab[] = ["products", "plans", "stats", "design", "profile"];
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
const clampCount = (value: string | undefined, fallback: number, max: number) => {
  const parsed = Number(value);
  return value !== undefined && Number.isInteger(parsed) ? Math.max(0, Math.min(max, parsed)) : fallback;
};

async function realShop(userId: string): Promise<{ profile: UserProfileData; products: DashboardProduct[] } | null> {
  if (!/^[a-f0-9]{24}$/i.test(userId)) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      _count: { select: { products: true, categories: true } },
      products: { include: { category: true }, orderBy: PRODUCT_ORDER },
    },
  });
  if (!user) return null;
  return { profile: serializeProfile(user), products: user.products };
}

/** `checkout=standard-1` → ödəniş pəncərəsi açıq; `pending=1` → çek yoxlanılır. */
function plansPreview(query: Query): PlansPreview {
  const [plan, months] = (first(query.checkout) ?? "").split("-");
  const monthsNum = Number(months);
  const checkout = isPaidPlanId(plan) && isPlanMonths(monthsNum) ? { plan, months: monthsNum } : undefined;
  const requests =
    first(query.pending) === "1"
      ? [
          {
            id: "preview-request",
            plan: "standard",
            months: 1,
            amount: planPrice("standard", 1),
            status: "pending" as const,
            note: null,
            createdAt: new Date().toISOString(),
            reviewedAt: null,
          },
        ]
      : [];
  return { checkout, requests };
}

/** Admin üçün müştəri panelinin önbaxışı; düymələr simulyasiya olunur, bazaya heç nə yazılmır. */
export default async function CustomerPreviewPage({ params, searchParams }: PreviewPageProps) {
  const { id } = await params;
  if (!validateAdminSecretId(id) || !(await getAdminSession())) {
    redirect("/");
  }

  const query = await searchParams;
  const state = first(query.state);
  if (!isPreviewStateId(state)) notFound();

  const userId = first(query.userId);
  const shop = userId
    ? await realShop(userId)
    : sampleShop(clampCount(first(query.products), 159, 600), clampCount(first(query.categories), 20, 120));
  if (!shop) notFound();

  const plan = previewPlan(state, shop.profile.productCount, shop.profile.categoryCount);
  const profile: UserProfileData = { ...shop.profile, plan };
  const tab = first(query.tab);

  if (tab === "shop") {
    if (userId && profile.username) {
      redirect(`/${profile.username}?as=${plan.visibleLimit === null || plan.hasPremium ? "full" : "free"}`);
    }
    const visible = plan.visibleLimit === null ? shop.products : shop.products.slice(0, plan.visibleLimit);
    return (
      <PublicShopView
        user={{ ...profile, products: visible.map((p) => ({ ...p, category: p.category ?? null })) }}
        trackId={null}
      />
    );
  }

  const overFree = plan.plan === "free" && plan.limits !== null;
  const notice =
    state === "notice" && overFree && (profile.productCount > plan.limits!.products || profile.categoryCount > plan.limits!.categories)
      ? "notice"
      : state === "addProduct"
        ? "products"
        : state === "addCategory"
          ? "categories"
          : null;

  return (
    <CustomerPreviewClient
      key={`${state}-${tab}`}
      profile={profile}
      products={shop.products}
      initialTab={TABS.find((t) => t === tab) ?? "products"}
      notice={notice}
      plans={plansPreview(query)}
    />
  );
}
