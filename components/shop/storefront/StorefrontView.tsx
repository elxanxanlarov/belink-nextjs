"use client";

import React, { useState } from "react";
import Link from "next/link";
import { getShopPalette } from "@/data/shopTemplates";
import type { ShopLayout, ShopPageData, ShopProduct, ShopTemplate } from "@/types";
import { CartModal, LayoutProps, storefrontThemeStyle } from "./parts";
import { useStorefront } from "./useStorefront";
import BoutiqueLayout from "./BoutiqueLayout";
import ShowcaseLayout from "./ShowcaseLayout";
import CatalogLayout from "./CatalogLayout";
import BentoLayout from "./BentoLayout";
import ClassicPlusLayout from "./ClassicPlusLayout";
import MenuLayout from "./MenuLayout";
import MarketLayout from "./MarketLayout";
import BioLayout from "./bio/BioLayout";
import ProLayout from "./pro/ProLayout";

const LAYOUTS: Record<Exclude<ShopLayout, "classic">, React.ComponentType<LayoutProps>> = {
  boutique: BoutiqueLayout,
  showcase: ShowcaseLayout,
  catalog: CatalogLayout,
  bento: BentoLayout,
  classicPlus: ClassicPlusLayout,
  menu: MenuLayout,
  market: MarketLayout,
  bio: BioLayout,
  pro: ProLayout,
};

export interface StorefrontViewProps {
  user: ShopPageData;
  template: ShopTemplate;
  paletteId?: string | null;
  /** live: mağazanın öz səhifəsi; preview: sahibin öz məhsulları ilə önbaxış; demo: nümunə mağaza. */
  mode?: "live" | "preview" | "demo";
}

export default function StorefrontView({ user, template, paletteId, mode = "live" }: StorefrontViewProps) {
  const [activePaletteId, setActivePaletteId] = useState(paletteId);
  const palette = getShopPalette(template, activePaletteId);
  // Nümunə mağazada məhsul səhifəsi şablon səhifəsinin altındadır və seçilmiş rəng ora da ötürülür.
  const demoProductHref = (product: ShopProduct) => `/templates/${template.id}/${product.id}?palette=${palette.id}`;
  const sf = useStorefront(
    user,
    mode === "demo",
    mode === "demo" ? demoProductHref : undefined,
    mode === "live" ? user.id : null
  );

  const Layout = LAYOUTS[template.layout as Exclude<ShopLayout, "classic">] ?? BoutiqueLayout;

  return (
    <div style={storefrontThemeStyle(template, palette)} className="min-h-screen flex flex-col bg-[var(--sf-bg)] text-[var(--sf-text)]">
      {mode !== "live" && (
        <div className="relative z-20 bg-gray-900 text-white text-xs font-semibold px-4 py-2 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
          <span>
            {mode === "demo" ? "Nümunə mağaza" : "Önbaxış"}: “{template.name}” şablonu
          </span>

          <div className="flex items-center gap-2" role="group" aria-label="Rəng palitrası">
            {template.palettes.map((p) => (
              <button
                key={p.id}
                onClick={() => setActivePaletteId(p.id)}
                aria-pressed={p.id === palette.id}
                aria-label={`${p.name} rəngi`}
                title={p.name}
                className={`w-7 h-7 rounded-full border-2 cursor-pointer transition-transform duration-200 hover:scale-110 ${
                  p.id === palette.id ? "border-white" : "border-white/25"
                }`}
                style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.bg} 50%)` }}
              />
            ))}
          </div>

          <Link href={mode === "demo" ? "/templates" : `/${user.username}`} className="underline underline-offset-2">
            {mode === "demo" ? "Bütün şablonlar" : "Cari görünüşə qayıt"}
          </Link>
        </div>
      )}

      <Layout sf={sf} template={template} />
      <CartModal sf={sf} />
    </div>
  );
}
