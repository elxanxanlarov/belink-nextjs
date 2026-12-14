"use client";

import Link from "next/link";
import { LayoutTemplate, MessageCircle } from "lucide-react";
import { PREMIUM_SHOP_TEMPLATES, getShopPalette } from "@/data/shopTemplates";
import { getShopDemo } from "@/data/shopDemos";
import ProPreview from "@/components/shop/storefront/pro/ProPreview";

/** Hero-da göstərilən şablonlar: ortadakı öndədir, yanlardakılar arxada əyilib durur. */
const HERO_PHONES = [
  { id: "gift-hediyye-qutusu", place: "left" },
  { id: "gift-gul-butiki", place: "center" },
  { id: "gift-cicek-vitrini", place: "right" },
] as const;

const PLACE = {
  left: "absolute left-0 top-10 w-[42%] -rotate-[8deg] z-0 group-hover:-translate-x-2 group-hover:-rotate-[10deg]",
  center: "relative mx-auto w-[52%] z-10 group-hover:-translate-y-2",
  right: "absolute right-0 top-10 w-[42%] rotate-[8deg] z-0 group-hover:translate-x-2 group-hover:rotate-[10deg]",
} as const;

const phones = HERO_PHONES.flatMap(({ id, place }) => {
  const template = PREMIUM_SHOP_TEMPLATES.find((t) => t.id === id);
  const demo = template ? getShopDemo(id) : null;
  return template && demo ? [{ template, demo, place }] : [];
});

const templateCount = PREMIUM_SHOP_TEMPLATES.filter((t) => t.pro).length;

/** Ana səhifə hero-sunun sağ tərəfi: real şablonlar telefon çərçivəsində. */
export default function HeroTemplates() {
  if (phones.length === 0) return null;

  return (
    <div className="group relative w-full max-w-[460px] mx-auto md:mr-0 pt-2 pb-6">
      {/* Önbaxışların içində öz linkləri olduğu üçün keçid ayrıca üst qatdadır (iç-içə <a> olmasın). */}
      <Link
        href="#sablonlar"
        aria-label="Şablonlara bax"
        className="absolute inset-0 z-30 rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a7a4a]"
      />
      {/* Arxa fon: yumşaq yaşıl parıltı */}
      <span aria-hidden className="absolute inset-x-6 top-16 bottom-6 rounded-full bg-gradient-to-br from-emerald-200/70 via-teal-100/60 to-amber-100/70 blur-3xl" />

      <div className="relative">
        {phones.map(({ template, demo, place }) => (
          <div key={template.id} className={`${PLACE[place]} transition-transform duration-500 ease-out`}>
            <div className="relative aspect-[9/19] rounded-[2rem] bg-gray-900 p-[6px] shadow-[0_30px_60px_-20px_rgba(15,23,42,0.45)]">
              <div className="relative h-full w-full overflow-hidden rounded-[1.6rem] bg-white">
                <ProPreview template={template} palette={getShopPalette(template, template.palettes[0]?.id)} profile={demo} className="absolute inset-0" />
              </div>
              <span aria-hidden className="absolute left-1/2 top-[10px] -translate-x-1/2 h-[14px] w-[30%] rounded-full bg-gray-900" />
            </div>
          </div>
        ))}
      </div>

      <span className="absolute -left-2 sm:-left-4 bottom-14 z-20 flex items-center gap-2 rounded-2xl border border-gray-100 bg-white px-4 py-2.5 shadow-lg">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-[#1a7a4a]">
          <LayoutTemplate size={16} />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-sm font-extrabold text-gray-900">{templateCount}+ şablon</span>
          <span className="block text-[11px] text-gray-500">Gül, hədiyyə, butik</span>
        </span>
      </span>

      <span className="absolute -right-1 sm:-right-3 top-1/3 z-20 flex items-center gap-2 rounded-2xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-lg">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1a7a4a] text-white">
          <MessageCircle size={15} />
        </span>
        <span className="text-left leading-tight">
          <span className="block text-xs font-bold text-gray-900">Yeni sifariş</span>
          <span className="block text-[11px] text-gray-500">WhatsApp-a gəldi</span>
        </span>
      </span>
    </div>
  );
}
