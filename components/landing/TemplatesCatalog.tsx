"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import { themeIcon } from "@/data/bioThemes";
import { GALLERY, GALLERY_COLLECTIONS, TemplateCard } from "./templateGallery";

const ALL = "all";

const normalize = (value: string) => value.toLocaleLowerCase("az").normalize("NFKD").replace(/[̀-ͯ]/g, "");

/** /templates: bütün şablonlar, kolleksiya və ad üzrə filtr. Seçim ünvanda saxlanır ki, link paylaşılsın. */
export default function TemplatesCatalog({ initialCollection }: { initialCollection?: string }) {
  const valid = GALLERY_COLLECTIONS.some((c) => c.id === initialCollection);
  const [collection, setCollection] = useState(valid ? initialCollection! : ALL);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of GALLERY) map.set(item.collection, (map.get(item.collection) ?? 0) + 1);
    return map;
  }, []);

  const visible = useMemo(() => {
    const q = normalize(deferredQuery.trim());
    return GALLERY.filter((item) => {
      if (collection !== ALL && item.collection !== collection) return false;
      if (!q) return true;
      const t = item.template;
      return normalize(`${t.name} ${t.description} ${t.palettes.map((p) => p.name).join(" ")}`).includes(q);
    });
  }, [collection, deferredQuery]);

  const pickCollection = (id: string) => {
    setCollection(id);
    // Səhifəni yenidən yükləmədən ünvanı yeniləyir.
    const url = new URL(window.location.href);
    if (id === ALL) url.searchParams.delete("kolleksiya");
    else url.searchParams.set("kolleksiya", id);
    window.history.replaceState(null, "", url);
  };

  const reset = () => {
    setQuery("");
    pickCollection(ALL);
  };

  const chips = [{ id: ALL, name: "Hamısı", icon: "sparkles", count: GALLERY.length }].concat(
    GALLERY_COLLECTIONS.map((c) => ({ id: c.id, name: c.name, icon: c.icon, count: counts.get(c.id) ?? 0 }))
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="text-2xl font-extrabold tracking-tight text-[#1a7a4a]">
            belink
          </Link>
          <Link
            href="/#sablonlar"
            className="inline-flex items-center gap-1.5 min-h-10 px-4 rounded-full text-sm font-semibold text-gray-700 hover:bg-gray-100"
          >
            <ArrowLeft size={16} /> Ana səhifə
          </Link>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6 text-center">
        <span className="text-[#1a7a4a] text-sm font-semibold uppercase tracking-widest">Şablonlar</span>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-gray-900 mt-3">Bütün şablonlar</h1>
        <p className="text-gray-500 mt-3 max-w-xl mx-auto">
          {GALLERY.length} hazır dizayn. Kolleksiya seç, axtar, rəngləri dəyiş və bəyəndiyin nümunəni aç.
        </p>
      </section>

      {/* Filtr paneli sürüşdürəndə yuxarıda qalır. */}
      <div className="sticky top-0 z-30 bg-gray-50/90 backdrop-blur-md border-b border-gray-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col gap-3">
          <label className="relative block w-full max-w-md mx-auto">
            <span className="sr-only">Şablon axtar</span>
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ad, üslub və ya rəng: məs. lüks, pudra, gül"
              className="w-full min-h-12 pl-11 pr-11 rounded-full bg-white border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-[#1a7a4a] focus:ring-4 focus:ring-[#1a7a4a]/10 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Axtarışı təmizlə"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            )}
          </label>

          <div
            role="group"
            aria-label="Kolleksiyalar"
            className="-mx-4 px-4 flex gap-2 overflow-x-auto md:flex-wrap md:justify-center md:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {chips.map((chip) => {
              const on = collection === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => pickCollection(chip.id)}
                  aria-pressed={on}
                  className={`shrink-0 inline-flex items-center gap-2 min-h-10 pl-2 pr-3.5 rounded-full text-sm font-semibold border transition-colors cursor-pointer ${
                    on
                      ? "bg-[#1a7a4a] border-[#1a7a4a] text-white shadow-sm"
                      : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <Image src={themeIcon(chip.icon)} alt="" width={22} height={22} className="w-[22px] h-[22px]" />
                  {chip.name}
                  <span className={`text-xs ${on ? "text-white/70" : "text-gray-400"}`}>{chip.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20">
        <p className="text-sm text-gray-500 mb-5" aria-live="polite">
          {visible.length} şablon göstərilir
        </p>

        {visible.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {visible.map((item) => (
              <TemplateCard key={item.template.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4 py-20 text-center">
            <Image src={themeIcon("crescent_moon")} alt="" width={56} height={56} />
            <p className="text-gray-700 font-semibold">Bu filtrə uyğun şablon tapılmadı.</p>
            <button
              type="button"
              onClick={reset}
              className="min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold cursor-pointer"
            >
              Filtri sıfırla
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
