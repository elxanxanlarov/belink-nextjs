"use client";

import { createContext, memo, useContext, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PREMIUM_SHOP_TEMPLATES, getShopPalette } from "@/data/shopTemplates";
import { BIO_COLLECTIONS, templateCollection, type BioCollection } from "@/data/bioThemes";
import { getShopDemo, getShopDemoCover } from "@/data/shopDemos";
import BioPreview from "@/components/shop/storefront/bio/BioPreview";
import ProPreview from "@/components/shop/storefront/pro/ProPreview";
import type { BioCollectionId, ShopPageData, ShopTemplate } from "@/types";

// Ana səhifənin şablon slayderləri və /templates kataloqu üçün ortaq hissələr.

export interface GalleryItem {
  template: ShopTemplate;
  demo: ShopPageData;
  collection: BioCollectionId;
}

export const GALLERY: GalleryItem[] = PREMIUM_SHOP_TEMPLATES.flatMap((template) => {
  const demo = getShopDemo(template.id);
  return demo ? [{ template, demo, collection: templateCollection(template) }] : [];
});

/** Ən azı bir şablonu olan kolleksiyalar, BIO_COLLECTIONS sırası ilə. */
export const GALLERY_COLLECTIONS: BioCollection[] = BIO_COLLECTIONS.filter((c) =>
  GALLERY.some((item) => item.collection === c.id)
);

/**
 * Slayder sırası ekrana yaxınlaşıbmı. Sıra uzaqdadırsa kartlar önbaxışı render etmir;
 * slayderdən kənar səhifələrdə (kataloq) həmişə true-dur.
 */
export const RowNearContext = createContext(true);

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

/**
 * Önbaxışı yalnız lazım olanda və brauzer boş olanda qurur, beləliklə sürüşdürmə zamanı
 * ağır render donma yaratmır. Slayderin içində bir ekran irəlini qabaqcadan hazırlayır.
 */
function useLazyMount() {
  const ref = useRef<HTMLDivElement>(null);
  const rowNear = useContext(RowNearContext);
  const [inRange, setInRange] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inRange) return;
    const slider = el.closest<HTMLElement>("[data-slider]");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setInRange(true);
        observer.disconnect();
      },
      slider ? { root: slider, rootMargin: "0px 110% 0px 110%" } : { rootMargin: "400px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inRange]);

  useEffect(() => {
    if (!inRange || !rowNear || mounted) return;
    const w = window as IdleWindow;
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => setMounted(true), { timeout: 700 });
      return () => w.cancelIdleCallback?.(id);
    }
    const id = window.setTimeout(() => setMounted(true), 60);
    return () => window.clearTimeout(id);
  }, [inRange, rowNear, mounted]);

  return { ref, mounted };
}

/** Önbaxış hazırlanana qədər telefon ekranını təqlid edən parıltılı skelet. */
function PreviewSkeleton({ tint }: { tint: string }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: tint }} aria-hidden="true">
      <div className="flex flex-col items-center gap-3 px-[12%] pt-[14%]">
        <span className="w-14 h-14 rounded-full bg-black/[0.07]" />
        <span className="h-3 w-3/5 rounded-full bg-black/[0.08]" />
        <span className="h-2 w-4/5 rounded-full bg-black/[0.05]" />
        <div className="mt-2 flex gap-2">
          <span className="w-7 h-7 rounded-full bg-black/[0.06]" />
          <span className="w-7 h-7 rounded-full bg-black/[0.06]" />
          <span className="w-7 h-7 rounded-full bg-black/[0.06]" />
        </div>
        <span className="mt-3 h-8 w-full rounded-full bg-black/[0.05]" />
        <div className="mt-1 grid w-full grid-cols-2 gap-2">
          <span className="aspect-[4/5] rounded-xl bg-black/[0.06]" />
          <span className="aspect-[4/5] rounded-xl bg-black/[0.06]" />
        </div>
      </div>
      <span className="tpl-shimmer absolute inset-0" />
    </div>
  );
}

/** Şablon kartı: canlı önbaxış (gecikmiş), rəng seçimi və nümunəyə keçid. */
export const TemplateCard = memo(function TemplateCard({ item }: { item: GalleryItem }) {
  const { template, demo } = item;
  const [paletteId, setPaletteId] = useState(template.palettes[0]?.id);
  const palette = getShopPalette(template, paletteId);
  const href = `/templates/${template.id}?palette=${palette.id}`;
  const cover = getShopDemoCover(template.id);
  const { ref, mounted } = useLazyMount();

  return (
    <article className="group h-full bg-white rounded-2xl p-3 flex flex-col gap-4 shadow-sm border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
      <div ref={ref} className="relative aspect-[3/5] w-full overflow-hidden rounded-xl bg-gray-100 [contain:layout_paint]">
        <PreviewSkeleton tint={palette.bg} />
        {mounted && (
          <div className="absolute inset-0 animate-[tpl-fade-in_.35s_ease-out_both]">
            {template.pro ? (
              <ProPreview template={template} palette={palette} profile={demo} lazy={false} className="absolute inset-0" />
            ) : template.bio ? (
              <BioPreview template={template} palette={palette} profile={demo} className="absolute inset-0" animate={false} />
            ) : cover ? (
              <Image src={cover} alt="" fill sizes="(max-width: 640px) 75vw, 320px" className="object-cover" />
            ) : null}
          </div>
        )}
        {/* Önbaxışın içində öz linkləri olduğu üçün keçid ayrıca üst qatdadır. */}
        <Link
          href={href}
          aria-label={`${template.name} şablonuna bax`}
          className="absolute inset-0 z-10 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a7a4a]"
        >
          <span className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-1.5 min-h-10 rounded-full bg-white/95 text-gray-900 text-sm font-semibold shadow-md opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            Nümunəyə bax <ArrowUpRight size={16} />
          </span>
        </Link>
      </div>

      <div className="px-1 pb-1 flex flex-col gap-3">
        <div>
          <h3 className="font-bold text-gray-900">{template.name}</h3>
          <p className="text-xs text-gray-500 mt-1 leading-relaxed line-clamp-2">{template.description}</p>
        </div>

        {template.palettes.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={`${template.name} rəngləri`}>
            {template.palettes.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPaletteId(p.id)}
                aria-pressed={p.id === palette.id}
                aria-label={`${p.name} rəngi`}
                title={p.name}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                  p.id === palette.id ? "border-[#1a7a4a]" : "border-white ring-1 ring-gray-200"
                }`}
                style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.bg} 50%)` }}
              />
            ))}
          </div>
        )}
      </div>
    </article>
  );
});
