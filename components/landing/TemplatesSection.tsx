"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { themeIcon, type BioCollection } from "@/data/bioThemes";
import { GALLERY, GALLERY_COLLECTIONS, RowNearContext, TemplateCard, type GalleryItem } from "./templateGallery";

const MIXED_ROW: BioCollection = { id: "shop", name: "Tematik dizaynlar", icon: "sparkles" };

/** Şablonlar qalereyası: hər kolleksiya ayrıca sırada, şablonlar üfüqi slayderdə. */
export default function TemplatesSection() {
  if (GALLERY.length === 0) return null;

  const groups = GALLERY_COLLECTIONS.map((collection) => ({
    collection,
    items: GALLERY.filter((item) => item.collection === collection.id),
    filter: collection.id as string | null,
  }));
  // Tək şablonlu kolleksiyalar ayrıca boş sıra yaratmasın deyə bir sırada toplanır.
  const rows = groups.filter((g) => g.items.length > 1);
  const singles = groups.filter((g) => g.items.length === 1).flatMap((g) => g.items);
  if (singles.length > 0) rows.push({ collection: MIXED_ROW, items: singles, filter: null });

  return (
    <section id="sablonlar" className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-[#1a7a4a] text-sm font-semibold uppercase tracking-widest">Şablonlar</span>
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mt-3">Səhifən üçün dizayn seç</h2>
          <p className="text-gray-500 mt-3 max-w-xl mx-auto text-base">
            Hər şablonun öz quruluşu və rəngləri var. Nümunəni açıb bax, bəyəndiyini bir kliklə öz səhifənə tətbiq et.
          </p>
        </div>

        <div className="flex flex-col gap-14">
          {rows.map(({ collection, items, filter }) => (
            <CollectionRow key={collection.name} collection={collection} items={items} filter={filter} />
          ))}
        </div>

        <div className="mt-14 flex justify-center">
          <Link
            href="/templates"
            className="group inline-flex items-center gap-2.5 min-h-13 pl-5 pr-2 py-2 rounded-full bg-[#0b2a20] text-white text-sm font-bold shadow-[0_18px_40px_-18px_rgba(11,42,32,0.7)] transition-all hover:bg-[#123d2f] hover:-translate-y-0.5"
          >
            <LayoutGrid size={18} />
            Bütün şablonlar ({GALLERY.length})
            <span className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center transition-transform group-hover:translate-x-1">
              <ArrowRight size={17} />
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Kolleksiya sırası: kənarlarda solğun keçid, yanlarda şüşə oxlar və altda irəliləmə xətti.
 * Sürüşdürmə zamanı React yenidən render etmir: xətt birbaşa DOM-da yenilənir.
 */
function CollectionRow({
  collection,
  items,
  filter,
}: {
  collection: BioCollection;
  items: GalleryItem[];
  filter: string | null;
}) {
  const rowRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [scrollable, setScrollable] = useState(false);
  const [near, setNear] = useState(false);

  const measure = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = trackRef.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      const visible = el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1;
      const progress = max > 0 ? el.scrollLeft / max : 0;
      if (thumbRef.current) {
        thumbRef.current.style.width = `${visible * 100}%`;
        thumbRef.current.style.transform = `translateX(${(progress * (1 - visible) * 100) / visible}%)`;
      }
      // Dəyər dəyişmirsə React render etmir.
      setAtStart(el.scrollLeft <= 4);
      setAtEnd(el.scrollLeft >= max - 4);
      setScrollable(max > 4);
    });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      cancelAnimationFrame(frame.current);
    };
  }, [measure]);

  // Sıra ekrana yaxınlaşana qədər kartlar ağır önbaxışı qurmur.
  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "500px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollBy = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const titleId = useId();

  return (
    <div ref={rowRef} role="region" aria-labelledby={titleId} aria-roledescription="carousel">
      <div className="flex items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-12 h-12 rounded-2xl bg-white shadow-sm ring-1 ring-gray-100 flex items-center justify-center shrink-0">
            <Image src={themeIcon(collection.icon)} alt="" width={30} height={30} className="w-[30px] h-[30px]" />
          </span>
          <div className="min-w-0">
            <h3 id={titleId} className="text-xl md:text-2xl font-extrabold text-gray-900 leading-tight truncate">
              {collection.name}
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">{items.length} şablon</p>
          </div>
        </div>
        {filter && (
          <Link
            href={`/templates?kolleksiya=${filter}`}
            className="shrink-0 inline-flex items-center gap-1 text-sm font-bold text-[#1a7a4a] hover:text-[#156040]"
          >
            Hamısı <ArrowRight size={15} />
          </Link>
        )}
      </div>

      <div className="group/row relative">
        <RowNearContext.Provider value={near}>
          <div
            ref={trackRef}
            data-slider
            onScroll={measure}
            className="-mx-4 px-4 sm:mx-0 sm:px-0 flex gap-5 overflow-x-auto overscroll-x-contain snap-x snap-mandatory scroll-px-4 sm:scroll-px-0 pt-1 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item) => (
              <div
                key={item.template.id}
                className="snap-start shrink-0 w-[72%] sm:w-[calc((100%-1.25rem)/2)] md:w-[calc((100%-2.5rem)/3)] lg:w-[calc((100%-3.75rem)/4)]"
              >
                <TemplateCard item={item} />
              </div>
            ))}
          </div>
        </RowNearContext.Provider>

        {/* Solğun kənarlar ayrıca qatdır: maska kimi bütün lenti hər kadrda yenidən çəkdirmir. */}
        <span
          aria-hidden="true"
          className={`hidden sm:block pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-gray-50 to-transparent transition-opacity duration-300 ${
            atStart ? "opacity-0" : "opacity-100"
          }`}
        />
        <span
          aria-hidden="true"
          className={`hidden sm:block pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-gray-50 to-transparent transition-opacity duration-300 ${
            atEnd || !scrollable ? "opacity-0" : "opacity-100"
          }`}
        />

        {scrollable && (
          <>
            <EdgeArrow side="left" hidden={atStart} label={`${collection.name}: əvvəlki`} onClick={() => scrollBy(-1)} />
            <EdgeArrow side="right" hidden={atEnd} label={`${collection.name}: növbəti`} onClick={() => scrollBy(1)} />
          </>
        )}
      </div>

      <div
        className={`mt-1 mx-auto w-40 sm:w-56 h-1 rounded-full bg-gray-200 overflow-hidden ${scrollable ? "" : "invisible"}`}
        aria-hidden="true"
      >
        <div
          ref={thumbRef}
          className="h-full w-1/4 rounded-full bg-gradient-to-r from-[#1a7a4a] to-emerald-400 will-change-transform"
        />
      </div>
    </div>
  );
}

/** Kartların üstündə, şəklin ortasında duran şüşə ox; kompüterdə sıranın üstünə gələndə görünür. */
function EdgeArrow({
  side,
  hidden,
  label,
  onClick,
}: {
  side: "left" | "right";
  hidden: boolean;
  label: string;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      tabIndex={hidden ? -1 : 0}
      className={`hidden sm:flex absolute top-[38%] -translate-y-1/2 z-20 w-12 h-12 rounded-full items-center justify-center bg-white/85 backdrop-blur-md text-gray-900 shadow-[0_10px_30px_-10px_rgba(15,23,42,0.45)] ring-1 ring-white/60 cursor-pointer transition-all duration-300 hover:bg-white hover:scale-110 focus-visible:opacity-100 ${
        side === "left" ? "-left-5" : "-right-5"
      } ${hidden ? "opacity-0 pointer-events-none scale-75" : "opacity-0 group-hover/row:opacity-100"}`}
    >
      <Icon size={22} strokeWidth={2.5} />
    </button>
  );
}
