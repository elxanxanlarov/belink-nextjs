"use client";

import React, { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { DailyChart, DaysPicker, ProductStatsTable, SourceBars, StatTiles } from "@/components/dashboard/StatsPanel";
import type { ShopStatsData } from "@/types";

interface CustomerStatsModalProps {
  shop: { id: string; title: string };
  onClose: () => void;
}

/** Bir mağazanın tam statistikası; müştərinin paketindən asılı deyil. */
export const CustomerStatsModal: React.FC<CustomerStatsModalProps> = ({ shop, onClose }) => {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<ShopStatsData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/stats?userId=${shop.id}&days=${days}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error();
        const data = await res.json();
        setFailed(false);
        setStats(data.stats);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [shop.id, days]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Mağaza statistikası">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-gray-50 w-full sm:max-w-4xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-7 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-extrabold text-gray-900 truncate">{shop.title}</h3>
          <button onClick={onClose} aria-label="Bağla" className="p-2 -mr-2 rounded-full text-gray-500 hover:bg-gray-200 cursor-pointer">
            <X size={20} />
          </button>
        </div>
        <div>
          <DaysPicker value={days} onChange={setDays} />
        </div>

        {failed ? (
          <p className="p-8 text-center text-sm font-semibold text-red-700">Statistika yüklənmədi.</p>
        ) : !stats ? (
          <div className="p-14 flex justify-center">
            <Loader2 size={24} className="animate-spin text-[#1a7a4a]" />
          </div>
        ) : (
          <>
            <StatTiles
              totals={stats.totals}
              keys={["views", "visitors", "productViews", "cartAdds", "whatsappClicks", "socialClicks"]}
            />
            <DailyChart daily={stats.daily} metrics={["views", "visitors", "whatsappClicks"]} />
            <ProductStatsTable products={stats.products} title="Məhsullar üzrə" />
            <SourceBars sources={stats.sources} />
          </>
        )}
      </div>
    </div>
  );
};

export default CustomerStatsModal;
