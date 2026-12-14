"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PlanCards } from "@/components/dashboard/PlanCards";
import { EARLY_GIFT, FREE_TRIAL_DAYS, SHOP_PLANS, type PlanId, type PlanMonths, type PlanOffer } from "@/data/shopPlans";

const STANDARD_LABELS: Record<PlanOffer, string> = {
  trial: `${FREE_TRIAL_DAYS} gün ödənişsiz sına`,
  gift: `${EARLY_GIFT.months} ay hədiyyəni aktiv et`,
  giftClaimed: "Paketimə bax",
};

/** Qeydiyyatdan əvvəlki səhifələrdə paket düyməsi: ödənişsiz başla, Standartı sına və ya Pro seç. */
export function landingPlanAction(onStart: (id: PlanId) => void, offer: PlanOffer | null = "trial") {
  function LandingPlanAction(id: PlanId, _months: PlanMonths, options?: { primary?: boolean }) {
    const label =
      id === "free" ? "Ödənişsiz başla" : id === "standard" && offer ? STANDARD_LABELS[offer] : `${SHOP_PLANS[id].name} paketini seç`;
    return (
      <button
        onClick={() => onStart(id)}
        className={`rounded-full font-bold transition-colors cursor-pointer ${
          options?.primary
            ? "min-h-14 px-5 text-base bg-[#1a7a4a] hover:bg-[#156040] text-white shadow-[0_14px_30px_-12px_rgba(26,122,74,0.7)]"
            : id === "standard"
              ? "min-h-12 px-5 text-sm bg-[#1a7a4a] hover:bg-[#156040] text-white"
              : "min-h-12 px-5 text-sm bg-gray-100 hover:bg-gray-200 text-gray-900"
        }`}
      >
        {label}
      </button>
    );
  }
  return LandingPlanAction;
}

/** Ana səhifədə paketlər; ətraflı müqayisə /paketler səhifəsindədir, alış müştəri panelindədir. */
export default function PricingSection({ onStart }: { onStart: () => void }) {
  return (
    <section id="paketler" className="scroll-mt-24 py-20 md:py-28 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col items-center text-center gap-4 max-w-2xl mx-auto mb-12">
          <span className="rounded-full px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] font-bold bg-[#e3f4e9] text-[#1a7a4a]">
            Paketlər
          </span>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] text-[#0b2a20]">
            Ödənişsiz başla, böyüdükcə paket seç
          </h2>
          <p className="text-gray-500 text-lg leading-relaxed">
            Standart paketi {FREE_TRIAL_DAYS} gün ödənişsiz sına, sonra ödənişsiz paketdə {SHOP_PLANS.free.limits.products} məhsulla davam
            et və ya özünə uyğun paketi seç.
          </p>
        </div>
        <PlanCards highlight="standard" offer="trial" renderAction={landingPlanAction(onStart)} />
        <div className="mt-8 flex justify-center">
          <Link
            href="/paketler"
            className="inline-flex items-center gap-2 min-h-12 px-6 rounded-full text-sm font-bold text-[#1a7a4a] bg-[#e3f4e9] hover:bg-[#d3eddc] transition-colors"
          >
            Paketləri ətraflı müqayisə et <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}
