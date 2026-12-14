"use client";

import React, { useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, Lock, X } from "lucide-react";
import { getShopPalette } from "@/data/shopTemplates";
import type { ShopTemplate } from "@/types/shop";

interface TemplateDetailModalProps {
  template: ShopTemplate;
  initialPaletteId: string;
  /** Müştərinin mağaza adı: önbaxış onun öz məhsulları və loqosu ilə açılır. */
  username: string | null | undefined;
  isActive: boolean;
  activePaletteId: string;
  isLocked: boolean;
  saving: boolean;
  onPaletteChange: (paletteId: string) => void;
  onApply: (paletteId: string) => void;
  onGetPlan: () => void;
  onClose: () => void;
}

/** Şablonun detalları: müştərinin öz mağazası bu şablonda canlı göstərilir, buradan tətbiq edilir və ya paket alınır. */
export const TemplateDetailModal: React.FC<TemplateDetailModalProps> = ({
  template,
  initialPaletteId,
  username,
  isActive,
  activePaletteId,
  isLocked,
  saving,
  onPaletteChange,
  onApply,
  onGetPlan,
  onClose,
}) => {
  const [paletteId, setPaletteId] = useState(initialPaletteId);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const palette = getShopPalette(template, paletteId);
  const isCurrentDesign = isActive && palette.id === activePaletteId;
  const src = username
    ? `/${username}?template=${template.id}&palette=${palette.id}`
    : `/templates/${template.id}?palette=${palette.id}`;
  const loaded = loadedSrc === src;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const pickPalette = (id: string) => {
    setPaletteId(id);
    onPaletteChange(id);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-detail-title"
        className="relative w-full sm:max-w-4xl h-[94dvh] sm:h-[88vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row"
      >
        {/* Canlı önbaxış */}
        <div className="relative flex-1 min-h-0 bg-gray-100 md:p-5 flex justify-center">
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Loader2 size={26} className="animate-spin text-[#1a7a4a]" />
            </div>
          )}
          <iframe
            key={src}
            src={src}
            title={`${template.name} önbaxışı`}
            onLoad={() => setLoadedSrc(src)}
            className={`w-full md:w-[390px] h-full bg-white md:rounded-2xl md:border md:border-gray-200 transition-opacity ${
              loaded ? "opacity-100" : "opacity-0"
            }`}
          />
          <button
            onClick={onClose}
            aria-label="Bağla"
            className="absolute top-3 right-3 md:hidden w-10 h-10 rounded-full bg-white/95 shadow-md text-gray-700 flex items-center justify-center cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Detallar */}
        <div className="shrink-0 md:w-80 border-t md:border-t-0 md:border-l border-gray-100 p-4 sm:p-6 flex flex-col gap-3 sm:gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 id="template-detail-title" className="text-lg sm:text-xl font-black text-gray-900">
                {template.name}
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 mt-1 leading-relaxed line-clamp-2 md:line-clamp-none">
                {template.description}
              </p>
            </div>
            <button
              onClick={onClose}
              aria-label="Bağla"
              className="hidden md:flex p-2 -m-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {template.palettes.length > 1 && (
            <div>
              <p className="text-xs font-semibold text-gray-500 mb-2">Rəng: {palette.name}</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`${template.name} rəngləri`}>
                {template.palettes.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => pickPalette(p.id)}
                    aria-pressed={p.id === palette.id}
                    aria-label={p.name}
                    title={p.name}
                    className={`w-8 h-8 rounded-full border-2 cursor-pointer transition-transform hover:scale-110 ${
                      p.id === palette.id ? "border-[#1a7a4a]" : "border-white ring-1 ring-gray-200"
                    }`}
                    style={{ background: `linear-gradient(135deg, ${p.accent} 50%, ${p.bg} 50%)` }}
                  />
                ))}
              </div>
            </div>
          )}

          <p className="hidden md:block text-xs text-gray-400 leading-relaxed">
            {username
              ? "Önbaxışda öz məhsullarınız və loqonuz göstərilir. Alıcılar bu dizaynı yalnız tətbiq edəndən sonra görəcək."
              : "Mağaza adı seçəndən sonra önbaxışda öz məhsullarınızı görəcəksiniz."}
          </p>

          <div className="md:mt-auto flex flex-col gap-1">
            {isCurrentDesign ? (
              <span className="min-h-12 rounded-full bg-emerald-50 border border-emerald-200 text-[#1a7a4a] text-sm font-bold inline-flex items-center justify-center gap-1.5">
                <Check size={16} strokeWidth={2.5} /> Mağazanızda aktivdir
              </span>
            ) : isLocked ? (
              <button
                onClick={onGetPlan}
                className="min-h-12 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Lock size={15} /> Əldə et
              </button>
            ) : (
              <button
                onClick={() => onApply(palette.id)}
                disabled={saving}
                className="min-h-12 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving && <Loader2 size={16} className="animate-spin" />}
                {isActive ? "Bu rəngi tətbiq et" : "Mağazama tətbiq et"}
              </button>
            )}
            <a
              href={src}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-10 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-800"
            >
              Yeni pəncərədə aç <ExternalLink size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TemplateDetailModal;
