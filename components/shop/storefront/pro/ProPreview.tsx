"use client";

import { useEffect, useRef, useState } from "react";
import type { ShopPageData, ShopPalette, ShopTemplate } from "@/types";
import { storefrontThemeStyle } from "../parts";
import { PreviewImageContext } from "../previewContext";
import { useStorefront } from "../useStorefront";
import ProLayout from "./ProLayout";

const SCREEN_W = 390;

interface ProPreviewProps {
  template: ShopTemplate;
  palette: ShopPalette;
  profile: ShopPageData;
  className?: string;
  /** false: çağıran tərəf (məs. qalereya kartı) nə vaxt render ediləcəyini özü idarə edir. */
  lazy?: boolean;
}

/**
 * Qalereya kartı: əsl səhifəni 390px telefon enində çəkib kartın ölçüsünə kiçildir.
 * Kart ekrana yaxınlaşana qədər içi render olunmur, beləliklə görünməyən şəkillər yüklənmir.
 */
export default function ProPreview({ template, palette, profile, className = "relative", lazy = true }: ProPreviewProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [near, setNear] = useState(!lazy);
  const sf = useStorefront(profile, true);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const resize = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / SCREEN_W));
    resize.observe(box);
    if (!lazy) return () => resize.disconnect();
    // Bir dəfə göründükdən sonra yaddaşda qalır: geri sürüşdürəndə yenidən yüklənmir.
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        seen.disconnect();
      },
      { rootMargin: "300px" }
    );
    seen.observe(box);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, [lazy]);

  return (
    <div ref={boxRef} className={`overflow-hidden ${className}`} style={{ background: palette.bg }} aria-hidden="true">
      {scale > 0 && near ? (
        <PreviewImageContext.Provider value>
          <div
            inert
            style={{ ...storefrontThemeStyle(template, palette), width: SCREEN_W, transform: `scale(${scale})` }}
            className="origin-top-left pointer-events-none select-none min-h-[1200px] flex flex-col bg-[var(--sf-bg)] text-[var(--sf-text)]"
          >
            <ProLayout sf={sf} template={template} />
          </div>
        </PreviewImageContext.Provider>
      ) : (
        <div className="absolute inset-0 animate-pulse" style={{ background: palette.surface }} />
      )}
    </div>
  );
}
