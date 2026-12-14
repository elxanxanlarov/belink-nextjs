"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import Swal from "sweetalert2";
import { showToast } from "@/lib/swal";
import { AvatarImage } from "@/components/ui/AvatarImage";
import { CustomerStatsModal } from "@/components/admin/CustomerStatsModal";
import { DailyChart, DaysPicker, SourceBars, StatTiles } from "@/components/dashboard/StatsPanel";
import type { PlatformShopRow, PlatformStatsData } from "@/types";

type SortKey = "views" | "visitors" | "whatsappClicks";

const SORTS: { key: SortKey; label: string }[] = [
  { key: "views", label: "Baxış" },
  { key: "visitors", label: "Ziyarətçi" },
  { key: "whatsappClicks", label: "WhatsApp" },
];

const shopTitle = (s: PlatformShopRow) => s.shopName || s.name || s.username || "Adsız";

export const AdminStatsView: React.FC = () => {
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<PlatformStatsData | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortKey>("views");
  const [openShop, setOpenShop] = useState<{ id: string; title: string } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/stats?days=${days}`, { signal: controller.signal })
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
  }, [days]);

  const cleanup = async () => {
    const result = await Swal.fire({
      title: "12 aydan köhnə statistika silinsin?",
      text: "Son 12 ayın datası qalır. Bu əməliyyat geri qaytarılmır.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Sil",
      cancelButtonText: "Ləğv et",
      confirmButtonColor: "#b91c1c",
    });
    if (!result.isConfirmed) return;
    const res = await fetch("/api/admin/stats", { method: "DELETE" });
    const data = await res.json().catch(() => null);
    showToast(res.ok ? `${data.count} köhnə sətir silindi` : (data?.error ?? "Silinmədi"), res.ok ? "success" : "error");
  };

  if (failed) {
    return (
      <p className="bg-white rounded-3xl border border-gray-100 p-10 text-center text-sm font-semibold text-red-700">
        Statistika yüklənmədi.
      </p>
    );
  }
  if (!stats) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-16 flex justify-center">
        <Loader2 size={26} className="animate-spin text-[#1a7a4a]" />
      </div>
    );
  }

  const q = query.toLowerCase().trim();
  const shops = stats.shops
    .filter((s) => !q || [s.shopName, s.name, s.username].some((v) => v?.toLowerCase().includes(q)))
    .sort((a, b) => b.totals[sort] - a.totals[sort]);
  const sales: [string, string][] = [
    ["Aktiv paket", String(stats.sales.active)],
    ["Bu ayın gəliri", `${stats.sales.monthRevenue} AZN`],
    ["Seçilmiş dövrün gəliri", `${stats.sales.periodRevenue} AZN`],
    ["7 günə bitən paket", String(stats.sales.expiringSoon)],
    ["Limiti keçən mağaza", String(stats.sales.overLimit)],
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DaysPicker value={days} onChange={setDays} />
        <button onClick={cleanup} className="text-sm font-bold text-gray-600 hover:text-red-700 cursor-pointer">
          Köhnə datanı təmizlə
        </button>
      </div>

      <dl className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-5 gap-5">
        {sales.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-gray-500">{label}</dt>
            <dd className="text-2xl font-black text-gray-900 tabular-nums mt-0.5">{value}</dd>
          </div>
        ))}
      </dl>

      {stats.shops.length === 0 && (
        <p className="bg-amber-50 border border-amber-200 rounded-3xl p-5 text-sm text-amber-900 leading-relaxed">
          <strong>Bu dövrdə hələ baxış yazılmayıb.</strong> Sayım yeni versiya sayta yükləndiyi gündən başlayır, əvvəlki
          günlərin datası yoxdur. Admin kimi daxil olduğunuz brauzerdən və mağaza sahibinin özündən gələn baxışlar
          sayılmır. Yoxlamaq üçün mağazanı gizli pəncərədə (incognito) açın.
        </p>
      )}

      <StatTiles
        totals={stats.totals}
        keys={["views", "visitors", "productViews", "cartAdds", "whatsappClicks", "socialClicks"]}
      />
      <DailyChart daily={stats.daily} metrics={["views", "visitors", "whatsappClicks"]} />
      <SourceBars sources={stats.sources} />

      <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-gray-900">Mağazalar üzrə</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <label className="relative">
              <span className="sr-only">Mağaza axtar</span>
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Mağaza axtar"
                className="min-h-10 w-full pl-10 pr-4 rounded-full border border-gray-300 text-sm text-gray-900 focus:outline-none focus:border-[#1a7a4a]"
              />
            </label>
            <select
              aria-label="Sıralama"
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              className="min-h-10 px-4 rounded-full border border-gray-300 bg-white text-sm text-gray-900"
            >
              {SORTS.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label} üzrə
                </option>
              ))}
            </select>
          </div>
        </div>

        {shops.length === 0 ? (
          <p className="text-sm text-gray-500">{q ? "Mağaza tapılmadı." : "Bu dövrdə hələ data yoxdur."}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[34rem]">
              <thead className="text-gray-500">
                <tr>
                  <th className="py-2 text-left font-semibold">Mağaza</th>
                  <th className="py-2 px-2 text-right font-semibold">Baxış</th>
                  <th className="py-2 px-2 text-right font-semibold">Ziyarətçi</th>
                  <th className="py-2 px-2 text-right font-semibold">Məhsul baxışı</th>
                  <th className="py-2 pl-2 text-right font-semibold">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-900">
                {shops.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="py-2.5">
                      <button
                        onClick={() => setOpenShop({ id: s.id, title: shopTitle(s) })}
                        className="flex items-center gap-3 text-left cursor-pointer hover:text-[#1a7a4a]"
                      >
                        <AvatarImage src={s.image} alt={shopTitle(s)} size={34} fallbackInitials={shopTitle(s)[0]} />
                        <span className="font-bold underline-offset-2 hover:underline">{shopTitle(s)}</span>
                      </button>
                    </td>
                    <td className="px-2 text-right tabular-nums">{s.totals.views}</td>
                    <td className="px-2 text-right tabular-nums">{s.totals.visitors}</td>
                    <td className="px-2 text-right tabular-nums">{s.totals.productViews}</td>
                    <td className="pl-2 text-right tabular-nums font-bold">{s.totals.whatsappClicks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {openShop && <CustomerStatsModal shop={openShop} onClose={() => setOpenShop(null)} />}
    </div>
  );
};

export default AdminStatsView;
