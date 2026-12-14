"use client";

import { useMemo } from "react";
import type { ShopProduct } from "@/types";
import {
  BannerSlider,
  CartButton,
  CartControl,
  ContactButton,
  LayoutProps,
  ProductImage,
  ProductLink,
  ProductsEmptyState,
  SearchField,
  ShopAvatar,
  StorefrontFooter,
  sfBtnPrimary,
  sfFocus,
  sfHeading,
} from "./parts";

interface MenuSection {
  id: string;
  name: string;
  products: ShopProduct[];
}

/** Menyu: kafe və restoran üçün; kateqoriya bölmələri, siyahı sətirləri, altda sabit səbət zolağı. */
export default function MenuLayout({ sf }: LayoutProps) {
  const { user, categories, filteredProducts } = sf;

  const sections = useMemo<MenuSection[]>(() => {
    const byCategory = categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      products: filteredProducts.filter((p) => p.categoryId === cat.id),
    }));
    const rest = filteredProducts.filter((p) => !p.category);
    return [
      ...byCategory,
      { id: "diger", name: categories.length > 0 ? "Digər" : "Menyu", products: rest },
    ].filter((s) => s.products.length > 0);
  }, [categories, filteredProducts]);

  return (
    <>
      <header className="max-w-4xl w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-10 flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <ShopAvatar sf={sf} size={64} />
            <h1 className={`text-3xl sm:text-5xl font-bold leading-none break-words min-w-0 ${sfHeading}`}>{sf.shopTitle}</h1>
          </div>
          <CartButton sf={sf} />
        </div>
        {user.bio && (
          <p className="text-base text-[var(--sf-muted)] leading-relaxed whitespace-pre-line break-words max-w-[60ch]">
            {user.bio}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3">
          {user.products.length > 0 && <SearchField sf={sf} className="flex-1" />}
          <ContactButton sf={sf} label="Masa və sifariş" />
        </div>
        {user.banners.length > 0 && (
          <BannerSlider banners={user.banners} alt={sf.shopTitle} className="aspect-[16/9] sm:aspect-[21/9]" />
        )}
      </header>

      {sections.length > 1 && (
        <nav
          aria-label="Menyu bölmələri"
          className="sticky top-0 z-30 mt-6 bg-[var(--sf-bg)]/95 backdrop-blur-md border-y border-[var(--sf-border)]"
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 flex gap-6 overflow-x-auto">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#menyu-${section.id}`}
                className={`shrink-0 min-h-12 inline-flex items-center text-sm font-bold text-[var(--sf-muted)] hover:text-[var(--sf-accent)] transition-colors duration-200 ${sfFocus}`}
              >
                {section.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      <main id="mehsullar" className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12 pb-28 flex flex-col gap-12">
        <ProductsEmptyState sf={sf} />

        {sections.map((section) => (
          <section key={section.id} id={`menyu-${section.id}`} className="scroll-mt-20 flex flex-col gap-2">
            <h2 className={`text-2xl sm:text-3xl font-bold text-[var(--sf-accent)] ${sfHeading}`}>{section.name}</h2>

            <ul className="flex flex-col divide-y divide-[var(--sf-border)]">
              {section.products.map((product) => (
                <li key={product.id} className="py-4 sm:py-5 flex items-start gap-4 sm:gap-6">
                  <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                    <ProductLink sf={sf} product={product} className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold leading-snug break-words hover:text-[var(--sf-accent)] transition-colors duration-200">
                        {product.title}
                      </h3>
                    </ProductLink>
                    {product.description && (
                      <p className="text-sm text-[var(--sf-muted)] leading-relaxed line-clamp-2 break-words">
                        {product.description}
                      </p>
                    )}
                    <span className="text-base font-black tabular-nums">{product.price} AZN</span>
                  </div>

                  <div className="shrink-0 w-28 sm:w-36 flex flex-col gap-2">
                    <ProductLink
                      sf={sf}
                      product={product}
                      className="relative block w-full aspect-square overflow-hidden rounded-[var(--sf-radius)] bg-[var(--sf-surface)]"
                    >
                      <ProductImage product={product} />
                    </ProductLink>
                    <CartControl sf={sf} product={product} label="Əlavə et" className="w-full !px-2 text-xs" />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>

      {sf.totalItemsCount > 0 && (
        <div className="fixed bottom-0 inset-x-0 z-40 p-3 sm:p-4 pointer-events-none">
          <button
            onClick={() => sf.setIsCartOpen(true)}
            className={`${sfBtnPrimary} ${sfFocus} pointer-events-auto w-full max-w-4xl mx-auto !flex !justify-between min-h-14 shadow-[0_12px_40px_-12px_rgb(0_0_0/0.45)]`}
          >
            <span>Sifarişə bax ({sf.totalItemsCount})</span>
            <span className="tabular-nums">{sf.totalPrice.toFixed(2)} AZN</span>
          </button>
        </div>
      )}

      <StorefrontFooter sf={sf} />
    </>
  );
}
