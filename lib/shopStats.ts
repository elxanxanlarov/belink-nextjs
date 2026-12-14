import { prisma } from "@/lib/prisma";
import { BAKU_OFFSET_MS } from "@/lib/shopPlan";
import { isTrafficSource, type StatEvent, type TrafficSource } from "@/lib/trackShared";
import type { StatsLevel } from "@/data/shopPlans";
import type { ShopStatsData, StatsDailyPoint, StatsProductRow, StatsTotals } from "@/types";

const DAY_MS = 86_400_000;
const TOP_PRODUCTS_STANDARD = 5;

/** Bakı günü: "YYYY-MM-DD". */
export function bakuDate(date: Date = new Date()): string {
  return new Date(date.getTime() + BAKU_OFFSET_MS).toISOString().slice(0, 10);
}

/** Bu gün daxil olmaqla son `days` günün siyahısı (köhnədən yeniyə). */
export function lastDays(days: number, now: Date = new Date()): string[] {
  return Array.from({ length: days }, (_, i) => bakuDate(new Date(now.getTime() - (days - 1 - i) * DAY_MS)));
}

/** Sayğacı bir vahid artırır. Eyni anda iki sorğu eyni sətri yaratmaq istəsə, ikinci cəhd artırmaya düşür. */
export async function incrementStat(key: {
  userId: string;
  productId?: string;
  event: StatEvent;
  source: TrafficSource;
}): Promise<void> {
  const unique = {
    userId: key.userId,
    date: bakuDate(),
    event: key.event,
    source: key.source,
    productId: key.productId ?? "",
  };
  const write = () =>
    prisma.shopDailyStat.upsert({
      where: { userId_date_event_source_productId: unique },
      create: { ...unique, count: 1 },
      update: { count: { increment: 1 } },
    });
  try {
    await write();
  } catch {
    await write();
  }
}

const EMPTY_TOTALS: StatsTotals = {
  views: 0,
  visitors: 0,
  productViews: 0,
  cartAdds: 0,
  whatsappClicks: 0,
  socialClicks: 0,
};

const EVENT_TO_TOTAL: Record<StatEvent, keyof StatsTotals> = {
  shop_view: "views",
  visitor: "visitors",
  product_view: "productViews",
  cart_add: "cartAdds",
  whatsapp_click: "whatsappClicks",
  social_click: "socialClicks",
};

async function getDailySeries(dates: string[], userId?: string) {
  const rows = await prisma.shopDailyStat.groupBy({
    by: ["date", "event"],
    where: { ...(userId ? { userId } : {}), date: { gte: dates[0], lte: dates[dates.length - 1] } },
    _sum: { count: true },
  });

  const totals: StatsTotals = { ...EMPTY_TOTALS };
  const byDate = new Map<string, StatsDailyPoint>(
    dates.map((date) => [date, { date, views: 0, visitors: 0, whatsappClicks: 0 }])
  );
  for (const row of rows) {
    const field = EVENT_TO_TOTAL[row.event as StatEvent];
    if (!field) continue;
    const count = row._sum.count ?? 0;
    totals[field] += count;
    const point = byDate.get(row.date);
    if (point && (field === "views" || field === "visitors" || field === "whatsappClicks")) point[field] += count;
  }
  return { totals, daily: Array.from(byDate.values()) };
}

async function getSources(dates: string[], userId?: string) {
  const rows = await prisma.shopDailyStat.groupBy({
    by: ["source"],
    where: {
      ...(userId ? { userId } : {}),
      event: "visitor",
      date: { gte: dates[0], lte: dates[dates.length - 1] },
    },
    _sum: { count: true },
  });
  return rows
    .flatMap((r) => (isTrafficSource(r.source) ? [{ source: r.source, count: r._sum.count ?? 0 }] : []))
    .sort((a, b) => b.count - a.count);
}

async function getProductRows(userId: string, dates: string[]): Promise<StatsProductRow[]> {
  const rows = await prisma.shopDailyStat.groupBy({
    by: ["productId", "event"],
    where: {
      userId,
      productId: { not: "" },
      event: { in: ["product_view", "cart_add", "whatsapp_click"] },
      date: { gte: dates[0], lte: dates[dates.length - 1] },
    },
    _sum: { count: true },
  });

  const counts = new Map<string, Pick<StatsProductRow, "views" | "cartAdds" | "whatsappClicks">>();
  for (const row of rows) {
    const entry = counts.get(row.productId) ?? { views: 0, cartAdds: 0, whatsappClicks: 0 };
    const count = row._sum.count ?? 0;
    if (row.event === "product_view") entry.views += count;
    else if (row.event === "cart_add") entry.cartAdds += count;
    else entry.whatsappClicks += count;
    counts.set(row.productId, entry);
  }
  if (counts.size === 0) return [];

  // Silinmiş məhsulların sayğacları siyahıda göstərilmir.
  const products = await prisma.product.findMany({
    where: { userId, id: { in: Array.from(counts.keys()) } },
    select: { id: true, title: true, imageUrl: true },
  });
  return products
    .map((p) => ({ ...p, ...counts.get(p.id)! }))
    .sort((a, b) => b.views - a.views || b.whatsappClicks - a.whatsappClicks);
}

/** Mağazanın statistikası. Paketə aid olmayan hissələr ümumiyyətlə qaytarılmır. */
export async function getShopStats(
  userId: string,
  level: StatsLevel,
  days: number,
  now: Date = new Date()
): Promise<ShopStatsData> {
  const dates = lastDays(days, now);
  const [{ totals, daily }, products, sources] = await Promise.all([
    getDailySeries(dates, userId),
    level === "basic" ? Promise.resolve([]) : getProductRows(userId, dates),
    level === "full" ? getSources(dates, userId) : Promise.resolve([]),
  ]);

  if (level === "basic") {
    return {
      level,
      days,
      totals: { ...EMPTY_TOTALS, views: totals.views },
      daily: daily.map((d) => ({ date: d.date, views: d.views, visitors: 0, whatsappClicks: 0 })),
      products: [],
      sources: [],
    };
  }
  return {
    level,
    days,
    totals,
    daily,
    products: level === "full" ? products : products.slice(0, TOP_PRODUCTS_STANDARD),
    sources,
  };
}

/** Bütün platforma üzrə statistika (admin). */
export async function getPlatformStats(days: number, now: Date = new Date()) {
  const dates = lastDays(days, now);
  const [{ totals, daily }, sources, shopRows] = await Promise.all([
    getDailySeries(dates),
    getSources(dates),
    prisma.shopDailyStat.groupBy({
      by: ["userId", "event"],
      where: { date: { gte: dates[0], lte: dates[dates.length - 1] } },
      _sum: { count: true },
    }),
  ]);

  const byShop = new Map<string, StatsTotals>();
  for (const row of shopRows) {
    const field = EVENT_TO_TOTAL[row.event as StatEvent];
    if (!field) continue;
    const entry = byShop.get(row.userId) ?? { ...EMPTY_TOTALS };
    entry[field] += row._sum.count ?? 0;
    byShop.set(row.userId, entry);
  }
  const users = byShop.size
    ? await prisma.user.findMany({
        where: { id: { in: Array.from(byShop.keys()) } },
        select: { id: true, username: true, shopName: true, name: true, image: true },
      })
    : [];
  const shops = users
    .map((u) => ({ ...u, totals: byShop.get(u.id)! }))
    .sort((a, b) => b.totals.views - a.totals.views);

  return { days, totals, daily, sources, shops };
}
