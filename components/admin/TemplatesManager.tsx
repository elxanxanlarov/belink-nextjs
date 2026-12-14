"use client";

import React, { useState } from "react";
import { SHOP_TEMPLATES, getShopPalette } from "@/data/shopTemplates";
import { getShopDemo } from "@/data/shopDemos";
import { hasShop } from "@/components/admin/CustomerEtirafsModal";
import { PreviewFrame } from "@/components/admin/PreviewFrame";
import type { CustomerUserItem, ShopTemplate } from "@/types";

function StatusBadge({ template }: { template: ShopTemplate }) {
  const [label, style] =
    template.status === "draft"
      ? ["Qaralama", "bg-amber-100 text-amber-900"]
      : template.exclusiveTo
        ? ["Xüsusi dizayn", "bg-violet-100 text-violet-900"]
        : template.premium
          ? ["Dərc olunub", "bg-emerald-100 text-emerald-900"]
          : ["Ödənişsiz", "bg-gray-100 text-gray-800"];
  return <span className={`shrink-0 text-xs font-bold px-2.5 py-1 rounded-full ${style}`}>{label}</span>;
}

/** Bütün şablonlar (qaralama və xüsusi dizaynlar daxil) və canlı önbaxış. */
export const TemplatesManager: React.FC<{ customers: CustomerUserItem[] }> = ({ customers }) => {
  const shops = customers.filter((c) => hasShop(c) && c.productCount > 0).sort((a, b) => b.productCount - a.productCount);
  const [templateId, setTemplateId] = useState(SHOP_TEMPLATES.find((t) => t.status === "draft")?.id ?? SHOP_TEMPLATES[0].id);
  const [paletteId, setPaletteId] = useState<string | null>(null);
  const [shopUsername, setShopUsername] = useState("");

  const template = SHOP_TEMPLATES.find((t) => t.id === templateId) ?? SHOP_TEMPLATES[0];
  const palette = getShopPalette(template, paletteId);
  const hasDemo = getShopDemo(template.id) !== null;
  const username = shopUsername || (hasDemo ? "" : (shops[0]?.username ?? ""));
  const src = username
    ? `/${username}?template=${template.id}&palette=${palette.id}`
    : hasDemo
      ? `/templates/${template.id}?palette=${palette.id}`
      : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-6">
      <ul className="flex flex-col gap-2">
        {SHOP_TEMPLATES.map((t) => {
          const usage = customers.filter((c) => (c.shopTemplate ?? "classic") === t.id && hasShop(c)).length;
          const active = t.id === template.id;
          return (
            <li key={t.id}>
              <button
                onClick={() => {
                  setTemplateId(t.id);
                  setPaletteId(null);
                }}
                aria-pressed={active}
                className={`w-full text-left rounded-2xl border-2 bg-white p-4 flex flex-col gap-2 transition-colors cursor-pointer ${
                  active ? "border-[#1a7a4a]" : "border-gray-100 hover:border-gray-300"
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-gray-900">{t.name}</span>
                  <StatusBadge template={t} />
                </span>
                <span className="text-sm text-gray-600 leading-snug">{t.description}</span>
                <span className="flex items-center justify-between gap-2">
                  <span className="flex gap-1" aria-hidden="true">
                    {t.palettes.map((p) => (
                      <span key={p.id} className="w-4 h-4 rounded-full border border-gray-200" style={{ background: p.accent }} />
                    ))}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">{usage} mağaza seçib</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="min-w-0 flex flex-col gap-4">
        <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-5 flex flex-wrap items-end gap-5">
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-gray-700">Rəng: {palette.name}</span>
            <div className="flex gap-2" role="group" aria-label="Rənglər">
              {template.palettes.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPaletteId(p.id)}
                  aria-pressed={p.id === palette.id}
                  aria-label={p.name}
                  title={p.name}
                  className={`w-10 h-10 rounded-full border-2 cursor-pointer ${
                    p.id === palette.id ? "border-gray-900" : "border-gray-200"
                  }`}
                  style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.bg} 50%)` }}
                />
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700 min-w-0 flex-1">
            Hansı məhsullarla
            <select
              value={username}
              onChange={(e) => setShopUsername(e.target.value)}
              className="min-h-11 px-4 rounded-2xl border border-gray-300 bg-white text-gray-900 max-w-full"
            >
              {hasDemo && <option value="">Nümunə mağaza</option>}
              {shops.map((c) => (
                <option key={c.id} value={c.username ?? ""}>
                  {c.shopName || c.name || c.username} ({c.productCount} məhsul)
                </option>
              ))}
            </select>
          </label>
        </div>

        {template.status === "draft" && (
          <p className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-950">
            Qaralama yalnız sizə görünür. Bəyənsəniz <code>data/shopTemplates.ts</code> faylında <code>status</code>{" "}
            <code>published</code> edilir və müştərilərə açılır.
          </p>
        )}
        {src ? (
          <PreviewFrame src={src} title={`${template.name} önbaxışı`} />
        ) : (
          <p className="p-10 text-center text-sm text-gray-500">Önbaxış üçün məhsullu mağaza yoxdur.</p>
        )}
      </div>
    </div>
  );
};

export default TemplatesManager;
