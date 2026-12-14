"use client";

import React, { useEffect, useRef } from "react";
import { PartyPopper, Package } from "lucide-react";
import { SHOP_PLANS, planLimits, recommendPlan } from "@/data/shopPlans";
import { daysLeft, formatAzDate, hiddenProductCount } from "@/lib/shopPlan";
import type { UserProfileData } from "@/types";

/** notice: limiti keçmiş mağazaya təbrik; products/categories: yeni əlavə limitə dirənib. */
export type PlanNoticeKind = "notice" | "products" | "categories";

interface PlanNoticeModalProps {
  kind: PlanNoticeKind;
  profile: UserProfileData;
  onClose: () => void;
  onOpenPlans: () => void;
}

function NoticeBody({ profile }: { profile: UserProfileData }) {
  const { plan, productCount, categoryCount } = profile;
  const free = SHOP_PLANS.free.limits;
  const recommendedId = recommendPlan(productCount, categoryCount, profile.plan.promo) ?? "pro";
  const recommended = { ...SHOP_PLANS[recommendedId], limits: planLimits(recommendedId, profile.plan.promo) };
  const hidden = hiddenProductCount(plan, productCount);

  return (
    <div className="flex flex-col gap-3.5 text-sm text-gray-600 leading-relaxed">
      <p>
        Hazırda mağazanızda <strong className="text-gray-900">{productCount} məhsul</strong> və{" "}
        <strong className="text-gray-900">{categoryCount} kateqoriya</strong> var.
      </p>
      <p>
        Sizə daha keyfiyyətli xidmət göstərmək üçün paketlərə keçirik. Ödənişsiz olaraq {free.products} məhsul və{" "}
        {free.categories} kateqoriya istifadə edə bilərsiniz. {recommended.name} paketlə {recommended.limits.products}{" "}
        məhsula qədər yer, fərqli mağaza şablonları və statistika açılır, qiymət ayda {recommended.prices![1]} AZN-dən
        başlayır.
      </p>
      <p className="rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 px-4 py-3 font-medium">
        {productCount <= free.products ? (
          <>Mövcud kateqoriyalarınız qalır, yalnız yenisini yaratmaq üçün paket lazımdır.</>
        ) : hidden > 0 ? (
          <>
            Mağazada ən yeni {free.products} məhsul görünür, <strong>{hidden} məhsul gizlidir</strong>. Heç bir məhsulunuz
            silinməyib, paket alanda hamısı dərhal qayıdır.
          </>
        ) : (
          <>
            <strong>{daysLeft(plan.graceEndsAt)} gün ərzində</strong> ({formatAzDate(plan.graceEndsAt)} tarixinədək) hər
            şey olduğu kimi qalır. Sonra mağazada ən yeni {free.products} məhsul görünəcək. Heç bir məhsulunuz
            silinməyəcək.
          </>
        )}
      </p>
    </div>
  );
}

export const PlanNoticeModal: React.FC<PlanNoticeModalProps> = ({ kind, profile, onClose, onOpenPlans }) => {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const isNotice = kind === "notice";
  const planName = SHOP_PLANS[profile.plan.plan].name;
  const limits = profile.plan.limits ?? SHOP_PLANS.free.limits;

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-notice-title"
        className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 sm:p-8 flex flex-col gap-5"
      >
        <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
          {isNotice ? <PartyPopper size={26} /> : <Package size={26} />}
        </div>
        <h2 id="plan-notice-title" className="text-xl sm:text-2xl font-extrabold text-gray-900 leading-tight">
          {isNotice ? "Təbrik edirik, mağazanız böyüyür! 🎉" : "Paketinizin limiti dolub"}
        </h2>

        {isNotice ? (
          <NoticeBody profile={profile} />
        ) : (
          <p className="text-sm text-gray-600 leading-relaxed">
            {planName} paketdə ən çox{" "}
            <strong className="text-gray-900">
              {kind === "products" ? `${limits.products} məhsul` : `${limits.categories} kateqoriya`}
            </strong>{" "}
            ola bilər. Sizdə hazırda{" "}
            {kind === "products" ? `${profile.productCount} məhsul` : `${profile.categoryCount} kateqoriya`} var. Daha
            çoxu üçün paketinizi yeniləyin.
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            ref={primaryRef}
            onClick={onOpenPlans}
            className="flex-1 min-h-12 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Paketlərə bax
          </button>
          <button
            onClick={onClose}
            className="min-h-12 px-6 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold transition-colors cursor-pointer"
          >
            {isNotice ? "Sonra" : "Bağla"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlanNoticeModal;
