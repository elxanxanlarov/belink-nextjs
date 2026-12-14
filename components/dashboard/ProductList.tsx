"use client";

import React, { useState, useMemo } from "react";
import Image from "next/image";
import { Edit2, Trash2, ShoppingBag, Plus, Search, X, EyeOff, Star } from "lucide-react";
import { DashboardProduct } from "@/types";

export interface ProductListProps {
  products: DashboardProduct[];
  loading: boolean;
  onEdit: (product: DashboardProduct) => void;
  onDelete: (productId: string) => void;
  /** Ulduz düyməsi: məhsulu şablonun "Seçilmiş" sliderinə əlavə edir və ya çıxarır. */
  onToggleFeatured?: (product: DashboardProduct) => void;
  onAdd: () => void;
  /** İctimai mağazada görünən məhsul sayı; `null` — hamısı. */
  visibleLimit: number | null;
}

export const ProductList: React.FC<ProductListProps> = ({
  products,
  loading,
  onEdit,
  onDelete,
  onToggleFeatured,
  onAdd,
  visibleLimit,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Extract unique categories
  const categories = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    products.forEach((p) => {
      if (p.category) {
        map.set(p.category.id, { id: p.category.id, name: p.category.name });
      }
    });
    return Array.from(map.values());
  }, [products]);

  // Siyahı serverdən ən yenidən köhnəyə gəlir; limitdən sonrakılar alıcıya görünmür.
  const hiddenIds = useMemo(
    () => new Set(visibleLimit === null ? [] : products.slice(visibleLimit).map((p) => p.id)),
    [products, visibleLimit]
  );

  const filteredProducts = useMemo(() => {
    let result = products;

    // Filter by category
    if (selectedCategoryId) {
      result = result.filter((p) => p.categoryId === selectedCategoryId);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q))
      );
    }

    return result;
  }, [products, searchQuery, selectedCategoryId]);

  if (loading) {
    return (
      <div className="flex flex-col gap-4 select-none">
        <div className="w-full h-11 bg-gray-100 rounded-2xl animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="bg-white rounded-3xl p-2.5 sm:p-4 border border-gray-100 animate-pulse flex flex-col gap-3"
            >
              <div className="w-full aspect-square bg-gray-100 rounded-2xl" />
              <div className="h-4 bg-gray-100 rounded w-3/4" />
              <div className="h-4 bg-gray-100 rounded w-1/4" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-gray-100 p-12 text-center flex flex-col items-center gap-4 select-none">
        <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
          <ShoppingBag size={30} />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="font-extrabold text-gray-900 text-lg">Hələ heç bir məhsul yoxdur</h3>
          <p className="text-xs text-gray-400 max-w-sm">
            Mağazanıza ilk məhsulunuzu əlavə edərək satışa başlayın.
          </p>
        </div>
        <button
          onClick={onAdd}
          className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-sm shadow-md shadow-emerald-200 transition-all cursor-pointer"
        >
          <Plus size={18} /> İlk Məhsulunu Əlavə Et
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 select-none">
      <div className="relative w-full">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
        />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Məhsullarımda axtarış et..."
          className="w-full pl-11 pr-10 py-3 rounded-2xl bg-white border border-gray-200 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#1a7a4a] focus:ring-1 focus:ring-[#1a7a4a] transition-all shadow-xs"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {/* Category Filter */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => setSelectedCategoryId(null)}
            className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
              selectedCategoryId === null
                ? "bg-[#1a7a4a] text-white border-[#1a7a4a] shadow-sm"
                : "bg-white text-gray-600 border-gray-200 hover:border-[#1a7a4a] hover:text-[#1a7a4a]"
            }`}
          >
            Hamısı ({products.length})
          </button>
          {categories.map((cat) => {
            const count = products.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                onClick={() =>
                  setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                }
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                  selectedCategoryId === cat.id
                    ? "bg-[#1a7a4a] text-white border-[#1a7a4a] shadow-sm"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#1a7a4a] hover:text-[#1a7a4a]"
                }`}
              >
                {cat.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center flex flex-col items-center gap-3">
          <Search size={28} className="text-gray-300" />
          <h4 className="font-bold text-gray-800 text-sm">
            {searchQuery
              ? `"${searchQuery}" üzrə heç bir məhsul tapılmadı`
              : selectedCategoryId
              ? "Bu kateqoriyada heç bir məhsul yoxdur"
              : "Heç bir məhsul tapılmadı"}
          </h4>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedCategoryId(null);
            }}
            className="text-xs font-bold text-[#1a7a4a] hover:underline cursor-pointer"
          >
            Bütün məhsulları göstər
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
          {filteredProducts.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-3xl border border-gray-100 p-2.5 sm:p-4 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group min-w-0"
            >
              <div className="flex flex-col gap-2.5 sm:gap-3">
                <div className="relative w-full aspect-square sm:aspect-auto sm:h-48 rounded-2xl overflow-hidden bg-gray-50 border border-gray-50 flex items-center justify-center cursor-pointer">
                  <Image
                    src={product.imageUrl}
                    alt={product.title}
                    fill
                    unoptimized
                    className={`object-cover group-hover:scale-105 transition-transform duration-300 ${
                      hiddenIds.has(product.id) ? "opacity-45 grayscale" : ""
                    }`}
                  />
                  {hiddenIds.has(product.id) && (
                    <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-gray-900 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                      <EyeOff size={12} /> Gizli
                    </span>
                  )}
                  <span className="absolute top-2 right-2 sm:top-3 sm:right-3 max-w-[85%] truncate bg-white/90 text-[#1a7a4a] font-extrabold text-[11px] sm:text-xs px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-sm">
                    {product.price} AZN
                  </span>
                </div>

                <div className="flex flex-col gap-1 min-w-0">
                  <h4 className="font-bold text-gray-900 text-xs sm:text-sm line-clamp-2 sm:line-clamp-1 break-words">
                    {product.title}
                  </h4>
                  {product.description && (
                    <p className="hidden sm:block text-xs text-gray-400 line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-1 sm:gap-2 mt-2.5 sm:mt-4 pt-2 sm:pt-3 border-t border-gray-50">
                {onToggleFeatured && (
                  <button
                    onClick={() => onToggleFeatured(product)}
                    aria-pressed={!!product.featured}
                    aria-label={product.featured ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"}
                    className={`mr-auto p-2 rounded-xl transition-colors cursor-pointer ${
                      product.featured ? "text-amber-500 bg-amber-50 hover:bg-amber-100" : "text-gray-400 hover:text-amber-500 hover:bg-amber-50"
                    }`}
                    title={product.featured ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et (şablonun yuxarısındakı slider)"}
                  >
                    <Star size={16} fill={product.featured ? "currentColor" : "none"} />
                  </button>
                )}
                <button
                  onClick={() => onEdit(product)}
                  className="p-2 rounded-xl text-gray-500 hover:text-[#1a7a4a] hover:bg-emerald-50 transition-colors cursor-pointer"
                  title="Redaktə et"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => onDelete(product.id)}
                  className="p-2 rounded-xl text-gray-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                  title="Sil"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductList;
