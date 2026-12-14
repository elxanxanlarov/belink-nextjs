import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { BAKU_OFFSET_MS, PLAN_USER_SELECT, isExpiringSoon, isOverLimit, resolvePlan } from "@/lib/shopPlan";
import { SHOP_PLANS } from "@/data/shopPlans";
import { bakuDate, getPlatformStats, getShopStats } from "@/lib/shopStats";

const ALLOWED_DAYS = [7, 30, 90, 365];
const KEEP_DAYS = 365;
const DAY_MS = 86_400_000;

async function getSales(days: number, now: Date) {
  const local = new Date(now.getTime() + BAKU_OFFSET_MS);
  const monthStart = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - BAKU_OFFSET_MS);
  const periodStart = new Date(now.getTime() - days * DAY_MS);

  const [users, month, period] = await Promise.all([
    prisma.user.findMany({
      select: { ...PLAN_USER_SELECT, _count: { select: { products: true, categories: true } } },
    }),
    prisma.planPayment.aggregate({ where: { createdAt: { gte: monthStart } }, _sum: { amount: true } }),
    prisma.planPayment.aggregate({ where: { createdAt: { gte: periodStart } }, _sum: { amount: true } }),
  ]);

  const resolved = users.map((u) => ({ plan: resolvePlan(u, now), counts: u._count }));
  const free = SHOP_PLANS.free.limits;
  return {
    active: resolved.filter((r) => r.plan.status === "active" || r.plan.status === "grace").length,
    // Buraxılışdan əvvəl də neçə mağazanın limiti keçdiyi görünsün.
    overLimit: resolved.filter((r) =>
      r.plan.plan === "free"
        ? r.counts.products > free.products || r.counts.categories > free.categories
        : isOverLimit(r.plan, r.counts.products, r.counts.categories)
    ).length,
    expiringSoon: resolved.filter((r) => isExpiringSoon(r.plan, now)).length,
    monthRevenue: month._sum.amount ?? 0,
    periodRevenue: period._sum.amount ?? 0,
  };
}

/** ?days=30 — platforma statistikası; ?userId=... — bir mağazanın tam statistikası. */
export async function GET(req: NextRequest) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }

    const requested = Number(req.nextUrl.searchParams.get("days"));
    const days = ALLOWED_DAYS.includes(requested) ? requested : 30;
    const userId = req.nextUrl.searchParams.get("userId");

    if (userId !== null) {
      if (!/^[a-f0-9]{24}$/i.test(userId)) {
        return NextResponse.json({ error: "Yanlış istifadəçi identifikatoru." }, { status: 400 });
      }
      return NextResponse.json({ stats: await getShopStats(userId, "full", days) });
    }

    const now = new Date();
    const [platform, sales] = await Promise.all([getPlatformStats(days, now), getSales(days, now)]);
    return NextResponse.json({ stats: { ...platform, sales } });
  } catch (error) {
    console.error("Admin stats error:", error);
    return NextResponse.json({ error: "Statistika yüklənərkən xəta baş verdi." }, { status: 500 });
  }
}

/** 12 aydan köhnə sayğacları silir. */
export async function DELETE() {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }
    const { count } = await prisma.shopDailyStat.deleteMany({
      where: { date: { lt: bakuDate(new Date(Date.now() - KEEP_DAYS * DAY_MS)) } },
    });
    return NextResponse.json({ success: true, count });
  } catch (error) {
    console.error("Admin stats cleanup error:", error);
    return NextResponse.json({ error: "Köhnə statistika silinmədi." }, { status: 500 });
  }
}
