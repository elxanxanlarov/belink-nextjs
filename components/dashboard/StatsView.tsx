"use client";

import React, { useEffect, useState } from "react";
import { Copy, Loader2, Lock } from "lucide-react";
import { SHOP_PLANS } from "@/data/shopPlans";
import { showToast } from "@/lib/swal";
import { DailyChart, DaysPicker, ProductStatsTable, SourceBars, StatTiles } from "@/components/dashboard/StatsPanel";
import type { ShopStatsData, UserProfileData } from "@/types";

interface StatsViewProps {
  profile: UserProfileData;
  onOpenPlans: () => void;
  /** Admin önbaxışında hazır data verilir və sorğu göndərilmir. */
  previewStats?: ShopStatsData;
}

function LockedCard({ text, plan, onOpenPlans }: { text: string; plan: string; onOpenPlans: () => void }) {
  return (
    <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
      <Lock size={20} className="shrink-0 text-gray-500" />
      <p className="flex-1 text-sm text-gray-700 leading-relaxed">{text}</p>
      <button
        onClick={onOpenPlans}
        className="shrink-0 min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-xs font-bold transition-colors cursor-pointer"
      >
        {plan} paketlə aç
      </button>
    </div>
  );
}

export const StatsView: React.FC<StatsViewProps> = ({ profile, onOpenPlans, previewStats }) => {
  const { plan } = profile;
  const [days, setDays] = useState(Math.min(30, plan.statsDays));
  const [loaded, setLoaded] = useState<ShopStatsData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (previewStats) return;
    const controller = new AbortController();
    fetch(`/api/user/stats?days=${days}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setFailed(false);
        setLoaded(data.stats);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [days, previewStats]);

  const stats = previewStats ?? loaded;

  const copyLink = async (source: string) => {
    try {
      await navigator.clipboard.writeText(`https://belink.az/${profile.username}?utm_source=${source}`);
      showToast("Link kopyalandı", "success");
    } catch {
      showToast("Linki kopyalamaq mümkün olmadı", "error");
    }
  };

  if (failed) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center text-sm font-semibold text-gray-600">
        Statistika yüklənmədi. Səhifəni yeniləyin.
      </div>
    );
  }
  if (!stats) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-16 flex justify-center" role="status" aria-label="Yüklənir">
        <Loader2 size={26} className="animate-spin text-[#1a7a4a]" />
      </div>
    );
  }

  const isBasic = stats.level === "basic";
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-gray-900">Statistika</h2>
          <p className="text-sm text-gray-500">Son {stats.days} gün. Öz baxışlarınız sayılmır.</p>
        </div>
        <DaysPicker value={days} max={plan.statsDays} onChange={setDays} />
      </div>

      <StatTiles
        totals={stats.totals}
        keys={isBasic ? ["views"] : ["views", "visitors", "productViews", "cartAdds", "whatsappClicks", "socialClicks"]}
      />
      <DailyChart daily={stats.daily} metrics={isBasic ? ["views"] : ["views", "visitors", "whatsappClicks"]} />

      {!isBasic && (
        <ProductStatsTable
          products={stats.products}
          title={stats.level === "full" ? "Məhsullar üzrə" : "Ən çox baxılan 5 məhsul"}
        />
      )}
      {stats.level === "full" && <SourceBars sources={stats.sources} />}

      {plan.enforced && isBasic && (
        <LockedCard
          text="WhatsApp klikləri, ziyarətçilər, səbətə əlavələr və ən çox baxılan məhsullar, son 30 gün."
          plan={SHOP_PLANS.standard.name}
          onOpenPlans={onOpenPlans}
        />
      )}
      {plan.enforced && stats.level !== "full" && (
        <LockedCard
          text="Hər məhsul üzrə detal və alıcıların Instagram, TikTok, Google kimi haradan gəldiyi, son 12 ay."
          plan={SHOP_PLANS.pro.name}
          onOpenPlans={onOpenPlans}
        />
      )}

      {stats.level === "full" && profile.username && (
        <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-3">
          <h3 className="text-base font-extrabold text-gray-900">Dəqiq mənbə üçün linklər</h3>
          <p className="text-sm text-gray-600 leading-relaxed">
            Profil təsvirinizə bu linkləri qoysanız, hansı platformadan neçə alıcı gəldiyi dəqiq görünür.
          </p>
          <div className="flex flex-wrap gap-2">
            {(["instagram", "tiktok", "facebook", "whatsapp"] as const).map((source) => (
              <button
                key={source}
                onClick={() => copyLink(source)}
                className="min-h-11 px-4 rounded-full border border-gray-200 text-sm font-bold text-gray-800 hover:bg-gray-50 inline-flex items-center gap-2 capitalize cursor-pointer"
              >
                <Copy size={14} /> {source}
              </button>
            ))}
          </div>
        </section>
      )}
      <p className="text-xs text-gray-500">
        WhatsApp kliki alıcının sifariş düyməsinə basdığını göstərir; satışın baş tutması sizin söhbətinizdən asılıdır.
      </p>
    </div>
  );
};

export default StatsView;
