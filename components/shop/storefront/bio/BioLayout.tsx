"use client";

import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Minus, Plus, ShoppingBag } from "lucide-react";
import { themeIcon } from "@/data/bioThemes";
import type { ShopProduct } from "@/types";
import {
  BannerSlider,
  LayoutProps,
  LoadMore,
  ProductImage,
  ProductLink,
  SOCIAL_ICONS,
  sfFocus,
  sfHeading,
  useProductChunk,
} from "../parts";
import BioAvatar from "./BioAvatar";
import BioBackdrop from "./BioBackdrop";

const ease = "ease-[cubic-bezier(0.22,1,0.36,1)]";
const glass =
  "bg-[var(--sf-surface)] border border-[var(--sf-border)] backdrop-blur-md shadow-[0_12px_32px_-16px_var(--bio-glow)]";
const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

/** Link-in-bio teması: mərkəzdə profil, şüşə link düymələri, altda səbətli mini vitrin. */
export default function BioLayout({ sf, template }: LayoutProps) {
  const motif = template?.bio;
  const chunk = useProductChunk(sf, 12);
  if (!motif) return null;

  const { user } = sf;
  const hasProducts = user.products.length > 0;
  const linkCount = sf.socialLinks.length;

  return (
    <div className="relative isolate flex-1 [--bio-scale:0.78] sm:[--bio-scale:1]">
      <BioBackdrop motif={motif} fixed />

      <main className="relative z-10 mx-auto w-full max-w-[480px] px-5 pt-14 pb-32 flex flex-col items-center text-center">
        {hasProducts && (
          <button
            onClick={() => sf.setIsCartOpen(true)}
            aria-label={`Səbət, ${sf.totalItemsCount} məhsul`}
            className={`absolute right-5 top-5 w-11 h-11 rounded-full flex items-center justify-center ${glass} transition-transform duration-500 ${ease} hover:scale-105 active:scale-95 cursor-pointer ${sfFocus}`}
          >
            <ShoppingBag size={18} strokeWidth={1.75} />
            {sf.totalItemsCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-text)] text-[10px] font-black flex items-center justify-center">
                {sf.totalItemsCount}
              </span>
            )}
          </button>
        )}

        {/* Mağazanın bannerləri profilin üstündə üz şəkli kimi; nümunədə temanın öz görünüşü qalır. */}
        {!sf.isDemo && user.banners.length > 0 && (
          <div className="bio-in w-full mb-6" style={stagger(0)}>
            <BannerSlider banners={user.banners} alt={sf.shopTitle} className="aspect-[16/9] shadow-lg" />
          </div>
        )}

        <div className="bio-in" style={stagger(0)}>
          <BioAvatar src={user.image} sticker={motif.avatar} alt={sf.shopTitle} size={108} />
        </div>

        <h1
          className={`bio-in mt-5 text-[26px] font-black leading-tight flex items-center justify-center gap-2 break-words max-w-full ${sfHeading}`}
          style={stagger(1)}
        >
          <span className="min-w-0">{sf.shopTitle}</span>
          <Image src={themeIcon(motif.badge)} alt="" width={26} height={26} priority className="shrink-0" />
        </h1>
        {user.username && !sf.isDemo && (
          <p className="bio-in mt-1 text-sm font-semibold text-[var(--sf-muted)]" style={stagger(2)}>
            @{user.username}
          </p>
        )}
        {user.bio && (
          <p
            className="bio-in mt-3 text-[15px] leading-relaxed max-w-[36ch] whitespace-pre-line break-words opacity-90"
            style={stagger(2)}
          >
            {user.bio}
          </p>
        )}

        {linkCount > 0 && (
          <nav aria-label="Linklər" className="mt-8 w-full flex flex-col gap-3">
            {sf.socialLinks.map((social, i) => {
              const Icon = SOCIAL_ICONS[social.key];
              return (
                <a
                  key={social.key}
                  href={sf.isDemo ? undefined : social.url}
                  onClick={() => sf.trackClick(social.key === "whatsapp" ? "whatsapp_click" : "social_click")}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={stagger(i + 3)}
                  className={`bio-link bio-in group flex items-center gap-3 w-full min-h-[58px] p-2 rounded-[var(--sf-btn-radius)] ${glass} transition-transform duration-500 ${ease} hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${sfFocus}`}
                >
                  <span className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center bg-[var(--sf-accent)] text-[var(--sf-accent-text)]">
                    <Icon size={17} />
                  </span>
                  <span className="flex-1 min-w-0 text-[15px] font-bold truncate">{social.name}</span>
                  <span
                    className={`w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-[var(--sf-muted)] group-hover:text-[var(--sf-text)] transition-transform duration-500 ${ease} group-hover:translate-x-0.5 group-hover:-translate-y-0.5`}
                  >
                    <ArrowUpRight size={18} strokeWidth={1.75} />
                  </span>
                </a>
              );
            })}
          </nav>
        )}

        {hasProducts && (
          <section id="mehsullar" aria-label="Məhsullar" className="scroll-mt-6 mt-12 w-full flex flex-col gap-4">
            <div className="bio-in flex items-center justify-between gap-3" style={stagger(linkCount + 3)}>
              <h2 className={`text-lg font-extrabold ${sfHeading}`}>Mağaza</h2>
              <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${glass}`}>
                {user.products.length} məhsul
              </span>
            </div>

            {sf.categories.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-5 px-5 [scrollbar-width:none]">
                {[{ id: null as string | null, name: "Hamısı" }, ...sf.categories].map((cat) => {
                  const active = sf.activeCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id ?? "all"}
                      onClick={() => sf.setActiveCategoryId(cat.id)}
                      aria-pressed={active}
                      className={`shrink-0 min-h-10 px-4 rounded-full text-xs font-bold transition-colors duration-300 cursor-pointer ${sfFocus} ${
                        active
                          ? "bg-[var(--sf-accent)] text-[var(--sf-accent-text)]"
                          : `${glass} text-[var(--sf-muted)] hover:text-[var(--sf-text)]`
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-left">
              {chunk.items.map((product, i) => (
                <BioProductCard key={product.id} sf={sf} product={product} index={i} />
              ))}
            </div>
            <LoadMore chunk={chunk} />
          </section>
        )}

        {linkCount === 0 && !hasProducts && (
          <p className="mt-10 text-sm text-[var(--sf-muted)]">Linklər tezliklə əlavə olunacaq.</p>
        )}

        <Link
          href="/"
          className={`mt-14 inline-flex items-center gap-2 px-4 min-h-10 rounded-full text-xs font-bold ${glass} transition-transform duration-500 ${ease} hover:-translate-y-0.5 ${sfFocus}`}
        >
          <Image src="/favicon.png" alt="" width={16} height={16} />
          Belink ilə hazırlanıb
        </Link>
      </main>

      {sf.totalItemsCount > 0 && (
        <div className="fixed inset-x-0 bottom-5 z-20 flex justify-center px-5 pointer-events-none">
          <button
            onClick={() => sf.setIsCartOpen(true)}
            className={`bio-in pointer-events-auto w-full max-w-[440px] min-h-14 pl-5 pr-2 rounded-full flex items-center justify-between gap-3 bg-[var(--sf-accent)] text-[var(--sf-accent-text)] shadow-[0_18px_40px_-14px_var(--bio-glow)] transition-transform duration-500 ${ease} hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${sfFocus}`}
          >
            <span className="flex items-center gap-2 text-sm font-bold">
              <ShoppingBag size={18} strokeWidth={1.75} /> Səbət · {sf.totalItemsCount}
            </span>
            <span className="px-4 min-h-10 rounded-full flex items-center bg-black/15 text-sm font-black">
              {sf.totalPrice.toFixed(2)} AZN
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function BioProductCard({ sf, product, index }: LayoutProps & { product: ShopProduct; index: number }) {
  const inCart = sf.cart[product.id];

  return (
    <article
      className="bio-in group flex flex-col p-1.5 rounded-[var(--sf-radius)] border border-[var(--sf-border)] bg-[color-mix(in_srgb,var(--sf-bg)_78%,transparent)] min-w-0"
      style={stagger(index % 6)}
    >
      <ProductLink
        sf={sf}
        product={product}
        className="relative block w-full aspect-square overflow-hidden rounded-[calc(var(--sf-radius)-6px)] bg-[var(--sf-surface)]"
      >
        <ProductImage product={product} className={`transition-transform duration-700 ${ease} group-hover:scale-105`} />
      </ProductLink>
      <div className="px-1.5 pt-2.5 pb-1 flex flex-col gap-2 min-w-0">
        <div className="min-w-0">
          <h3 className="text-[13px] font-bold leading-snug line-clamp-2 break-words">{product.title}</h3>
          <span className="text-sm font-black text-[var(--sf-accent)]">{product.price} AZN</span>
        </div>
        {inCart ? (
          <div className="flex items-center justify-between min-h-10 rounded-full border border-[var(--sf-accent)]">
            <button
              onClick={() => sf.updateQuantity(product.id, -1)}
              aria-label="Azalt"
              className={`w-10 h-10 flex items-center justify-center text-[var(--sf-accent)] cursor-pointer ${sfFocus}`}
            >
              <Minus size={15} />
            </button>
            <span className="text-sm font-bold">{inCart.quantity}</span>
            <button
              onClick={() => sf.updateQuantity(product.id, 1)}
              aria-label="Artır"
              className={`w-10 h-10 flex items-center justify-center text-[var(--sf-accent)] cursor-pointer ${sfFocus}`}
            >
              <Plus size={15} />
            </button>
          </div>
        ) : (
          <button
            onClick={() => sf.addToCart(product)}
            className={`min-h-10 rounded-full flex items-center justify-center gap-1.5 text-xs font-bold bg-[var(--sf-accent)] text-[var(--sf-accent-text)] transition-transform duration-300 ${ease} active:scale-95 cursor-pointer ${sfFocus}`}
          >
            <Plus size={14} strokeWidth={2.5} /> Səbətə at
          </button>
        )}
      </div>
    </article>
  );
}
