"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ChevronDown, Search, Plus, Check, Loader2, Sparkles } from "lucide-react";
import { Category } from "@/types";
import { DEFAULT_CATEGORY_SUGGESTIONS, categoryKey } from "@/data/categorySuggestions";

interface CategorySelectProps {
  value: string | null;
  onChange: (categoryId: string | null) => void;
  /** Axtarış boş olanda "Yeni kateqoriya yarat" pəncərəsini açır (istəyə görə). */
  onCreateNew?: () => void;
}

/**
 * Kateqoriya seçimi: öz kateqoriyalarında axtarır, digər mağazaların işlətdiyi adları təklif edir
 * və tapılmayan adı bir toxunuşla yaradıb seçir.
 */
export const CategorySelect: React.FC<CategorySelectProps> = ({ value, onChange, onCreateNew }) => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([...DEFAULT_CATEGORY_SUGGESTIONS]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; limit: boolean } | null>(null);
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const suggestionsLoaded = useRef(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/categories")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { categories?: Category[] } | null) => alive && d && setCategories(d.categories || []))
      .catch(() => undefined) // siyahı boş qalır; yaratmaq yenə mümkündür
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Təkliflər ilk açılışda bir dəfə yüklənir; alınmasa hazır siyahı qalır.
  useEffect(() => {
    if (!open || suggestionsLoaded.current) return;
    suggestionsLoaded.current = true;
    fetch("/api/categories/suggestions")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { suggestions?: string[] } | null) => d?.suggestions?.length && setSuggestions(d.suggestions))
      .catch(() => undefined);
  }, [open]);

  const query = categoryKey(search);
  const ownKeys = new Set(categories.map((c) => categoryKey(c.name)));
  const filtered = categories.filter((c) => categoryKey(c.name).includes(query));
  const suggested = suggestions.filter((s) => !ownKeys.has(categoryKey(s)) && categoryKey(s).includes(query)).slice(0, 12);
  const exact =
    query &&
    (categories.some((c) => categoryKey(c.name) === query) || suggestions.some((s) => categoryKey(s) === query));
  const selected = categories.find((c) => c.id === value);

  const close = () => {
    setOpen(false);
    setSearch("");
    setError(null);
  };

  const handleSelect = (id: string | null) => {
    onChange(id);
    close();
  };

  /** Adı mağazanın kateqoriyası kimi yaradır və seçir; artıq varsa sadəcə seçir. */
  const createAndSelect = async (rawName: string) => {
    const name = rawName.trim().replace(/\s+/g, " ").slice(0, 50);
    if (!name || creating) return;
    const existing = categories.find((c) => categoryKey(c.name) === categoryKey(name));
    if (existing) return handleSelect(existing.id);

    setCreating(name);
    setError(null);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) {
        // Başqa pəncərədə yaradılıb: siyahını yeniləyib onu seçirik.
        const list = await fetch("/api/categories").then((r) => r.json());
        const cats: Category[] = list.categories || [];
        setCategories(cats);
        const found = cats.find((c) => categoryKey(c.name) === categoryKey(name));
        if (found) return handleSelect(found.id);
      }
      if (!res.ok || !data.category) {
        setError({ text: data.error || "Kateqoriya yaradılmadı.", limit: data.code === "PLAN_LIMIT" });
        return;
      }
      setCategories((prev) => [...prev, data.category as Category]);
      handleSelect(data.category.id);
    } catch {
      setError({ text: "Kateqoriya yaradılmadı. Yenidən cəhd edin.", limit: false });
    } finally {
      setCreating(null);
    }
  };

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") return close();
    if (e.key !== "Enter") return;
    e.preventDefault();
    const own = categories.find((c) => categoryKey(c.name) === query);
    if (own) handleSelect(own.id);
    else if (search.trim()) createAndSelect(suggestions.find((s) => categoryKey(s) === query) ?? search);
  };

  const rowClass =
    "w-full min-h-10 flex items-center gap-2 px-3.5 py-2 text-sm text-left transition-colors cursor-pointer disabled:opacity-60";

  return (
    <div className="relative" ref={containerRef}>
      <label className="text-xs font-bold text-gray-700 mb-1.5 block">
        Kateqoriya <span className="text-gray-400 font-normal">(İxtiyari)</span>
      </label>
      <button
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border border-gray-200 bg-white text-sm text-gray-900 hover:border-[#1a7a4a] focus:outline-none focus:border-[#1a7a4a] focus:ring-1 focus:ring-[#1a7a4a] transition-all cursor-pointer"
      >
        <span className={selected ? "text-gray-900 font-medium" : "text-gray-400"}>
          {loading ? "Yüklənir..." : selected ? selected.name : "Kateqoriya seçin və ya yazın..."}
        </span>
        <ChevronDown size={16} className={`text-gray-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl border border-gray-200 shadow-xl z-30 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-gray-100">
            <div className="flex items-center gap-2 px-3 min-h-10 rounded-xl bg-gray-50 focus-within:ring-2 focus-within:ring-emerald-100">
              <Search size={15} className="text-gray-400 shrink-0" />
              <input
                type="text"
                value={search}
                maxLength={50}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setError(null);
                }}
                onKeyDown={onSearchKey}
                placeholder="Axtar və ya yeni ad yaz..."
                aria-label="Kateqoriya axtar"
                className="flex-1 min-w-0 text-sm text-gray-900 bg-transparent outline-none"
                autoFocus
              />
            </div>
          </div>

          {error && (
            <div className="mx-2 mt-2 p-2.5 rounded-xl bg-red-50 border border-red-100 text-xs font-semibold text-red-600">
              {error.text}
              {error.limit && (
                <Link href="/dashboard/plans" className="block mt-1 font-bold text-[#1a7a4a] underline">
                  Paketlərə bax
                </Link>
              )}
            </div>
          )}

          <div className="max-h-64 overflow-y-auto overscroll-contain py-1">
            {search.trim() && !exact && (
              <button
                type="button"
                onClick={() => createAndSelect(search)}
                disabled={creating !== null}
                className={`${rowClass} font-bold text-[#1a7a4a] hover:bg-emerald-50`}
              >
                {creating === search.trim().replace(/\s+/g, " ") ? (
                  <Loader2 size={15} className="animate-spin shrink-0" />
                ) : (
                  <Plus size={15} strokeWidth={2.5} className="shrink-0" />
                )}
                <span className="truncate">“{search.trim()}” kateqoriyasını yarat</span>
              </button>
            )}

            {!query && (
              <button type="button" onClick={() => handleSelect(null)} className={`${rowClass} text-gray-500 hover:bg-gray-50`}>
                <span className="italic">Kateqoriyasız</span>
                {!value && <Check size={14} className="ml-auto text-[#1a7a4a]" />}
              </button>
            )}

            {loading && (
              <div className="flex items-center justify-center py-4">
                <Loader2 size={16} className="animate-spin text-gray-400" />
              </div>
            )}

            {!loading && filtered.length > 0 && (
              <>
                <p className="px-3.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400">Sizin kateqoriyalar</p>
                {filtered.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelect(cat.id)}
                    className={`${rowClass} text-gray-800 font-medium hover:bg-emerald-50 hover:text-[#1a7a4a]`}
                  >
                    <span className="flex-1 truncate">{cat.name}</span>
                    {value === cat.id && <Check size={14} className="text-[#1a7a4a] shrink-0" />}
                  </button>
                ))}
              </>
            )}

            {suggested.length > 0 && (
              <>
                <p className="px-3.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1">
                  <Sparkles size={11} /> Digər mağazalarda işlədilir
                </p>
                {suggested.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => createAndSelect(name)}
                    disabled={creating !== null}
                    className={`${rowClass} text-gray-700 hover:bg-emerald-50 hover:text-[#1a7a4a]`}
                  >
                    {creating === name ? (
                      <Loader2 size={14} className="animate-spin shrink-0 text-[#1a7a4a]" />
                    ) : (
                      <Plus size={14} className="shrink-0 text-gray-400" />
                    )}
                    <span className="flex-1 truncate">{name}</span>
                  </button>
                ))}
              </>
            )}

            {!loading && query && filtered.length === 0 && suggested.length === 0 && exact && (
              <div className="px-3.5 py-3 text-xs text-gray-400 text-center">Nəticə tapılmadı</div>
            )}
          </div>

          {onCreateNew && !search.trim() && (
            <div className="border-t border-gray-100 p-1.5">
              <button
                type="button"
                onClick={() => {
                  close();
                  onCreateNew();
                }}
                className="w-full min-h-10 flex items-center gap-2 px-3.5 text-xs font-bold text-[#1a7a4a] hover:bg-emerald-50 rounded-xl transition-colors cursor-pointer"
              >
                <Plus size={14} strokeWidth={2.5} />
                Yeni kateqoriya yarat
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CategorySelect;
