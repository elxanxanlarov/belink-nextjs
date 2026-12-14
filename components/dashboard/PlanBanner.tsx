"use client";

import React from "react";
import { AlertTriangle, BarChart3, Clock, Package } from "lucide-react";
import { SHOP_PLANS } from "@/data/shopPlans";
import { daysLeft, formatAzDate, hiddenProductCount, isExpiringSoon, shouldShowPlanNotice } from "@/lib/shopPlan";
import type { UserProfileData } from "@/types";

interface PlanBannerProps {
  profile: UserProfileData;
  onOpenPlans: () => void;
}

function bannerContent(profile: UserProfileData): { tone: "warn" | "danger"; text: string } | null {
  const { plan, productCount, categoryCount } = profile;
  const hidden = hiddenProductCount(plan, productCount);

  if (plan.status === "trial") {
    const left = daysLeft(plan.trialEndsAt);
    return {
      tone: left <= 3 ? "danger" : "warn",
      text: `Standart paketin ödənişsiz sınağı: ${left} gün qalıb. ${formatAzDate(plan.trialEndsAt)} tarixindən sonra mağaza ödənişsiz paketə keçəcək (Klassik dizayn, ${SHOP_PLANS.free.limits.products} məhsul); şablon və bannerləri saxlamaq üçün paket seçin.`,
    };
  }
  if (plan.status === "grace") {
    return {
      tone: "danger",
      text: `Paketinizin vaxtı bitib. Hər şey ${formatAzDate(plan.graceEndsAt)} tarixinədək işləyir, sonra ödənişsiz limitlərə keçəcək.`,
    };
  }
  if (isExpiringSoon(plan)) {
    return {
      tone: "warn",
      text: `${SHOP_PLANS[plan.plan].name} paketinizin bitməsinə ${daysLeft(plan.expiresAt)} gün qalıb (${formatAzDate(plan.expiresAt)}).`,
    };
  }
  if (hidden > 0) {
    return { tone: "danger", text: `${hidden} məhsulunuz mağazada gizlidir. Paket alanda hamısı dərhal qayıdır.` };
  }
  if (plan.status === "legacyGrace" && shouldShowPlanNotice(plan, productCount, categoryCount)) {
    const limit = SHOP_PLANS.free.limits.products;
    return {
      tone: "warn",
      text:
        productCount > limit
          ? `${daysLeft(plan.graceEndsAt)} gün qalıb: ${formatAzDate(plan.graceEndsAt)} tarixindən sonra mağazada ən yeni ${limit} məhsul görünəcək.`
          : `Ödənişsiz paketdə ən çox ${SHOP_PLANS.free.limits.categories} kateqoriya ola bilər. Mövcud kateqoriyalarınız qalır.`,
    };
  }
  return null;
}

export const PlanBanner: React.FC<PlanBannerProps> = ({ profile, onOpenPlans }) => {
  const content = bannerContent(profile);
  if (!content) return null;
  const danger = content.tone === "danger";
  const Icon = danger ? AlertTriangle : Clock;

  return (
    <div
      role="status"
      className={`mb-5 rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 ${
        danger ? "bg-red-50 border-red-200 text-red-900" : "bg-amber-50 border-amber-200 text-amber-950"
      }`}
    >
      <Icon size={18} className="shrink-0 hidden sm:block" />
      <p className="flex-1 text-sm font-semibold leading-relaxed">{content.text}</p>
      <button
        onClick={onOpenPlans}
        className="shrink-0 min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-xs font-bold transition-colors cursor-pointer"
      >
        Paketlərə bax
      </button>
    </div>
  );
};

/** Mobil menyuda yer olmadığı üçün Paketlər və Statistikaya giriş məhsul siyahısının üstündədir. */
export function PlanShortcuts({
  profile,
  onOpenPlans,
  onOpenStats,
}: PlanBannerProps & { onOpenStats: () => void }) {
  const { plan, productCount } = profile;
  return (
    <div className="md:hidden mb-4 flex gap-2.5">
      <button
        onClick={onOpenStats}
        className="flex-1 min-h-12 px-4 rounded-2xl bg-white border border-gray-200 text-gray-800 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <BarChart3 size={16} className="text-[#1a7a4a]" /> Statistika
      </button>
      <button
        onClick={onOpenPlans}
        className="flex-1 min-h-12 px-4 rounded-2xl bg-white border border-gray-200 text-gray-800 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        <Package size={16} className="text-[#1a7a4a]" />
        {plan.status === "lifetime" ? "Premium" : plan.status === "trial" ? "Sınaq" : SHOP_PLANS[plan.plan].name}
        {plan.limits && (
          <span className="text-xs font-semibold text-gray-500 tabular-nums">
            {productCount}/{plan.limits.products}
          </span>
        )}
      </button>
    </div>
  );
}

export default PlanBanner;
