"use client";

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
  SocialLinks,
  StorefrontFooter,
  sfBtnPrimary,
  sfFocus,
  sfHeading,
  useProductChunk,
} from "./parts";

const FEATURED_COUNT = 8;
/** Bu qədərdən az məhsulda "Yeni gələnlər" lenti şəbəkəni təkrarlamış olar. */
const FEATURED_MIN_PRODUCTS = 12;

/** Klassik Premium: klassikin profil kartı, axtarışı və kateqoriya çipləri; üz qabığı və geniş şəbəkə ilə. */
export default function ClassicPlusLayout({ sf }: LayoutProps) {
  const { user, categories } = sf;
  const chunk = useProductChunk(sf);
  const showFeatured = !sf.isFiltering && user.products.length >= FEATURED_MIN_PRODUCTS;

  return (
    <>
      <header className="sticky top-0 z-30 bg-[var(--sf-bg)]/95 backdrop-blur-md border-b border-[var(--sf-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <a href="#top" className={`flex items-center gap-2.5 min-w-0 ${sfFocus}`}>
            <ShopAvatar sf={sf} size={36} />
            <span className={`font-extrabold text-base truncate ${sfHeading}`}>{sf.shopTitle}</span>
          </a>
          {user.products.length > 0 && <SearchField sf={sf} className="hidden md:block flex-1 max-w-md" />}
          <CartButton sf={sf} />
        </div>
      </header>

      <main id="top" className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-12 flex flex-col gap-10 sm:gap-12">
        <section>
          {user.banners.length > 0 ? (
            <BannerSlider banners={user.banners} alt={sf.shopTitle} className="aspect-[16/9] md:aspect-[3/1]" />
          ) : (
            <div
              aria-hidden="true"
              className="h-32 sm:h-44 rounded-[var(--sf-radius)] bg-[linear-gradient(120deg,var(--sf-accent),color-mix(in_srgb,var(--sf-accent)_55%,var(--sf-bg)))]"
            />
          )}

          <div className="relative z-10 -mt-10 sm:-mt-14 mx-3 sm:mx-8 rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-[0_18px_50px_-24px_rgb(0_0_0/0.28)] p-5 sm:p-8 flex flex-col md:flex-row md:items-start gap-5 md:gap-8">
            <div className="shrink-0 self-center md:self-start rounded-full p-1 ring-2 ring-[var(--sf-accent)] bg-[var(--sf-surface)]">
              <ShopAvatar sf={sf} size={104} />
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-4 items-center md:items-start text-center md:text-left">
              <div className="min-w-0 max-w-full">
                <h1 className={`text-2xl sm:text-4xl font-black leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
                <p className="mt-1 text-sm font-semibold text-[var(--sf-muted)] break-words">
                  @{user.username} · {user.products.length} məhsul
                </p>
              </div>
              {user.bio && (
                <p className="text-sm sm:text-base text-[var(--sf-muted)] leading-relaxed whitespace-pre-line break-words max-w-[60ch]">
                  {user.bio}
                </p>
              )}
              <SocialLinks sf={sf} className="justify-center md:justify-start" />
            </div>

            <ContactButton sf={sf} label="Bizə yazın" className={`${sfBtnPrimary} w-full md:w-auto shrink-0`} />
          </div>
        </section>

        {showFeatured && (
          <section className="flex flex-col gap-4">
            <h2 className={`text-xl sm:text-2xl font-extrabold ${sfHeading}`}>Yeni gələnlər</h2>
            <div className="-mx-4 sm:mx-0 px-4 sm:px-0 flex gap-4 overflow-x-auto snap-x pb-2">
              {user.products.slice(0, FEATURED_COUNT).map((product) => (
                <ProductLink
                  key={product.id}
                  sf={sf}
                  product={product}
                  className="group snap-start shrink-0 w-56 sm:w-64 flex flex-col gap-2.5"
                >
                  <span className="relative block w-full aspect-[4/5] overflow-hidden rounded-[var(--sf-radius)] bg-[var(--sf-surface)]">
                    <ProductImage product={product} className="group-hover:scale-105 transition-transform duration-500" />
                  </span>
                  <span className="flex items-start justify-between gap-3">
                    <span className="text-sm font-bold leading-snug line-clamp-2 break-words min-w-0">{product.title}</span>
                    <span className="shrink-0 text-sm font-black text-[var(--sf-accent)]">{product.price} AZN</span>
                  </span>
                </ProductLink>
              ))}
            </div>
          </section>
        )}

        <section id="mehsullar" className="scroll-mt-20 flex flex-col gap-5">
          {user.products.length > 0 && <SearchField sf={sf} className="md:hidden" />}

          {categories.length > 1 && (
            <div className="sticky top-16 z-20 -mx-4 sm:mx-0 px-4 sm:px-0 py-2.5 bg-[var(--sf-bg)]">
              <div className="flex items-center gap-2 overflow-x-auto">
                {[{ id: null as string | null, name: "Hamısı", count: user.products.length }, ...categories].map((cat) => {
                  const isActive = sf.activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id ?? "all"}
                      onClick={() => sf.setActiveCategoryId(cat.id)}
                      aria-pressed={isActive}
                      className={`shrink-0 min-h-11 px-4 rounded-[var(--sf-btn-radius)] text-sm font-bold border transition-colors duration-200 cursor-pointer ${sfFocus} ${
                        isActive
                          ? "bg-[var(--sf-accent)] text-[var(--sf-accent-text)] border-[var(--sf-accent)]"
                          : "bg-[var(--sf-surface)] text-[var(--sf-text)] border-[var(--sf-border)] hover:border-[var(--sf-accent)]"
                      }`}
                    >
                      {cat.name} <span className="font-semibold opacity-70 tabular-nums">{cat.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <ProductsEmptyState sf={sf} />

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {chunk.items.map((product) => (
              <article
                key={product.id}
                className="group flex flex-col rounded-[var(--sf-radius)] overflow-hidden bg-[var(--sf-surface)] border border-[var(--sf-border)] hover:border-[var(--sf-accent)] transition-colors duration-200 min-w-0"
              >
                <ProductLink sf={sf} product={product} className="relative block w-full aspect-[4/5] overflow-hidden bg-[var(--sf-bg)]">
                  <ProductImage product={product} className="group-hover:scale-105 transition-transform duration-500" />
                </ProductLink>
                <div className="p-3 sm:p-4 flex flex-col gap-1 flex-1 min-w-0">
                  <h3 className="text-sm font-bold leading-snug line-clamp-2 break-words">{product.title}</h3>
                  <span className="mb-2 text-base font-black text-[var(--sf-accent)]">{product.price} AZN</span>
                  <CartControl sf={sf} product={product} className="mt-auto w-full" />
                </div>
              </article>
            ))}
          </div>
          <LoadMore chunk={chunk} />
        </section>
      </main>

      <StorefrontFooter sf={sf} align="left" />
    </>
  );
}
