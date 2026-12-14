"use client";

import React, { useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import type { PlanNoticeKind } from "@/components/dashboard/PlanNoticeModal";
import type { PlansPreview } from "@/components/dashboard/PlansView";
import { sampleDaily } from "@/components/dashboard/StatsPanel";
import { showToast } from "@/lib/swal";
import type { DashboardProduct, DashboardTab, ShopStatsData, UserProfileData } from "@/types";

interface CustomerPreviewClientProps {
  profile: UserProfileData;
  products: DashboardProduct[];
  initialTab: DashboardTab;
  notice: PlanNoticeKind | null;
  plans?: PlansPreview;
}

function sampleStats(profile: UserProfileData, products: DashboardProduct[]): ShopStatsData {
  const { statsLevel, statsDays } = profile.plan;
  const days = Math.min(30, statsDays);
  const daily = sampleDaily(days);
  const sum = (key: "views" | "visitors" | "whatsappClicks") => daily.reduce((total, d) => total + d[key], 0);
  const basic = statsLevel === "basic";
  return {
    level: statsLevel,
    days,
    daily,
    totals: {
      views: sum("views"),
      visitors: sum("visitors"),
      productViews: Math.round(sum("views") * 1.7),
      cartAdds: Math.round(sum("views") * 0.2),
      whatsappClicks: sum("whatsappClicks"),
      socialClicks: Math.round(sum("views") * 0.08),
    },
    products: basic
      ? []
      : products.slice(0, statsLevel === "full" ? 12 : 5).map((p, i) => ({
          id: p.id,
          title: p.title,
          imageUrl: p.imageUrl,
          views: 148 - i * 9,
          cartAdds: 31 - i * 2,
          whatsappClicks: 17 - i,
        })),
    sources:
      statsLevel === "full"
        ? [
            { source: "instagram", count: 412 },
            { source: "direct", count: 168 },
            { source: "tiktok", count: 121 },
            { source: "google", count: 37 },
          ]
        : [],
  };
}

const blocked = () => showToast("Bu önbaxışdır, dəyişiklik edilmir", "info");

export default function CustomerPreviewClient({ profile: initialProfile, products, initialTab, notice, plans }: CustomerPreviewClientProps) {
  const [tab, setTab] = useState<DashboardTab>(initialTab);
  // Simulyatorda "14 gün ödənişsiz" kimi düymələr profili yalnız burada dəyişir, bazaya yazılmır.
  const [profile, setProfile] = useState<UserProfileData>(initialProfile);
  return (
    <DashboardShell
      activeTab={tab}
      onTabChange={setTab}
      profile={profile}
      products={products}
      loading={false}
      onAdd={blocked}
      onEdit={blocked}
      onDelete={blocked}
      onProfileUpdated={setProfile}
      preview={{ stats: sampleStats(profile, products), notice, plans }}
    />
  );
}
