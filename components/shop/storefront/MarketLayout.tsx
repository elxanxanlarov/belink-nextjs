"use client";

import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { cldImage } from "@/lib/cloudinaryUrl";
import type { ShopProduct } from "@/types";
import {
  BannerSlider,
  CartButton,
  CartControl,
  ContactButton,
  LayoutProps,
  LoadMore,
  ProductImage,
  ProductLink,
  ProductsEmptyState,
  SearchField,
  ShopAvatar,
  StorefrontFooter,
  sfFocus,
  sfHeading,
  useProductChunk,
} from "./parts";

const SHELF_SIZE = 5;
const MAX_SHELVES = 6;

function MarketCard({ sf, product }: LayoutProps & { product: ShopProduct }) {
  return (
    <article className="group flex flex-col gap-2 p-2.5 sm:p-3 rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)] min-w-0">
      <ProductLink
        sf={sf}
        product={product}
        className="relative block w-full aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-4px)] bg-[var(--sf-bg)]"
      >
        <ProductImage product={product} className="group-hover:scale-105 transition-transform duration-300" />
      </ProductLink>
      <span className="text-base sm:text-lg font-black tabular-nums leading-none">{product.price} AZN</span>
      <h3 className="text-[13px] sm:text-sm font-medium leading-snug line-clamp-2 break-words">{product.title}</h3>
      <CartControl sf={sf} product={product} label="Səbətə" className="mt-auto w-full" />
    </article>
  );
}

/** Vitrin: çox məhsullu mağaza; yan kateqoriya menyusu, kateqoriya rəfləri, hissə-hissə yüklənmə. */
export default function MarketLayout({ sf }: LayoutProps) {
  const { user, categories } = sf;
  const chunk = useProductChunk(sf);
  const showShelves = !sf.isFiltering && categories.length > 1;
  const shelves = showShelves
    ? [...categories].sort((a, b) => b.count - a.count).slice(0, MAX_SHELVES)
    : [];
  const activeName = categories.find((c) => c.id === sf.activeCategoryId)?.name;
  const heading = sf.searchQuery.trim() ? "Axtarış nəticələri" : (activeName ?? "Bütün məhsullar");

  return (
    <>
      <header className="sticky top-0 z-30 bg-[var(--sf-accent)] text-[var(--sf-accent-text)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 grid grid-cols-[1fr_auto] md:grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3">
          <a href="#top" className="flex items-center gap-2.5 min-w-0 focus-visible:outline-2 focus-visible:outline-current">
            <ShopAvatar sf={sf} size={38} />
            <span className={`font-extrabold text-lg truncate ${sfHeading}`}>{sf.shopTitle}</span>
          </a>
          {user.products.length > 0 && (
            <SearchField sf={sf} className="order-last md:order-none col-span-2 md:col-span-1 md:max-w-2xl md:w-full md:mx-auto" />
          )}
          <CartButton
            sf={sf}
            className="!bg-[var(--sf-surface)] !text-[var(--sf-text)] !border-transparent"
          />
        </div>
      </header>

      <div
        id="top"
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 grid grid-cols-1 lg:grid-cols-[230px_minmax(0,1fr)] gap-5 lg:gap-8"
      >
        {categories.length > 0 && (
          <nav
            aria-label="Kateqoriyalar"
            className="lg:sticky lg:top-24 lg:self-start lg:max-h-[calc(100vh-7rem)] overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto [scrollbar-width:thin] flex lg:flex-col gap-2 lg:gap-0.5 -mx-4 px-4 sm:mx-0 sm:px-0 pb-1"
          >
            {[{ id: null as string | null, name: "Bütün məhsullar", count: user.products.length, cover: "" }, ...categories].map(
              (cat) => {
                const isActive = sf.activeCategoryId === cat.id;
                return (
                  <button
                    key={cat.id ?? "all"}
                    onClick={() => sf.selectCategory(cat.id)}
                    aria-pressed={isActive}
                    className={`shrink-0 min-h-11 flex items-center gap-2.5 px-3 rounded-[var(--sf-btn-radius)] text-sm text-left border lg:border-transparent transition-colors duration-200 cursor-pointer ${sfFocus} ${
                      isActive
                        ? "bg-[var(--sf-accent)] text-[var(--sf-accent-text)] border-[var(--sf-accent)] font-bold"
                        : "bg-[var(--sf-surface)] lg:bg-transparent border-[var(--sf-border)] font-medium hover:bg-[var(--sf-surface)]"
                    }`}
                  >
                    {cat.cover && (
                      <span className="relative w-7 h-7 shrink-0 overflow-hidden rounded-full bg-[var(--sf-border)]">
                        <Image src={cldImage(cat.cover, 300)} alt="" fill unoptimized className="object-cover" />
                      </span>
                    )}
                    <span className="flex-1 whitespace-nowrap lg:whitespace-normal lg:break-words">{cat.name}</span>
                    <span className="text-xs tabular-nums opacity-70">{cat.count}</span>
                  </button>
                );
              }
            )}
          </nav>
        )}

        <main className={`min-w-0 flex flex-col gap-9 sm:gap-12 ${categories.length === 0 ? "lg:col-span-2" : ""}`}>
          {!sf.isFiltering && (user.banners.length > 0 || user.bio) && (
            <section className="flex flex-col gap-4">
              <BannerSlider banners={user.banners} alt={sf.shopTitle} className="aspect-[16/9] sm:aspect-[3/1]" />
              {user.bio && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[var(--sf-muted)] leading-relaxed whitespace-pre-line break-words line-clamp-4 max-w-[64ch]">
                    {user.bio}
                  </p>
                  <ContactButton sf={sf} label="Sual ver" />
                </div>
              )}
            </section>
          )}

          {shelves.map((cat) => (
            <section key={cat.id} className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className={`text-lg sm:text-xl font-extrabold break-words min-w-0 ${sfHeading}`}>{cat.name}</h2>
                <button
                  onClick={() => sf.selectCategory(cat.id)}
                  className={`shrink-0 min-h-11 inline-flex items-center gap-1 text-sm font-bold text-[var(--sf-accent)] hover:underline cursor-pointer ${sfFocus}`}
                >
                  Hamısı ({cat.count}) <ChevronRight size={16} />
                </button>
              </div>
              <div className="-mx-4 sm:mx-0 px-4 sm:px-0 grid grid-flow-col auto-cols-[46%] sm:auto-cols-[30%] lg:grid-flow-row lg:grid-cols-5 gap-3 overflow-x-auto snap-x pb-1">
                {user.products
                  .filter((p) => p.categoryId === cat.id)
                  .slice(0, SHELF_SIZE)
                  .map((product) => (
                    <MarketCard key={product.id} sf={sf} product={product} />
                  ))}
              </div>
            </section>
          ))}

          <section id="mehsullar" className="scroll-mt-32 flex flex-col gap-4">
            {user.products.length > 0 && (
              <h2 className={`text-xl sm:text-2xl font-extrabold ${sfHeading}`}>
                {heading}{" "}
                <span className="text-sm font-semibold text-[var(--sf-muted)] tabular-nums">{sf.filteredProducts.length}</span>
              </h2>
            )}
            <ProductsEmptyState sf={sf} />
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3">
              {chunk.items.map((product) => (
                <MarketCard key={product.id} sf={sf} product={product} />
              ))}
            </div>
            <LoadMore chunk={chunk} />
          </section>
        </main>
      </div>

      <StorefrontFooter sf={sf} align="left" />
    </>
  );
}
