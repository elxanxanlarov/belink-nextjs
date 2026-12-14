"use client";

import React, { useCallback, useEffect, useState } from "react";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { ProductList } from "@/components/dashboard/ProductList";
import { ProfileView } from "@/components/dashboard/ProfileView";
import { DesignView } from "@/components/dashboard/DesignView";
import { BottomNav } from "@/components/dashboard/BottomNav";
import { PlansView, type PlansPreview } from "@/components/dashboard/PlansView";
import { StatsView } from "@/components/dashboard/StatsView";
import { PlanBanner, PlanShortcuts } from "@/components/dashboard/PlanBanner";
import { PlanNoticeModal, type PlanNoticeKind } from "@/components/dashboard/PlanNoticeModal";
import { shouldShowPlanNotice } from "@/lib/shopPlan";
import type { DashboardProduct, DashboardTab, ShopStatsData, UserProfileData } from "@/types";

const NOTICE_SNOOZE_MS = 3 * 86_400_000;
const noticeKey = (userId: string) => `belink_plan_notice_${userId}`;

export interface DashboardShellProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  profile: UserProfileData | null;
  products: DashboardProduct[];
  loading: boolean;
  onAdd: () => void;
  onEdit: (product: DashboardProduct) => void;
  onDelete: (productId: string) => void;
  onToggleFeatured?: (product: DashboardProduct) => void;
  onProfileUpdated: (updated: UserProfileData) => void;
  /** Admin önbaxışı: heç nə yazılmır, çıxış və WhatsApp söndürülür. */
  preview?: { stats: ShopStatsData; notice: PlanNoticeKind | null; plans?: PlansPreview };
}

function isSnoozed(userId: string): boolean {
  try {
    const saved = Number(window.localStorage.getItem(noticeKey(userId)));
    return saved > 0 && Date.now() - saved < NOTICE_SNOOZE_MS;
  } catch {
    return false;
  }
}

/** Müştəri panelinin görünüşü; real panel və admin önbaxışı eyni komponentdən istifadə edir. */
export const DashboardShell: React.FC<DashboardShellProps> = ({
  activeTab,
  onTabChange,
  profile,
  products,
  loading,
  onAdd,
  onEdit,
  onDelete,
  onToggleFeatured,
  onProfileUpdated,
  preview,
}) => {
  const [notice, setNotice] = useState<PlanNoticeKind | null>(preview?.notice ?? null);
  const isPreview = Boolean(preview);

  const profileId = profile?.id;
  const needsNotice = Boolean(
    profile && shouldShowPlanNotice(profile.plan, profile.productCount, profile.categoryCount)
  );

  // Mesaj yalnız server 7 günlük sayımı qeyd edəndən sonra göstərilir ki, tarix düzgün olsun.
  useEffect(() => {
    if (isPreview || !profileId || !needsNotice || isSnoozed(profileId)) return;
    let cancelled = false;
    fetch("/api/user/plan-notice", { method: "POST" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.plan) return;
        if (profile) onProfileUpdated({ ...profile, plan: data.plan });
        setNotice("notice");
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
    // Profilin digər sahələri dəyişəndə mesaj təkrar çıxmamalıdır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreview, profileId, needsNotice]);

  const closeNotice = useCallback(() => {
    if (!isPreview && profileId) {
      try {
        window.localStorage.setItem(noticeKey(profileId), String(Date.now()));
      } catch {
        // storage bağlıdırsa mesaj növbəti girişdə yenə çıxar
      }
    }
    setNotice(null);
  }, [isPreview, profileId]);

  const openPlans = useCallback(() => {
    closeNotice();
    onTabChange("plans");
  }, [closeNotice, onTabChange]);

  const handleAdd = () => {
    const limit = profile?.plan.limits?.products;
    if (limit !== undefined && products.length >= limit) {
      setNotice("products");
      return;
    }
    onAdd();
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-12">
      <DashboardHeader
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenAddModal={handleAdd}
        profile={profile}
        productCount={products.length}
        readOnly={isPreview}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-8">
        {profile && activeTab !== "plans" && <PlanBanner profile={profile} onOpenPlans={openPlans} />}

        {activeTab === "products" && (
          <>
            {profile && (
              <PlanShortcuts profile={profile} onOpenPlans={openPlans} onOpenStats={() => onTabChange("stats")} />
            )}
            <ProductList
              products={products}
              loading={loading}
              onEdit={onEdit}
              onDelete={onDelete}
              onToggleFeatured={onToggleFeatured}
              onAdd={handleAdd}
              visibleLimit={profile?.plan.visibleLimit ?? null}
            />
          </>
        )}

        {activeTab === "plans" && profile && <PlansView profile={profile} readOnly={isPreview} onProfileUpdated={onProfileUpdated} preview={preview?.plans} />}

        {activeTab === "stats" && profile && (
          <StatsView profile={profile} onOpenPlans={openPlans} previewStats={preview?.stats} />
        )}

        {activeTab === "design" && (
          <DesignView profile={profile} onProfileUpdated={onProfileUpdated} onOpenPlans={openPlans} preview={isPreview} />
        )}

        {activeTab === "profile" && (
          <div inert={isPreview}>
            <ProfileView initialProfile={profile} onProfileUpdated={onProfileUpdated} />
          </div>
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenAddModal={handleAdd}
        username={profile?.username}
      />

      {notice && profile && (
        <PlanNoticeModal kind={notice} profile={profile} onClose={closeNotice} onOpenPlans={openPlans} />
      )}
    </div>
  );
};

export default DashboardShell;
