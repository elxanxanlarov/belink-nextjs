import type { StatsLevel } from "@/data/shopPlans";
import type { TrafficSource } from "@/lib/trackShared";

export interface StatsTotals {
  views: number;
  visitors: number;
  productViews: number;
  cartAdds: number;
  whatsappClicks: number;
  socialClicks: number;
}

export interface StatsDailyPoint {
  date: string;
  views: number;
  visitors: number;
  whatsappClicks: number;
}

export interface StatsProductRow {
  id: string;
  title: string;
  imageUrl: string;
  views: number;
  cartAdds: number;
  whatsappClicks: number;
}

export interface StatsSourceRow {
  source: TrafficSource;
  count: number;
}

export interface ShopStatsData {
  level: StatsLevel;
  days: number;
  totals: StatsTotals;
  daily: StatsDailyPoint[];
  products: StatsProductRow[];
  sources: StatsSourceRow[];
}

export interface PlatformShopRow {
  id: string;
  username: string | null;
  shopName: string | null;
  name: string | null;
  image: string | null;
  totals: StatsTotals;
}

export interface PlatformStatsData {
  days: number;
  totals: StatsTotals;
  daily: StatsDailyPoint[];
  sources: StatsSourceRow[];
  shops: PlatformShopRow[];
  sales: {
    active: number;
    overLimit: number;
    expiringSoon: number;
    monthRevenue: number;
    periodRevenue: number;
  };
}

export interface PlanPaymentItem {
  id: string;
  plan: string;
  months: number;
  amount: number;
  startsAt: string;
  endsAt: string;
  staffEmail: string | null;
  createdAt: string;
}
