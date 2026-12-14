"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Plus, Search, ShoppingBag, X } from "lucide-react";
import type { ShopSocialLink } from "@/lib/shopSocials";
import type { ProVariant, ShopProduct } from "@/types";
import type { Storefront } from "../useStorefront";
import {
  BannerSlider,
  CartControl,
  LayoutProps,
  LoadMore,
  ProductImage,
  ProductLink,
  SOCIAL_ICONS,
  SfImage,
  sfFocus,
  sfHeading,
  useProductChunk,
} from "../parts";

// Peşəkar link-in-bio şablonları (data/proThemes.ts). Hər variant ayrıca kompozisiyadır,
// məhsul, səbət və statistika məntiqi ortaqdır. Rənglər --sf-* dəyişənlərindən gəlir.
// Bütün variantlarda məhsullar başlıqdan dərhal sonra gəlir; tam link siyahısı aşağıdadır,
// yuxarıda isə kiçik ikon sırası qalır.

type SF = Storefront;

/** Hədiyyə kolleksiyasının şablonudur? Studiya variantlarının başlıqları ona görə uyğunlaşır. */
const GiftCollectionContext = createContext(false);


/** Sosial linkin <a> atributları: nümunə mağazada keçid etmir, klik statistikaya yazılır. */
function linkProps(sf: SF, social: ShopSocialLink) {
  return {
    href: sf.isDemo ? undefined : social.url,
    target: "_blank",
    rel: "noopener noreferrer",
    onClick: () => sf.trackClick(social.key === "whatsapp" ? "whatsapp_click" : "social_click"),
  };
}

/** Bu variantlar banneri öz kompozisiyasında üz şəkli kimi göstərir (coverOf). */
const COVER_VARIANTS = new Set<ProVariant>(["cover", "bento", "glass", "card"]);

/**
 * Qalan variantlarda mağazanın yüklədiyi bannerlər səhifənin başında üz şəkli (cover) olur,
 * bir neçə şəkil varsa slayder kimi dəyişir. Nümunə mağazada göstərilmir ki, şablonun öz görünüşü qalsın.
 */
function ShopCover({ sf }: { sf: SF }) {
  if (sf.isDemo || sf.user.banners.length === 0) return null;
  return (
    <div className="relative z-10 w-full max-w-3xl mx-auto px-4 pt-4 @3xl:px-6 @3xl:pt-6">
      <BannerSlider banners={sf.user.banners} alt={sf.shopTitle} className="aspect-[16/8] @3xl:aspect-[21/8] shadow-sm" />
    </div>
  );
}

/** Üz şəkli: banner, yoxdursa ilk məhsul, yoxdursa profil şəkli. */
function coverOf(sf: SF): string | null {
  return sf.user.banners[0] ?? sf.user.products[0]?.imageUrl ?? sf.user.image ?? null;
}

function initials(sf: SF) {
  return sf.shopTitle.replace(/^@/, "").slice(0, 1).toUpperCase() || "B";
}

function Avatar({ sf, size, className = "" }: { sf: SF; size: number; className?: string }) {
  return (
    <span
      className={`relative shrink-0 overflow-hidden flex items-center justify-center bg-[var(--sf-accent)] text-[var(--sf-accent-text)] font-black ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {sf.user.image ? (
        <SfImage src={sf.user.image} width={300} alt={sf.shopTitle} sizes={`${size * 2}px`} className="object-cover" />
      ) : (
        initials(sf)
      )}
    </span>
  );
}

function CoverImage({ src, className = "" }: { src: string; className?: string }) {
  return <SfImage src={src} width={1200} priority className={`object-cover ${className}`} />;
}

function Handle({ sf, className = "" }: { sf: SF; className?: string }) {
  if (!sf.user.username || sf.isDemo) return null;
  return <p className={className}>@{sf.user.username}</p>;
}

function Bio({ sf, className = "" }: { sf: SF; className?: string }) {
  if (!sf.user.bio) return null;
  return <p className={`whitespace-pre-line break-words ${className}`}>{sf.user.bio}</p>;
}

/** Başlıqdakı kiçik sosial ikonlar: tam siyahı səhifənin sonundadır. */
function IconRow({ sf, className = "", item }: { sf: SF; className?: string; item: string }) {
  if (sf.socialLinks.length === 0) return null;
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {sf.socialLinks.map((social) => {
        const Icon = SOCIAL_ICONS[social.key];
        return (
          <a
            key={social.key}
            {...linkProps(sf, social)}
            aria-label={social.name}
            className={`w-10 h-10 flex items-center justify-center transition-transform duration-200 hover:-translate-y-0.5 cursor-pointer ${sfFocus} ${item}`}
          >
            <Icon size={17} />
          </a>
        );
      })}
    </div>
  );
}

function CategoryChips({ sf, active, idle }: { sf: SF; active: string; idle: string }) {
  // Mağazanın bir kateqoriyası olsa belə göstərilir: alıcı mağazanın quruluşunu görsün.
  if (sf.categories.length === 0) return null;
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 min-w-0 [scrollbar-width:none]">
      {[{ id: null as string | null, name: "Hamısı" }, ...sf.categories].map((cat) => {
        const isActive = sf.activeCategoryId === cat.id;
        return (
          <button
            key={cat.id ?? "all"}
            onClick={() => sf.setActiveCategoryId(cat.id)}
            aria-pressed={isActive}
            className={`shrink-0 min-h-10 px-4 text-xs font-bold transition-colors cursor-pointer ${sfFocus} ${isActive ? active : idle}`}
          >
            {cat.name}
          </button>
        );
      })}
    </div>
  );
}

/** Məhsul axtarışı: bütün şablonlarda eyni işləyir, görünüşü --sf-* tokenlərindən və search sinfindən gəlir. */
function ProSearch({ sf, className = "" }: { sf: SF; className?: string }) {
  return (
    <div className="relative flex items-center w-full @3xl:max-w-[340px] @3xl:shrink-0">
      <Search size={16} className="absolute left-4 z-10 text-[var(--sf-muted)] pointer-events-none" />
      <input
        type="search"
        value={sf.searchQuery}
        onChange={(e) => sf.setSearchQuery(e.target.value)}
        placeholder="Məhsul axtar..."
        aria-label="Məhsul axtar"
        className={`w-full min-h-11 pl-11 pr-10 text-sm bg-[var(--sf-surface)] text-[var(--sf-text)] placeholder:text-[var(--sf-muted)] border border-[var(--sf-border)] rounded-[var(--sf-btn-radius)] outline-none focus:border-[var(--sf-accent)] transition-colors [&::-webkit-search-cancel-button]:hidden ${className}`}
      />
      {sf.searchQuery && (
        <button
          onClick={() => sf.setSearchQuery("")}
          aria-label="Axtarışı təmizlə"
          className={`absolute right-2 w-8 h-8 flex items-center justify-center rounded-full text-[var(--sf-muted)] hover:text-[var(--sf-text)] cursor-pointer ${sfFocus}`}
        >
          <X size={15} />
        </button>
      )}
    </div>
  );
}

function NoResults({ sf }: { sf: SF }) {
  return (
    <div className="py-10 flex flex-col items-center gap-3 text-center">
      <p className="text-sm text-[var(--sf-muted)]">Heç nə tapılmadı.</p>
      <button
        onClick={sf.resetFilters}
        className={`min-h-10 px-4 text-xs font-bold rounded-[var(--sf-btn-radius)] border border-[var(--sf-border)] cursor-pointer ${sfFocus}`}
      >
        Filtrləri sıfırla
      </button>
    </div>
  );
}

/** Axtarış və kateqoriya düymələri bir blokda. */
function Filters({ sf, chips, search }: { sf: SF; chips: { active: string; idle: string }; search?: string }) {
  return (
    <div className="flex flex-col gap-3 @3xl:flex-row-reverse @3xl:items-center @3xl:justify-between @3xl:gap-6">
      <ProSearch sf={sf} className={search} />
      <CategoryChips sf={sf} {...chips} />
    </div>
  );
}

/** Ortaq məhsul bölməsi: başlıq, axtarış, kateqoriyalar, şəbəkə və "daha çox". */
function Products({
  sf,
  title,
  titleClass,
  chips,
  search,
  grid = "grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 gap-3",
  skip = 0,
  renderCard,
}: {
  sf: SF;
  title: ReactNode;
  titleClass: string;
  chips: { active: string; idle: string };
  /** Axtarış sahəsinə şablona xas əlavə siniflər. */
  search?: string;
  grid?: string;
  /** Başda ayrıca göstərilən (seçilmiş) məhsul sayı: filtr yoxdursa şəbəkədən çıxarılır. */
  skip?: number;
  renderCard: (product: ShopProduct, index: number) => ReactNode;
}) {
  const chunk = useProductChunk(sf, 12);
  if (sf.user.products.length === 0) return null;
  const items = sf.isFiltering ? chunk.items : chunk.items.slice(skip);
  return (
    <section id="mehsullar" aria-label="Məhsullar" className="scroll-mt-20 w-full flex flex-col gap-4">
      <h2 className={titleClass}>{title}</h2>
      <Filters sf={sf} chips={chips} search={search} />
      {items.length > 0 ? <div className={grid}>{items.map(renderCard)}</div> : <NoResults sf={sf} />}
      <LoadMore chunk={chunk} />
    </section>
  );
}

function CartFab({ sf, className }: { sf: SF; className: string }) {
  if (sf.user.products.length === 0) return null;
  return (
    <button
      onClick={() => sf.setIsCartOpen(true)}
      aria-label={`Səbət, ${sf.totalItemsCount} məhsul`}
      className={`absolute right-4 top-4 z-20 w-11 h-11 flex items-center justify-center cursor-pointer ${sfFocus} ${className}`}
    >
      <ShoppingBag size={18} strokeWidth={1.75} />
      <CartCount sf={sf} />
    </button>
  );
}

function CartCount({ sf }: { sf: SF }) {
  if (sf.totalItemsCount === 0) return null;
  return (
    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] text-[10px] font-black flex items-center justify-center ring-2 ring-[var(--sf-bg)]">
      {sf.totalItemsCount}
    </span>
  );
}

function CartBar({ sf, className }: { sf: SF; className: string }) {
  if (sf.totalItemsCount === 0) return null;
  return (
    <div className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 pointer-events-none">
      <button
        onClick={() => sf.setIsCartOpen(true)}
        className={`pointer-events-auto w-full max-w-[420px] min-h-14 pl-5 pr-2 flex items-center justify-between gap-3 cursor-pointer ${sfFocus} ${className}`}
      >
        <span className="flex items-center gap-2 text-sm font-bold">
          <ShoppingBag size={18} strokeWidth={1.75} /> Səbət · {sf.totalItemsCount}
        </span>
        <span className="px-4 min-h-10 flex items-center text-sm font-black rounded-[inherit] bg-black/15">
          {sf.totalPrice.toFixed(2)} AZN
        </span>
      </button>
    </div>
  );
}

function MadeWith({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 text-xs font-semibold opacity-60 hover:opacity-100 transition-opacity ${sfFocus} ${className}`}>
      <Image src="/favicon.png" alt="" width={14} height={14} />
      Belink ilə hazırlanıb
    </Link>
  );
}

function Empty({ sf }: { sf: SF }) {
  if (sf.socialLinks.length > 0 || sf.user.products.length > 0) return null;
  return <p className="text-sm text-[var(--sf-muted)]">Linklər tezliklə əlavə olunacaq.</p>;
}

function AddButton({ sf, product, className }: { sf: SF; product: ShopProduct; className: string }) {
  const qty = sf.cart[product.id]?.quantity;
  return (
    <button
      onClick={() => sf.addToCart(product)}
      aria-label={`${product.title} səbətə`}
      className={`shrink-0 flex items-center justify-center cursor-pointer active:scale-95 ${sfFocus} ${className}`}
    >
      {qty ? <span className="text-xs font-black">{qty}</span> : <Plus size={16} strokeWidth={2.5} />}
    </button>
  );
}

/** Səhifənin sonunda tam link siyahısı. */
function LinkList({
  sf,
  title,
  titleClass,
  className = "flex flex-col gap-3",
  render,
}: {
  sf: SF;
  title?: ReactNode;
  titleClass?: string;
  className?: string;
  render: (social: ShopSocialLink, index: number) => ReactNode;
}) {
  if (sf.socialLinks.length === 0) return null;
  return (
    <section aria-label="Linklər" className="w-full flex flex-col gap-4">
      {title && <h2 className={titleClass}>{title}</h2>}
      <nav className={`${className} @3xl:grid @3xl:grid-cols-2 @3xl:gap-x-4`}>{sf.socialLinks.map(render)}</nav>
    </section>
  );
}

const col = "relative z-10 mx-auto w-full max-w-[460px] @3xl:max-w-[760px] @5xl:max-w-[1120px]";
const price = (p: ShopProduct) => `${p.price} AZN`;

/* ───────────────────────── 1. Editorial ───────────────────────── */

function Editorial({ sf }: { sf: SF }) {
  return (
    <div className="relative flex-1 [background-image:radial-gradient(rgba(0,0,0,0.035)_1px,transparent_1px)] [background-size:4px_4px]">
      <CartFab sf={sf} className="rounded-full border border-[var(--sf-border)]" />
      <main className={`${col} px-7 pt-16 pb-28 flex flex-col`}>
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--sf-muted)]">
          <span>Profil</span>
          <span>Belink</span>
        </div>
        <div className="mt-4 h-px bg-[var(--sf-text)]" />

        <div className="mt-8 flex items-end justify-between gap-5">
          <h1 className={`text-[44px] leading-[0.95] font-medium break-words min-w-0 ${sfHeading}`}>{sf.shopTitle}</h1>
          <Avatar sf={sf} size={76} className="rounded-full ring-1 ring-[var(--sf-border)] ring-offset-4 ring-offset-[var(--sf-bg)]" />
        </div>
        <Handle sf={sf} className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-[var(--sf-muted)]" />
        <Bio sf={sf} className="mt-4 text-[17px] leading-relaxed italic text-[var(--sf-muted)] [font-family:var(--sf-heading-font)]" />
        <IconRow sf={sf} className="mt-5" item="rounded-full border border-[var(--sf-border)]" />

        <div className="mt-10">
          <Products
            sf={sf}
            title={
              <>
                Kolleksiya <span className="text-[var(--sf-muted)] text-base align-top">({sf.user.products.length})</span>
              </>
            }
            titleClass={`text-3xl ${sfHeading}`}
            search="!rounded-none !bg-transparent !border-x-0 !border-t-0 !border-b-[var(--sf-text)] italic [font-family:var(--sf-heading-font)] !text-base"
            chips={{
              active: "border-b-2 border-[var(--sf-text)]",
              idle: "text-[var(--sf-muted)] hover:text-[var(--sf-text)]",
            }}
            grid="grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 gap-x-4 gap-y-8"
            renderCard={(product) => (
              <article key={product.id} className="flex flex-col gap-3 min-w-0">
                <ProductLink sf={sf} product={product} className="relative block aspect-[4/5] overflow-hidden bg-[var(--sf-surface)]">
                  <ProductImage product={product} className="transition-transform duration-700 hover:scale-105" />
                </ProductLink>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className={`text-[15px] leading-snug line-clamp-2 ${sfHeading}`}>{product.title}</h3>
                  <span className="text-xs font-bold whitespace-nowrap">{price(product)}</span>
                </div>
                <CartControl sf={sf} product={product} label="Səbətə" className="!min-h-10 !text-xs" />
              </article>
            )}
          />
        </div>

        <div className="mt-14">
          <LinkList
            sf={sf}
            title="Əlaqə"
            titleClass="text-[10px] font-bold uppercase tracking-[0.3em] text-[var(--sf-muted)]"
            className="border-t border-[var(--sf-border)]"
            render={(social, i) => (
              <a
                key={social.key}
                {...linkProps(sf, social)}
                className={`group flex items-center gap-4 py-4 border-b border-[var(--sf-border)] cursor-pointer ${sfFocus}`}
              >
                <span className="text-[11px] font-bold tabular-nums text-[var(--sf-muted)]">0{i + 1}</span>
                <span className={`flex-1 text-[22px] ${sfHeading}`}>{social.name}</span>
                <ArrowUpRight size={20} strokeWidth={1.25} className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            )}
          />
        </div>

        <div className="mt-12 pt-5 border-t border-[var(--sf-border)] flex justify-between items-center gap-4">
          <Empty sf={sf} />
          <MadeWith className="ml-auto" />
        </div>
      </main>
    </div>
  );
}

/* ───────────────────────── 2. Üz qabığı ───────────────────────── */

function Cover({ sf }: { sf: SF }) {
  const gift = useContext(GiftCollectionContext);
  const cover = coverOf(sf);
  return (
    <div className="relative flex-1">
      <div className={`${col} pb-28`}>
        <CartFab sf={sf} className="rounded-full bg-white/85 text-[#111] backdrop-blur" />
        <header className="relative h-[360px] @3xl:h-[400px] overflow-hidden @3xl:rounded-b-[var(--sf-radius)]">
          {cover && <CoverImage src={cover} />}
          <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-black/10 to-black/75" />
          <div className="absolute inset-x-0 bottom-0 p-6 text-white flex items-end gap-4">
            <Avatar sf={sf} size={64} className="rounded-2xl ring-2 ring-white/80" />
            <div className="min-w-0">
              <h1 className={`text-[30px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
              <Handle sf={sf} className="text-sm text-white/75 font-medium" />
            </div>
          </div>
        </header>

        <div className="px-5 pt-5 flex flex-col gap-7">
          <div className="flex flex-col gap-4">
            <Bio sf={sf} className="text-[15px] leading-relaxed text-[var(--sf-muted)]" />
            <IconRow sf={sf} item="rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)]" />
          </div>

          <Products
            sf={sf}
            title={gift ? "Hədiyyələr" : "Menyu və məhsullar"}
            titleClass={`text-xl font-extrabold ${sfHeading}`}
            chips={{
              active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]",
              idle: "rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-muted)]",
            }}
            renderCard={(product) => (
              <article key={product.id} className="flex flex-col rounded-[var(--sf-radius)] overflow-hidden bg-[var(--sf-surface)] border border-[var(--sf-border)] min-w-0">
                <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden">
                  <ProductImage product={product} />
                </ProductLink>
                <div className="p-3 flex flex-col gap-2.5">
                  <div>
                    <h3 className="text-[13px] font-bold leading-snug line-clamp-2">{product.title}</h3>
                    <span className="text-sm font-black">{price(product)}</span>
                  </div>
                  <CartControl sf={sf} product={product} label="Əlavə et" className="!min-h-10 !text-xs" />
                </div>
              </article>
            )}
          />

          <LinkList
            sf={sf}
            render={(social, i) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`flex items-center gap-3 min-h-14 px-5 rounded-[var(--sf-btn-radius)] font-bold text-[15px] transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer ${sfFocus} ${
                    i === 0
                      ? "bg-[var(--sf-accent)] text-[var(--sf-accent-text)]"
                      : "bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  }`}
                >
                  <Icon size={18} />
                  <span className="flex-1 text-center">{social.name}</span>
                  <ArrowRight size={16} className="opacity-60" />
                </a>
              );
            }}
          />

          <Empty sf={sf} />
          <MadeWith className="self-center" />
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── 3. Bento ───────────────────────── */

function Bento({ sf }: { sf: SF }) {
  const cover = coverOf(sf);
  const tile = "rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)]";
  const [first, ...rest] = sf.socialLinks;
  const FirstIcon = first ? SOCIAL_ICONS[first.key] : null;
  return (
    <div className="relative flex-1">
      <main className={`${col} px-4 pt-6 pb-28 flex flex-col gap-3`}>
        <header className={`${tile} p-5 flex flex-col gap-4 relative`}>
          <CartFab sf={sf} className="rounded-2xl bg-[var(--sf-bg)]" />
          <div className="flex items-center gap-4 pr-12">
            <Avatar sf={sf} size={64} className="rounded-[20px]" />
            <div className="min-w-0">
              <h1 className={`text-[24px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
              <Handle sf={sf} className="text-sm text-[var(--sf-muted)] font-medium" />
            </div>
          </div>
          <Bio sf={sf} className="text-sm leading-relaxed text-[var(--sf-muted)]" />
        </header>

        {first && FirstIcon && (
          <a
            {...linkProps(sf, first)}
            className={`min-h-16 rounded-[var(--sf-radius)] px-5 flex items-center gap-4 bg-[var(--sf-accent)] text-[var(--sf-accent-text)] cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 ${sfFocus}`}
          >
            <FirstIcon size={24} />
            <span className="flex-1">
              <span className="block text-base font-extrabold">{first.name}</span>
              <span className="block text-xs opacity-70">Sifariş və suallar üçün yazın</span>
            </span>
            <ArrowUpRight size={22} />
          </a>
        )}

        <div className="mt-3">
          <Products
            sf={sf}
            title="Mağaza"
            titleClass={`text-xl font-extrabold px-1 ${sfHeading}`}
            chips={{
              active: "rounded-full bg-[var(--sf-text)] text-[var(--sf-bg)]",
              idle: "rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-muted)]",
            }}
            renderCard={(product, i) => (
              <article key={product.id} className={`${tile} p-2 flex flex-col gap-2 min-w-0 ${i === 0 ? "col-span-2 @3xl:row-span-2" : ""}`}>
                <ProductLink
                  sf={sf}
                  product={product}
                  className={`relative block overflow-hidden rounded-[calc(var(--sf-radius)-8px)] ${i === 0 ? "aspect-[16/10] @3xl:aspect-auto @3xl:flex-1 @3xl:min-h-0" : "aspect-square"}`}
                >
                  <ProductImage product={product} />
                  <span className="absolute left-2 top-2 px-2.5 py-1 rounded-full bg-white/90 text-[#111] text-xs font-black">
                    {price(product)}
                  </span>
                </ProductLink>
                <div className="px-1.5 pb-1 flex items-center justify-between gap-2">
                  <h3 className="text-[13px] font-bold leading-snug line-clamp-1">{product.title}</h3>
                  <AddButton sf={sf} product={product} className="w-9 h-9 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" />
                </div>
              </article>
            )}
          />
        </div>

        {rest.length > 0 && (
          <div className="mt-3 grid grid-cols-2 @3xl:grid-cols-4 @5xl:grid-cols-6 gap-3">
            {cover && (
              <div className={`${tile} row-span-2 @3xl:col-span-2 relative overflow-hidden min-h-[200px]`}>
                <CoverImage src={cover} />
              </div>
            )}
            {rest.map((social) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`${tile} aspect-square @3xl:aspect-auto @3xl:min-h-[140px] p-4 flex flex-col justify-between cursor-pointer transition-transform duration-300 hover:-translate-y-0.5 ${sfFocus}`}
                >
                  <span className="flex items-start justify-between">
                    <Icon size={26} />
                    <ArrowUpRight size={18} className="text-[var(--sf-muted)]" />
                  </span>
                  <span className="text-sm font-bold">{social.name}</span>
                </a>
              );
            })}
          </div>
        )}

        <Empty sf={sf} />
        <MadeWith className="self-center mt-8" />
      </main>
    </div>
  );
}

/* ───────────────────────── 4. Şüşə ───────────────────────── */

function Glass({ sf }: { sf: SF }) {
  const cover = coverOf(sf);
  const glass = "bg-[var(--sf-surface)] border border-[var(--sf-border)] backdrop-blur-xl";
  return (
    <div className="relative flex-1 isolate overflow-hidden">
      {/* Sabit fon: səhifə sürüşəndə bulanıq foto yerində qalır (önbaxışda transform onu karta bağlayır). */}
      <div aria-hidden="true" className="fixed inset-0 -z-10 overflow-hidden bg-[var(--sf-bg)]">
        {cover && <CoverImage src={cover} className="scale-110 blur-2xl" />}
        <div className="absolute inset-0 [background:var(--bio-backdrop)]" />
      </div>
      <CartFab sf={sf} className={`rounded-full ${glass}`} />

      <main className={`${col} px-5 pt-14 pb-28 flex flex-col gap-6`}>
        <div className={`${glass} rounded-[calc(var(--sf-radius)+6px)] p-6 flex flex-col items-center text-center shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] w-full @3xl:max-w-[560px] @3xl:mx-auto`}>
          <Avatar sf={sf} size={88} className="rounded-full ring-4 ring-white/25" />
          <h1 className={`mt-4 text-[26px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
          <Handle sf={sf} className="text-sm text-[var(--sf-muted)]" />
          <Bio sf={sf} className="mt-2 text-sm leading-relaxed text-[var(--sf-muted)] max-w-[34ch]" />
          <IconRow sf={sf} className="mt-4 justify-center" item="rounded-full bg-white/15 hover:bg-white/25" />
        </div>

        <Products
          sf={sf}
          title="Mağaza"
          titleClass={`text-lg font-extrabold ${sfHeading}`}
          search="backdrop-blur-xl"
          chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: `rounded-full ${glass} text-[var(--sf-muted)]` }}
          renderCard={(product) => (
            <article key={product.id} className={`${glass} rounded-[var(--sf-radius)] p-1.5 flex flex-col min-w-0`}>
              <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-6px)]">
                <ProductImage product={product} />
              </ProductLink>
              <div className="p-2 flex flex-col gap-2">
                <div>
                  <h3 className="text-[13px] font-bold leading-snug line-clamp-2">{product.title}</h3>
                  <span className="text-sm font-black text-[var(--sf-accent)]">{price(product)}</span>
                </div>
                <CartControl sf={sf} product={product} label="Səbətə" className="!min-h-10 !text-xs" />
              </div>
            </article>
          )}
        />

        <LinkList
          sf={sf}
          render={(social) => (
            <a
              key={social.key}
              {...linkProps(sf, social)}
              className={`${glass} min-h-14 px-5 rounded-[var(--sf-btn-radius)] flex items-center justify-between text-[15px] font-semibold hover:bg-white/20 transition-colors cursor-pointer ${sfFocus}`}
            >
              {social.name}
              <ArrowUpRight size={18} className="opacity-70" />
            </a>
          )}
        />

        <Empty sf={sf} />
        <MadeWith className="self-center mt-4" />
      </main>
    </div>
  );
}

/* ───────────────────────── 5. Noir ───────────────────────── */

function Noir({ sf }: { sf: SF }) {
  return (
    <div className="relative flex-1 [font-family:var(--sf-heading-font)] [background-image:linear-gradient(var(--sf-border)_1px,transparent_1px),linear-gradient(90deg,var(--sf-border)_1px,transparent_1px)] [background-size:48px_48px]">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent,var(--sf-bg)_60%)] pointer-events-none" />
      <CartFab sf={sf} className="border border-[var(--sf-border)] bg-[var(--sf-bg)]" />

      <main className={`${col} px-5 pt-14 pb-28 flex flex-col`}>
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-[var(--sf-muted)]">
          <span className="w-2 h-2 bg-[var(--sf-accent)]" /> Onlayn · Sifariş qəbul olunur
        </div>

        <div className="mt-7 flex items-center gap-4">
          <Avatar sf={sf} size={72} className="grayscale contrast-125 border border-[var(--sf-border)]" />
          <div className="min-w-0">
            <h1 className={`text-[26px] font-bold leading-none break-words ${sfHeading}`}>{sf.shopTitle}</h1>
            <Handle sf={sf} className="mt-2 text-xs text-[var(--sf-muted)]" />
          </div>
        </div>
        <Bio sf={sf} className="mt-5 text-[13px] leading-relaxed text-[var(--sf-muted)] border-l-2 border-[var(--sf-accent)] pl-4" />
        <IconRow sf={sf} className="mt-5" item="border border-[var(--sf-border)] bg-[var(--sf-bg)] hover:border-[var(--sf-accent)]" />

        <div className="mt-10">
          <Products
            sf={sf}
            title={
              <>
                {"// Məhsullar "}
                <span className="text-[var(--sf-muted)]">[{sf.user.products.length}]</span>
              </>
            }
            titleClass={`text-sm uppercase tracking-[0.2em] ${sfHeading}`}
            search="!rounded-none !bg-[var(--sf-bg)] uppercase tracking-[0.12em] !text-xs"
            chips={{ active: "bg-[var(--sf-accent)] text-[var(--sf-accent-text)] uppercase", idle: "border border-[var(--sf-border)] text-[var(--sf-muted)] uppercase" }}
            grid="flex flex-col border-t border-[var(--sf-border)] @3xl:grid @3xl:grid-cols-2 @3xl:gap-x-8"
            renderCard={(product, i) => (
              <article key={product.id} className="flex items-center gap-4 py-3 border-b border-[var(--sf-border)] min-w-0">
                <span className="text-[11px] text-[var(--sf-muted)] w-6">{String(i + 1).padStart(2, "0")}</span>
                <ProductLink sf={sf} product={product} className="relative block w-16 h-16 shrink-0 overflow-hidden border border-[var(--sf-border)]">
                  <ProductImage product={product} className="grayscale hover:grayscale-0 transition-[filter] duration-500" />
                </ProductLink>
                <div className="flex-1 min-w-0">
                  <h3 className="text-xs uppercase tracking-[0.08em] line-clamp-2">{product.title}</h3>
                  <span className="text-sm text-[var(--sf-accent)]">{price(product)}</span>
                </div>
                <AddButton sf={sf} product={product} className="w-10 h-10 border border-[var(--sf-border)] hover:border-[var(--sf-accent)]" />
              </article>
            )}
          />
        </div>

        <div className="mt-12">
          <LinkList
            sf={sf}
            title="// Linklər"
            titleClass={`text-sm uppercase tracking-[0.2em] ${sfHeading}`}
            className="flex flex-col gap-2"
            render={(social, i) => (
              <a
                key={social.key}
                {...linkProps(sf, social)}
                className={`group flex items-center gap-4 min-h-14 px-4 border border-[var(--sf-border)] bg-[var(--sf-bg)] hover:bg-[var(--sf-accent)] hover:text-[var(--sf-accent-text)] hover:border-[var(--sf-accent)] transition-colors cursor-pointer ${sfFocus}`}
              >
                <span className="text-[11px] text-[var(--sf-accent)] group-hover:text-inherit">[{String(i + 1).padStart(2, "0")}]</span>
                <span className="flex-1 text-sm uppercase tracking-[0.12em]">{social.name}</span>
                <span className="text-sm">→</span>
              </a>
            )}
          />
        </div>

        <Empty sf={sf} />
        <MadeWith className="mt-12 self-start" />
      </main>
    </div>
  );
}

/* ───────────────────────── 6. Pastel ───────────────────────── */

function Pastel({ sf }: { sf: SF }) {
  const card = "bg-white/80 backdrop-blur-sm border border-white shadow-[0_10px_30px_-18px_rgba(0,0,0,0.25)]";
  return (
    <div className="relative flex-1 [background:var(--bio-backdrop)]">
      <CartFab sf={sf} className={`rounded-full ${card}`} />
      <main className={`${col} px-5 pt-12 pb-28 flex flex-col items-center text-center`}>
        <Avatar sf={sf} size={96} className="rounded-full border-4 border-white shadow-[0_14px_30px_-12px_rgba(0,0,0,0.3)]" />
        <h1 className={`mt-4 text-[28px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
        <Handle sf={sf} className="text-sm text-[var(--sf-muted)] font-semibold" />
        <Bio sf={sf} className="mt-2 text-[15px] leading-relaxed text-[var(--sf-muted)] max-w-[34ch]" />
        <IconRow sf={sf} className="mt-4 justify-center" item={`rounded-full ${card} text-[var(--sf-accent)]`} />

        <div className="mt-8 w-full text-left">
          <Products
            sf={sf}
            title="Sevimlilər"
            titleClass={`text-xl font-extrabold text-center ${sfHeading}`}
            search="!bg-white/85 !border-white shadow-[0_10px_30px_-18px_rgba(0,0,0,0.25)]"
            chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: `rounded-full ${card} text-[var(--sf-muted)]` }}
            renderCard={(product) => (
              <article key={product.id} className={`${card} rounded-[var(--sf-radius)] p-2 flex flex-col min-w-0`}>
                <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-8px)]">
                  <ProductImage product={product} />
                </ProductLink>
                <div className="p-1.5 pt-2.5 flex flex-col gap-2">
                  <div>
                    <h3 className="text-[13px] font-bold leading-snug line-clamp-2">{product.title}</h3>
                    <span className="text-sm font-black text-[var(--sf-accent)]">{price(product)}</span>
                  </div>
                  <CartControl sf={sf} product={product} label="Səbətə" className="!min-h-10 !text-xs" />
                </div>
              </article>
            )}
          />
        </div>

        <div className="mt-10 w-full">
          <LinkList
            sf={sf}
            render={(social) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`${card} flex items-center gap-3 p-2 pr-4 rounded-[var(--sf-radius)] transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer ${sfFocus}`}
                >
                  <span className="w-12 h-12 rounded-[18px] flex items-center justify-center bg-[color-mix(in_srgb,var(--sf-accent)_14%,white)] text-[var(--sf-accent)]">
                    <Icon size={20} />
                  </span>
                  <span className="flex-1 text-left text-[15px] font-bold">{social.name}</span>
                  <ArrowUpRight size={18} className="text-[var(--sf-muted)]" />
                </a>
              );
            }}
          />
        </div>

        <Empty sf={sf} />
        <MadeWith className="mt-10" />
      </main>
    </div>
  );
}

/* ───────────────────────── 7. Poster ───────────────────────── */

function Poster({ sf }: { sf: SF }) {
  const gift = useContext(GiftCollectionContext);
  const brut = "border-[2.5px] border-[var(--sf-border)] shadow-[4px_4px_0_var(--sf-border)]";
  const press = "transition-[transform,box-shadow] duration-150 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_var(--sf-border)]";
  return (
    <div className="relative flex-1 overflow-hidden">
      <CartFab sf={sf} className={`rounded-[12px] bg-[var(--sf-surface)] text-[#111] ${brut}`} />
      <main className={`${col} px-5 pt-12 pb-28 flex flex-col`}>
        <Avatar sf={sf} size={80} className={`rounded-[18px] ${brut}`} />
        <h1 className={`mt-5 text-[52px] font-black leading-[0.86] break-words ${sfHeading}`}>{sf.shopTitle}</h1>
        <Handle sf={sf} className="mt-3 text-sm font-bold" />
        <Bio sf={sf} className={`mt-4 p-4 rounded-[var(--sf-radius)] bg-[var(--sf-surface)] text-[#111] text-[15px] font-semibold leading-snug ${brut}`} />
        <IconRow sf={sf} className="mt-5" item={`rounded-[12px] bg-[var(--sf-surface)] text-[#111] ${brut}`} />

        <div className="mt-10">
          <Products
            sf={sf}
            title={gift ? "Hədiyyələr →" : "Drop →"}
            titleClass={`text-[40px] font-black leading-none ${sfHeading}`}
            search="!border-[2.5px] !border-[#111] shadow-[3px_3px_0_#111] !bg-white !text-[#111] placeholder:!text-[#555] font-semibold"
            chips={{ active: "rounded-[10px] bg-[#111] text-white", idle: "rounded-[10px] bg-[var(--sf-surface)] text-[#111] border-2 border-[#111]" }}
            renderCard={(product) => (
              <article key={product.id} className={`rounded-[var(--sf-radius)] bg-[var(--sf-surface)] text-[#111] overflow-hidden flex flex-col min-w-0 ${brut}`}>
                <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden border-b-[2.5px] border-[var(--sf-border)]">
                  <ProductImage product={product} />
                </ProductLink>
                <div className="p-2.5 flex flex-col gap-2">
                  <h3 className="text-[13px] font-black uppercase leading-tight line-clamp-2">{product.title}</h3>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black">{price(product)}</span>
                    <AddButton sf={sf} product={product} className="w-9 h-9 rounded-[10px] bg-[#111] text-white" />
                  </div>
                </div>
              </article>
            )}
          />
        </div>

        <div className="mt-12">
          <LinkList
            sf={sf}
            className="flex flex-col gap-3.5"
            render={(social, i) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`flex items-center gap-3 min-h-16 px-5 rounded-[var(--sf-btn-radius)] text-base font-black uppercase tracking-tight cursor-pointer ${brut} ${press} ${sfFocus} ${
                    i === 0 ? "bg-[#111] text-white" : "bg-[var(--sf-surface)] text-[#111]"
                  }`}
                >
                  <Icon size={22} />
                  <span className="flex-1">{social.name}</span>
                  <ArrowUpRight size={22} strokeWidth={2.5} />
                </a>
              );
            }}
          />
        </div>

        <Empty sf={sf} />
        <MadeWith className="mt-12 self-start" />
      </main>
    </div>
  );
}

/* ───────────────────────── 8. Vizit kartı ───────────────────────── */

function BusinessCard({ sf }: { sf: SF }) {
  const gift = useContext(GiftCollectionContext);
  const cover = coverOf(sf);
  const panel = "rounded-[var(--sf-radius)] bg-[var(--sf-surface)] shadow-[0_24px_60px_-30px_rgba(0,0,0,0.35)] border border-[var(--sf-border)]";
  return (
    <div className="relative flex-1">
      <main className={`${col} px-4 pt-8 pb-28 flex flex-col gap-4`}>
        <section className={`${panel} overflow-hidden relative`}>
          <div className="relative h-28 bg-[var(--sf-accent)]">{cover && <CoverImage src={cover} />}</div>
          <CartFab sf={sf} className="rounded-full bg-white/90 text-[#111] backdrop-blur" />
          <div className="relative px-5 pb-5 -mt-10 flex flex-col">
            <Avatar sf={sf} size={80} className="rounded-full ring-4 ring-[var(--sf-surface)]" />
            <h1 className={`mt-3 text-[24px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
            <Handle sf={sf} className="text-sm text-[var(--sf-muted)]" />
            <Bio sf={sf} className="mt-2 text-sm leading-relaxed text-[var(--sf-muted)]" />

            {sf.socialLinks.length > 0 && (
              <div className="mt-4 flex gap-2">
                {sf.socialLinks.slice(0, 4).map((social, i) => {
                  const Icon = SOCIAL_ICONS[social.key];
                  return (
                    <a
                      key={social.key}
                      {...linkProps(sf, social)}
                      aria-label={social.name}
                      className={`min-h-11 rounded-[var(--sf-btn-radius)] flex items-center justify-center gap-2 text-xs font-bold cursor-pointer ${sfFocus} ${
                        i === 0 ? "flex-[2] bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" : "flex-1 bg-[var(--sf-bg)] text-[var(--sf-text)]"
                      }`}
                    >
                      <Icon size={16} />
                      {i === 0 && <span>{social.name}</span>}
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {sf.user.products.length > 0 && (
          <section className={`${panel} p-4`}>
            <Products
              sf={sf}
              title={gift ? "Hədiyyələr" : "Xidmətlər və məhsullar"}
              titleClass={`text-base font-extrabold ${sfHeading}`}
              search="!bg-[var(--sf-bg)] !border-transparent"
              chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: "rounded-full bg-[var(--sf-bg)] text-[var(--sf-muted)]" }}
              grid="flex flex-col divide-y divide-[var(--sf-border)] @3xl:grid @3xl:grid-cols-2 @3xl:gap-x-6 @3xl:divide-y-0"
              renderCard={(product) => (
                <article key={product.id} className="flex items-center gap-3 py-3 min-w-0">
                  <ProductLink sf={sf} product={product} className="relative block w-16 h-16 shrink-0 overflow-hidden rounded-[14px]">
                    <ProductImage product={product} />
                  </ProductLink>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold leading-snug line-clamp-1">{product.title}</h3>
                    {product.description && <p className="text-xs text-[var(--sf-muted)] line-clamp-1">{product.description}</p>}
                    <span className="text-sm font-black">{price(product)}</span>
                  </div>
                  <AddButton sf={sf} product={product} className="w-10 h-10 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" />
                </article>
              )}
            />
          </section>
        )}

        {sf.socialLinks.length > 0 && (
          <section className={`${panel} overflow-hidden`}>
            <LinkList
              sf={sf}
              className="flex flex-col @3xl:!gap-x-0 @3xl:divide-x @3xl:divide-[var(--sf-border)]"
              render={(social) => {
                const Icon = SOCIAL_ICONS[social.key];
                return (
                  <a
                    key={social.key}
                    {...linkProps(sf, social)}
                    className={`flex items-center gap-3 px-5 min-h-14 border-b border-[var(--sf-border)] last:border-b-0 hover:bg-[var(--sf-bg)] transition-colors cursor-pointer ${sfFocus}`}
                  >
                    <span className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--sf-bg)]">
                      <Icon size={16} />
                    </span>
                    <span className="flex-1 text-sm font-semibold">{social.name}</span>
                    <ArrowUpRight size={16} className="text-[var(--sf-muted)]" />
                  </a>
                );
              }}
            />
          </section>
        )}

        <Empty sf={sf} />
        <MadeWith className="self-center mt-6" />
      </main>
    </div>
  );
}

/* ───────────────────────── Seçilmiş məhsullar slideri ───────────────────────── */

/**
 * Sahibin ulduzla seçdiyi məhsullar; heç biri seçilməyibsə ən yeni məhsul.
 * explicit=false olanda o məhsul aşağıdakı şəbəkədə təkrarlanmasın deyə buraxılır.
 */
function featuredOf(sf: SF): { items: ShopProduct[]; explicit: boolean } {
  const picked = sf.user.products.filter((p) => p.featured);
  if (picked.length > 0) return { items: picked, explicit: true };
  return { items: sf.user.products.slice(0, 1), explicit: false };
}

const AUTOPLAY_MS = 5000;

/** Scroll-snap slider: oxlar, nöqtələr və 5 saniyədən bir avtomatik keçid (üzərinə gələndə dayanır). */
function useSlider(count: number) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (i: number) => {
      const el = trackRef.current;
      if (!el || count === 0) return;
      const next = (i + count) % count;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    },
    [count]
  );

  const onScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    setIndex(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth))));
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const el = trackRef.current;
      if (el && el.clientWidth > 0) go(Math.round(el.scrollLeft / el.clientWidth) + 1);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, go]);

  const hoverProps = {
    onPointerEnter: () => setPaused(true),
    onPointerLeave: () => setPaused(false),
    onFocusCapture: () => setPaused(true),
    onBlurCapture: () => setPaused(false),
  };

  return { trackRef, index: Math.min(index, Math.max(0, count - 1)), go, onScroll, hoverProps };
}

/** Oxlar və nöqtələr üçün: aktiv indeks və keçid funksiyası. */
type SliderNav = { index: number; go: (i: number) => void };

const sliderTrack = "flex overflow-x-auto snap-x snap-mandatory scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function SliderArrows({ slider, count, className }: { slider: SliderNav; count: number; className: string }) {
  if (count < 2) return null;
  const btn = `pointer-events-auto w-10 h-10 rounded-full flex items-center justify-center shadow-md cursor-pointer transition-transform active:scale-90 ${sfFocus} ${className}`;
  return (
    <div className="absolute inset-x-2 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-10">
      <button type="button" onClick={() => slider.go(slider.index - 1)} aria-label="Əvvəlki məhsul" className={btn}>
        <ChevronLeft size={20} />
      </button>
      <button type="button" onClick={() => slider.go(slider.index + 1)} aria-label="Növbəti məhsul" className={btn}>
        <ChevronRight size={20} />
      </button>
    </div>
  );
}

function SliderDots({ slider, count, active, idle, className = "" }: { slider: SliderNav; count: number; active: string; idle: string; className?: string }) {
  if (count < 2) return null;
  return (
    <div className={`flex items-center justify-center gap-1.5 ${className}`}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => slider.go(i)}
          aria-label={`${i + 1}-ci məhsul`}
          aria-current={i === slider.index}
          className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${sfFocus} ${i === slider.index ? `w-6 ${active}` : `w-2 ${idle}`}`}
        />
      ))}
    </div>
  );
}

/* ───────────────────────── 9. Tağ (gül butiki) ───────────────────────── */

const arch = "rounded-t-[999px] rounded-b-[var(--sf-radius)]";

function Arch({ sf }: { sf: SF }) {
  const { items: picks, explicit } = featuredOf(sf);
  const { trackRef, index, go, onScroll, hoverProps } = useSlider(picks.length);
  const nav = { index, go };
  const featured = picks[index];
  const glassCard = "bg-[color-mix(in_srgb,var(--sf-surface)_82%,transparent)] border border-[var(--sf-border)]";
  return (
    <div className="relative flex-1 [background:var(--bio-backdrop)]">
      <CartFab sf={sf} className={`rounded-full ${glassCard} backdrop-blur`} />
      <main className={`${col} px-5 pt-12 pb-28 flex flex-col items-center text-center`}>
        {/* Kompüterdə: solda profil və seçilmiş məhsulun mətni, sağda tağ çərçivəli foto. */}
        <section className="w-full flex flex-col items-center @3xl:grid @3xl:grid-cols-[1fr_minmax(0,400px)] @3xl:items-center @3xl:gap-14 @3xl:text-left @3xl:pt-6">
          <div className="flex flex-col items-center @3xl:items-start">
            <Avatar sf={sf} size={92} className={`${arch} !rounded-b-[46px] ring-1 ring-[var(--sf-border)] ring-offset-4 ring-offset-transparent`} />
            <h1 className={`mt-4 text-[34px] @3xl:text-[52px] leading-[1.05] italic break-words ${sfHeading}`}>{sf.shopTitle}</h1>
            <Handle sf={sf} className="mt-1 text-sm text-[var(--sf-muted)]" />
            <Bio sf={sf} className="mt-3 text-[15px] @3xl:text-base leading-relaxed text-[var(--sf-muted)] max-w-[34ch] @3xl:max-w-[42ch]" />
            <IconRow sf={sf} className="mt-5 justify-center @3xl:justify-start" item={`rounded-full ${glassCard}`} />

            {featured && (
              <div className="hidden @3xl:flex mt-10 pt-8 border-t border-[var(--sf-border)] w-full max-w-[420px] items-end justify-between gap-6">
                <div className="min-w-0">
                  <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--sf-accent)]">
                    Seçilmiş{picks.length > 1 ? ` · ${index + 1}/${picks.length}` : ""}
                  </span>
                  <h2 key={featured.id} className={`mt-2 text-[28px] leading-tight line-clamp-2 ${sfHeading}`}>{featured.title}</h2>
                  <span className="mt-1 block text-lg font-bold text-[var(--sf-accent)]">{price(featured)}</span>
                </div>
                <CartControl sf={sf} product={featured} label="Səbətə" className="!min-h-12 !text-sm !px-6 shrink-0" />
              </div>
            )}
          </div>

          {featured && (
            <div className="mt-10 @3xl:mt-0 w-full max-w-[340px] @3xl:max-w-none" {...hoverProps}>
              {/* Arxadakı nazik xətli ikinci tağ çərçivəyə dərinlik verir. */}
              <div className="relative">
                <span aria-hidden className={`absolute -inset-3 ${arch} border border-[var(--sf-accent)] opacity-40`} />
                <div className={`relative w-full aspect-[4/5] overflow-hidden ${arch} bg-[var(--sf-surface)] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.35)]`}>
                  <div ref={trackRef} onScroll={onScroll} className={`absolute inset-0 ${sliderTrack}`}>
                    {picks.map((product, i) => (
                      <ProductLink key={product.id} sf={sf} product={product} className="relative block w-full h-full shrink-0 snap-center">
                        <ProductImage product={product} priority={i === 0} />
                      </ProductLink>
                    ))}
                  </div>
                  <span className="absolute left-1/2 -translate-x-1/2 top-7 px-3 py-1 rounded-full bg-white/90 text-[#222] text-[10px] font-bold uppercase tracking-[0.2em] pointer-events-none @3xl:hidden">
                    Seçilmiş
                  </span>
                </div>
                <SliderArrows slider={nav} count={picks.length} className="bg-[var(--sf-surface)] text-[var(--sf-text)] -mx-5 @3xl:-mx-6" />
              </div>
              <SliderDots slider={nav} count={picks.length} className="mt-6" active="bg-[var(--sf-accent)]" idle="bg-[var(--sf-border)]" />
              <div className="mt-5 flex flex-col items-center gap-3 @3xl:hidden">
                <div>
                  <h2 className={`text-[22px] leading-tight ${sfHeading}`}>{featured.title}</h2>
                  <span className="text-base font-bold text-[var(--sf-accent)]">{price(featured)}</span>
                </div>
                <CartControl sf={sf} product={featured} label="Səbətə" className="!min-h-11 !text-sm !px-8" />
              </div>
            </div>
          )}
        </section>

        <div className="mt-14 @3xl:mt-20 w-full text-left">
          <Products
            sf={sf}
            skip={explicit ? 0 : 1}
            title="Bütün çiçəklər"
            titleClass={`text-2xl @3xl:text-3xl text-center italic ${sfHeading}`}
            search="!rounded-full !bg-[color-mix(in_srgb,var(--sf-surface)_82%,transparent)]"
            chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: `rounded-full ${glassCard} text-[var(--sf-muted)]` }}
            grid="grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 gap-3 @3xl:gap-5"
            renderCard={(product) => (
              <article key={product.id} className={`${glassCard} rounded-t-[999px] rounded-b-[var(--sf-radius)] p-2 pb-3 flex flex-col gap-3 min-w-0`}>
                <ProductLink sf={sf} product={product} className={`relative block aspect-[4/5] overflow-hidden ${arch} bg-[var(--sf-bg)]`}>
                  <ProductImage product={product} className="transition-transform duration-700 hover:scale-105" />
                </ProductLink>
                <div className="px-1.5 flex items-end justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className={`text-[15px] leading-snug line-clamp-1 ${sfHeading}`}>{product.title}</h3>
                    <span className="text-sm font-bold text-[var(--sf-accent)]">{price(product)}</span>
                  </div>
                  <AddButton sf={sf} product={product} className="w-9 h-9 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" />
                </div>
              </article>
            )}
          />
        </div>

        <div className="mt-12 w-full">
          <LinkList
            sf={sf}
            title="Bizimlə əlaqə"
            titleClass={`text-xl ${sfHeading}`}
            render={(social) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`${glassCard} flex items-center gap-3 min-h-14 px-5 rounded-full text-[15px] font-semibold hover:bg-[var(--sf-surface)] transition-colors cursor-pointer ${sfFocus}`}
                >
                  <Icon size={18} className="text-[var(--sf-accent)]" />
                  <span className="flex-1 text-left">{social.name}</span>
                  <ArrowUpRight size={16} className="text-[var(--sf-muted)]" />
                </a>
              );
            }}
          />
        </div>

        <Empty sf={sf} />
        <MadeWith className="mt-10" />
      </main>
    </div>
  );
}

/* ───────────────────────── 10. Lent (hədiyyə qutusu) ───────────────────────── */

/** Asma qiymət etiketi: sol ucu kəsik, deşikli. */
function PriceTag({ product }: { product: ShopProduct }) {
  return (
    <span className="absolute right-2 top-2 flex items-center gap-1.5 pl-4 pr-2.5 h-7 bg-[var(--sf-accent)] text-[var(--sf-accent-text)] text-xs font-black [clip-path:polygon(10px_0,100%_0,100%_100%,10px_100%,0_50%)]">
      <span className="absolute left-[9px] w-1.5 h-1.5 rounded-full bg-[var(--sf-surface)]" />
      {price(product)}
    </span>
  );
}

function Ribbon({ sf }: { sf: SF }) {
  const box = "rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-[0_20px_50px_-30px_rgba(0,0,0,0.35)]";
  return (
    <div className="relative flex-1 [background:var(--bio-backdrop)]">
      <main className={`${col} px-4 pt-6 pb-28 flex flex-col gap-6`}>
        <header className={`${box} relative overflow-hidden w-full @3xl:max-w-[640px] @3xl:mx-auto`}>
          {/* Qutunun qapağı: çarpaz lent və fiyonk */}
          <div className="relative h-32 bg-[color-mix(in_srgb,var(--sf-accent)_10%,var(--sf-surface))]">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-9 bg-[var(--sf-accent)]" />
            <div className="absolute inset-x-0 bottom-0 h-7 bg-[var(--sf-accent)]" />
            <div className="absolute left-1/2 top-4 -translate-x-1/2 flex items-center">
              <span className="w-10 h-7 rounded-full border-[6px] border-[var(--sf-accent)] bg-[color-mix(in_srgb,var(--sf-accent)_10%,var(--sf-surface))] -rotate-[20deg] translate-x-1" />
              <span className="w-4 h-4 rounded-full bg-[var(--sf-accent)] z-10 ring-2 ring-[color-mix(in_srgb,var(--sf-accent)_10%,var(--sf-surface))]" />
              <span className="w-10 h-7 rounded-full border-[6px] border-[var(--sf-accent)] bg-[color-mix(in_srgb,var(--sf-accent)_10%,var(--sf-surface))] rotate-[20deg] -translate-x-1" />
            </div>
          </div>
          <CartFab sf={sf} className="rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)]" />
          <div className="relative -mt-11 px-6 pb-6 flex flex-col items-center text-center">
            <Avatar sf={sf} size={84} className="rounded-full ring-4 ring-[var(--sf-surface)]" />
            <h1 className={`mt-3 text-[28px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
            <Handle sf={sf} className="text-sm text-[var(--sf-muted)]" />
            <Bio sf={sf} className="mt-2 text-sm leading-relaxed text-[var(--sf-muted)] max-w-[34ch]" />
            <IconRow sf={sf} className="mt-4 justify-center" item="rounded-full bg-[color-mix(in_srgb,var(--sf-accent)_12%,var(--sf-surface))] text-[var(--sf-accent)]" />
          </div>
        </header>

        <Products
          sf={sf}
          title={
            <span className="flex items-center gap-3">
              <span className="h-px flex-1 bg-[var(--sf-border)]" />
              Hədiyyələr
              <span className="h-px flex-1 bg-[var(--sf-border)]" />
            </span>
          }
          titleClass={`text-lg font-extrabold text-center ${sfHeading}`}
          chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: "rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-muted)]" }}
          renderCard={(product) => (
            <article key={product.id} className={`${box} p-2 flex flex-col min-w-0`}>
              <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-6px)]">
                <ProductImage product={product} />
                <PriceTag product={product} />
              </ProductLink>
              <div className="px-1 pt-2.5 pb-0.5 flex flex-col gap-2">
                <h3 className="text-[13px] font-bold leading-snug line-clamp-2 min-h-[2.4em]">{product.title}</h3>
                <CartControl sf={sf} product={product} label="Hədiyyə et" className="!min-h-10 !text-xs" />
              </div>
            </article>
          )}
        />

        <LinkList
          sf={sf}
          render={(social) => {
            const Icon = SOCIAL_ICONS[social.key];
            return (
              <a
                key={social.key}
                {...linkProps(sf, social)}
                className={`${box} flex items-center gap-3 min-h-14 px-4 text-[15px] font-bold rounded-[var(--sf-btn-radius)] transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer ${sfFocus}`}
              >
                <span className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--sf-accent)] text-[var(--sf-accent-text)]">
                  <Icon size={16} />
                </span>
                <span className="flex-1">{social.name}</span>
                <ArrowUpRight size={18} className="text-[var(--sf-muted)]" />
              </a>
            );
          }}
        />

        <Empty sf={sf} />
        <MadeWith className="self-center mt-4" />
      </main>
    </div>
  );
}

/* ───────────────────────── 11. Vitrin (mağaza önə) ───────────────────────── */

function Showcase({ sf }: { sf: SF }) {
  const { items: picks } = featuredOf(sf);
  const { trackRef, index, go, onScroll, hoverProps } = useSlider(picks.length);
  const nav = { index, go };
  const featured = picks[0];
  return (
    <div className="relative flex-1 [background:var(--bio-backdrop)]">
      <header className="sticky top-0 z-20 border-b border-[var(--sf-border)] bg-[color-mix(in_srgb,var(--sf-bg)_88%,transparent)] backdrop-blur-md">
        <div className={`${col} px-4 h-16 flex items-center gap-3`}>
          <Avatar sf={sf} size={38} className="rounded-full" />
          <p className={`flex-1 min-w-0 text-[17px] font-bold truncate ${sfHeading}`}>{sf.shopTitle}</p>
          {sf.user.products.length > 0 && (
            <button
              onClick={() => sf.setIsCartOpen(true)}
              aria-label={`Səbət, ${sf.totalItemsCount} məhsul`}
              className={`relative w-11 h-11 rounded-full flex items-center justify-center bg-[var(--sf-surface)] border border-[var(--sf-border)] cursor-pointer ${sfFocus}`}
            >
              <ShoppingBag size={18} strokeWidth={1.75} />
              <CartCount sf={sf} />
            </button>
          )}
        </div>
      </header>

      <main className={`${col} px-4 pt-4 pb-28 flex flex-col gap-8`}>
        {featured && (
          <section className="relative" {...hoverProps} aria-roledescription="carousel" aria-label="Həftənin seçimi">
            <div ref={trackRef} onScroll={onScroll} className={`${sliderTrack} rounded-[var(--sf-radius)]`}>
              {picks.map((product, i) => (
                <div
                  key={product.id}
                  className="relative w-full shrink-0 snap-center overflow-hidden rounded-[var(--sf-radius)] min-h-[300px] flex items-end @3xl:grid @3xl:items-stretch @3xl:grid-cols-[1fr_minmax(0,420px)] @3xl:min-h-0 @3xl:bg-[var(--sf-surface)] @3xl:border @3xl:border-[var(--sf-border)]"
                >
                  {/* Telefonda foto bütün bloku örtür; kompüterdə sağda 4:5 ölçüdə durur ki, kəsilməsin. */}
                  <ProductLink sf={sf} product={product} className="absolute inset-0 @3xl:relative @3xl:order-2 @3xl:aspect-[4/5] block overflow-hidden">
                    <SfImage src={product.imageUrl} width={1200} priority={i === 0} sizes="(max-width: 768px) 100vw, 420px" className="object-cover transition-transform duration-700 hover:scale-105" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none @3xl:hidden" />
                  </ProductLink>
                  <div className="relative p-5 pb-9 @3xl:p-12 w-full text-white @3xl:text-[var(--sf-text)] flex items-end justify-between gap-3 @3xl:flex-col @3xl:items-start @3xl:justify-center @3xl:gap-6 pointer-events-none @3xl:pointer-events-auto">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75 @3xl:text-[var(--sf-accent)]">
                        Həftənin seçimi{picks.length > 1 ? ` · ${i + 1}/${picks.length}` : ""}
                      </span>
                      <h2 className={`mt-1 @3xl:mt-3 text-[26px] @3xl:text-[44px] leading-tight font-bold ${sfHeading}`}>{product.title}</h2>
                      {product.description && (
                        <p className="hidden @3xl:block mt-3 text-[15px] leading-relaxed text-[var(--sf-muted)] max-w-[40ch] line-clamp-3">{product.description}</p>
                      )}
                      <span className="block @3xl:mt-4 text-base @3xl:text-2xl font-bold">{price(product)}</span>
                    </div>
                    <button
                      onClick={() => sf.addToCart(product)}
                      className={`pointer-events-auto shrink-0 min-h-11 @3xl:min-h-12 px-5 @3xl:px-7 rounded-[var(--sf-btn-radius)] bg-white text-[#111] @3xl:bg-[var(--sf-accent)] @3xl:text-[var(--sf-accent-text)] text-sm font-bold flex items-center gap-1.5 cursor-pointer active:scale-95 ${sfFocus}`}
                    >
                      <Plus size={15} strokeWidth={2.5} /> {sf.cart[product.id] ? `Səbətdə · ${sf.cart[product.id].quantity}` : "Səbətə"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <SliderArrows slider={nav} count={picks.length} className="bg-white/90 text-[#111] hidden @3xl:flex" />
            <SliderDots
              slider={nav}
              count={picks.length}
              className="absolute bottom-3 inset-x-0 @3xl:inset-x-auto @3xl:left-12 @3xl:bottom-6"
              active="bg-white @3xl:bg-[var(--sf-accent)]"
              idle="bg-white/50 @3xl:bg-[var(--sf-border)]"
            />
          </section>
        )}

        <Products
          sf={sf}
          title="Mağaza"
          titleClass={`text-2xl font-bold ${sfHeading}`}
          chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: "rounded-full bg-[var(--sf-surface)] border border-[var(--sf-border)] text-[var(--sf-muted)]" }}
          grid="grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 gap-x-3 gap-y-6"
          renderCard={(product) => (
            <article key={product.id} className="flex flex-col gap-2.5 min-w-0">
              <ProductLink sf={sf} product={product} className="relative block aspect-[4/5] overflow-hidden rounded-[var(--sf-radius)] bg-[var(--sf-surface)]">
                <ProductImage product={product} className="transition-transform duration-700 hover:scale-105" />
              </ProductLink>
              <div className="flex items-start justify-between gap-2 px-0.5">
                <div className="min-w-0">
                  <h3 className="text-[13px] font-semibold leading-snug line-clamp-2">{product.title}</h3>
                  <span className="text-sm font-bold">{price(product)}</span>
                </div>
                <AddButton sf={sf} product={product} className="w-9 h-9 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" />
              </div>
            </article>
          )}
        />

        <section className="rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)] p-5 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Avatar sf={sf} size={52} className="rounded-full" />
            <div className="min-w-0">
              <h2 className={`text-lg font-bold leading-tight ${sfHeading}`}>{sf.shopTitle}</h2>
              <Handle sf={sf} className="text-xs text-[var(--sf-muted)]" />
            </div>
          </div>
          <Bio sf={sf} className="text-sm leading-relaxed text-[var(--sf-muted)]" />
          <LinkList
            sf={sf}
            className="flex flex-col gap-2"
            render={(social, i) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`flex items-center gap-3 min-h-12 px-4 rounded-[var(--sf-btn-radius)] text-sm font-semibold cursor-pointer ${sfFocus} ${
                    i === 0 ? "bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" : "bg-[var(--sf-bg)]"
                  }`}
                >
                  <Icon size={16} />
                  <span className="flex-1">{social.name}</span>
                  <ArrowUpRight size={16} className="opacity-60" />
                </a>
              );
            }}
          />
        </section>

        <Empty sf={sf} />
        <MadeWith className="self-center" />
      </main>
    </div>
  );
}

/* ───────────────────────── 12. Rəflər (kateqoriya karuseli) ───────────────────────── */

function Carousel({ sf }: { sf: SF }) {
  const card = "rounded-[var(--sf-radius)] bg-[var(--sf-surface)] border border-[var(--sf-border)] shadow-[0_12px_30px_-22px_rgba(0,0,0,0.35)]";
  // Hər kateqoriya bir rəfdir; kateqoriyasız məhsullar sonda "Digər" rəfindədir.
  const uncategorized = sf.user.products.filter((p) => !p.category);
  const shelves =
    sf.categories.length > 0
      ? [
          ...sf.categories.map((cat) => ({ id: cat.id, name: cat.name, items: sf.user.products.filter((p) => p.categoryId === cat.id) })),
          { id: "other", name: "Digər", items: uncategorized },
        ]
      : [{ id: "all", name: "Məhsullar", items: sf.user.products }];

  const shelfCard = (product: ShopProduct, size: string) => (
    <article key={product.id} className={`${card} ${size} p-2 flex flex-col min-w-0`}>
      <ProductLink sf={sf} product={product} className="relative block aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-6px)]">
        <ProductImage product={product} />
      </ProductLink>
      <div className="px-1 pt-2.5 flex flex-col gap-2 flex-1">
        <h3 className="text-[13px] font-bold leading-snug line-clamp-2 min-h-[2.4em]">{product.title}</h3>
        <div className="flex items-center justify-between gap-2 mt-auto">
          <span className="text-sm font-black text-[var(--sf-accent)]">{price(product)}</span>
          <AddButton sf={sf} product={product} className="w-9 h-9 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]" />
        </div>
      </div>
    </article>
  );

  return (
    <div className="relative flex-1 [background:var(--bio-backdrop)]">
      <CartFab sf={sf} className={`rounded-full ${card}`} />
      <main className={`${col} pt-10 pb-28 flex flex-col gap-8`}>
        <header className="px-5 flex items-center gap-4">
          <Avatar sf={sf} size={76} className="rounded-[26px] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.4)]" />
          <div className="min-w-0 pr-12">
            <h1 className={`text-[26px] font-extrabold leading-tight break-words ${sfHeading}`}>{sf.shopTitle}</h1>
            <Handle sf={sf} className="text-sm text-[var(--sf-muted)]" />
          </div>
        </header>
        <div className="px-5 -mt-4 flex flex-col gap-4">
          <Bio sf={sf} className="text-[15px] leading-relaxed text-[var(--sf-muted)]" />
          <IconRow sf={sf} item={`rounded-full ${card}`} />
        </div>

        {sf.user.products.length > 0 && (
          <section id="mehsullar" aria-label="Məhsullar" className="scroll-mt-6 flex flex-col gap-6">
            <div className="px-5 sticky top-0 z-10 py-3 -my-3 bg-[color-mix(in_srgb,var(--sf-bg)_88%,transparent)] backdrop-blur-md">
              <Filters
                sf={sf}
                search="shadow-[0_12px_30px_-22px_rgba(0,0,0,0.35)]"
                chips={{ active: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)]", idle: `rounded-full ${card} text-[var(--sf-muted)]` }}
              />
            </div>

            {sf.isFiltering ? (
              // Kateqoriya seçiləndə rəf əvəzinə həmin kateqoriyanın tam şəbəkəsi göstərilir.
              <div className="px-5 flex flex-col gap-3">
                <div className="flex items-baseline justify-between">
                  <h2 className={`text-xl font-extrabold ${sfHeading}`}>
                    {sf.categories.find((c) => c.id === sf.activeCategoryId)?.name ?? "Axtarış nəticəsi"}
                  </h2>
                  <span className="text-xs font-bold text-[var(--sf-muted)]">{sf.filteredProducts.length} məhsul</span>
                </div>
                {sf.filteredProducts.length > 0 ? (
                  <div className="grid grid-cols-2 @3xl:grid-cols-3 @5xl:grid-cols-4 gap-3">{sf.filteredProducts.map((product) => shelfCard(product, "w-full"))}</div>
                ) : (
                  <NoResults sf={sf} />
                )}
              </div>
            ) : (
              shelves.map((shelf) =>
                shelf.items.length === 0 ? null : (
                  <div key={shelf.id} className="flex flex-col gap-3">
                    <div className="px-5 flex items-baseline justify-between">
                      <h2 className={`text-xl font-extrabold ${sfHeading}`}>{shelf.name}</h2>
                      {shelf.id !== "all" && shelf.id !== "other" ? (
                        <button
                          onClick={() => sf.setActiveCategoryId(shelf.id)}
                          className={`text-xs font-bold text-[var(--sf-accent)] cursor-pointer ${sfFocus}`}
                        >
                          Hamısı ({shelf.items.length}) →
                        </button>
                      ) : (
                        <span className="text-xs font-bold text-[var(--sf-muted)]">{shelf.items.length} məhsul</span>
                      )}
                    </div>
                    <div className="flex gap-3 overflow-x-auto px-5 pb-2 snap-x snap-mandatory [scrollbar-width:none]">
                      {shelf.items.map((product) => shelfCard(product, "snap-start shrink-0 w-[164px] @3xl:w-[210px]"))}
                    </div>
                  </div>
                )
              )
            )}
          </section>
        )}

        <div className="px-5">
          <LinkList
            sf={sf}
            title="Əlaqə"
            titleClass={`text-xl font-extrabold ${sfHeading}`}
            render={(social) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  {...linkProps(sf, social)}
                  className={`${card} flex items-center gap-3 min-h-14 px-4 rounded-[var(--sf-btn-radius)] text-[15px] font-bold transition-transform duration-300 hover:-translate-y-0.5 cursor-pointer ${sfFocus}`}
                >
                  <span className="w-9 h-9 rounded-full flex items-center justify-center bg-[color-mix(in_srgb,var(--sf-accent)_14%,var(--sf-surface))] text-[var(--sf-accent)]">
                    <Icon size={16} />
                  </span>
                  <span className="flex-1">{social.name}</span>
                  <ArrowUpRight size={18} className="text-[var(--sf-muted)]" />
                </a>
              );
            }}
          />
        </div>

        <div className="px-5 flex justify-center">
          <Empty sf={sf} />
          <MadeWith />
        </div>
      </main>
    </div>
  );
}

const VARIANTS: Record<ProVariant, (props: { sf: SF }) => ReactNode> = {
  editorial: Editorial,
  cover: Cover,
  bento: Bento,
  glass: Glass,
  noir: Noir,
  pastel: Pastel,
  poster: Poster,
  card: BusinessCard,
  arch: Arch,
  ribbon: Ribbon,
  showcase: Showcase,
  carousel: Carousel,
};

/** Hər variantın aşağıdakı səbət panelinin görünüşü. */
const CART_BAR: Record<ProVariant, string> = {
  editorial: "rounded-none bg-[var(--sf-accent)] text-[var(--sf-accent-text)]",
  cover: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  bento: "rounded-[20px] bg-[var(--sf-text)] text-[var(--sf-bg)] shadow-xl",
  glass: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-2xl",
  noir: "rounded-none bg-[var(--sf-accent)] text-[var(--sf-accent-text)] uppercase tracking-wider",
  pastel: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  poster: "rounded-[14px] bg-[#111] text-white border-[2.5px] border-[var(--sf-border)] shadow-[4px_4px_0_var(--sf-border)]",
  card: "rounded-[16px] bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  arch: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  ribbon: "rounded-[var(--sf-btn-radius)] bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  showcase: "rounded-[var(--sf-btn-radius)] bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
  carousel: "rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-xl",
};

/**
 * Peşəkar link-in-bio şablonu: template.pro.variant kompozisiyanı seçir.
 * Genişlik ekrana yox, konteynerə görə hesablanır (@container): telefon enindəki önbaxışlar
 * mobil, kompüterdəki səhifə isə geniş görünür. Səbət paneli "fixed" olduğu üçün konteynerdən kənardadır.
 */
export default function ProLayout({ sf, template }: LayoutProps) {
  const variant = template?.pro?.variant ?? "editorial";
  const Variant = VARIANTS[variant];
  return (
    <GiftCollectionContext.Provider value={template?.pro?.collection === "gift"}>
      <div className="@container flex-1 flex flex-col">
        {!COVER_VARIANTS.has(variant) && <ShopCover sf={sf} />}
        <Variant sf={sf} />
      </div>
      <CartBar sf={sf} className={CART_BAR[variant]} />
    </GiftCollectionContext.Provider>
  );
}
