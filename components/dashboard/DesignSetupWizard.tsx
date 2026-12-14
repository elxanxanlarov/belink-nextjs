"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Check, ExternalLink, ImagePlus, Loader2, PartyPopper, Trash2, X } from "lucide-react";
import ImageCropModal from "@/components/modals/ImageCropModal";
import ClassicPreview from "@/components/shop/ClassicPreview";
import BioPreview from "@/components/shop/storefront/bio/BioPreview";
import ProPreview from "@/components/shop/storefront/pro/ProPreview";
import { DEFAULT_SHOP_TEMPLATE_ID, MAX_SHOP_BANNERS, canUseTemplate, getShopPalette, getShopTemplate, templatesForOwner } from "@/data/shopTemplates";
import { getShopDemo, getShopDemoCover } from "@/data/shopDemos";
import type { ShopPageData, ShopPalette, ShopTemplate, UserProfileData } from "@/types";

const STEPS = ["Şablon", "Rəng", "Banner", "Hazır"] as const;
const BANNER_ASPECT = 21 / 9;

interface DesignSetupWizardProps {
  profile: UserProfileData;
  onProfileUpdated: (updated: UserProfileData) => void;
  onClose: () => void;
  /** Admin simulyatoru: heç nə yüklənmir və yadda saxlanmır, dəyişiklik yalnız ekranda görünür. */
  preview?: boolean;
}

/**
 * Standart/Pro paket açılandan sonra dizaynı addım-addım qurur: şablon → rəng → bannerlər → hazır.
 * Mağazanın hazırkı şablonu (yeni mağazada Klassik) seçili gəlir, istənilən başqası seçilə bilər.
 * Şablon və rəng "Davam et" ilə, bannerlər isə əlavə/silinən kimi yadda saxlanır.
 */
export default function DesignSetupWizard({ profile, onProfileUpdated, onClose, preview = false }: DesignSetupWizardProps) {
  const access = { userId: profile.id, hasPremium: profile.plan.hasPremium, hasCustomDesign: profile.plan.hasCustomDesign };
  const templates = templatesForOwner(profile.id, profile.shopTemplate).filter((t) => canUseTemplate(t, access));
  const current = getShopTemplate(profile.shopTemplate);

  const [step, setStep] = useState(0);
  const [templateId, setTemplateId] = useState<string>(templates.some((t) => t.id === current.id) ? current.id : DEFAULT_SHOP_TEMPLATE_ID);
  const template = getShopTemplate(templateId);
  const [paletteId, setPaletteId] = useState(getShopPalette(template, profile.shopPalette).id);
  const palette = getShopPalette(template, paletteId);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [cropSrc, setCropSrc] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const banners = profile.banners ?? [];

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const save = async (payload: { shopTemplate?: string; shopPalette?: string; banners?: string[] }) => {
    if (preview) {
      onProfileUpdated({ ...profile, ...payload });
      return;
    }
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || "Yadda saxlanmadı.");
    onProfileUpdated({ ...profile, ...data.user });
  };

  const run = async (fn: () => Promise<void>) => {
    setSaving(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Xəta baş verdi.");
    } finally {
      setSaving(false);
    }
  };

  const pickTemplate = (t: ShopTemplate) => {
    setTemplateId(t.id);
    // Hazırkı şablon yenidən seçilirsə onun rəngi qalır, yenisində ilk rəng.
    setPaletteId(getShopPalette(t, t.id === profile.shopTemplate ? profile.shopPalette : null).id);
  };

  const nextStep = () => {
    setError("");
    if (step === 1) {
      run(async () => {
        await save({ shopTemplate: template.id, shopPalette: palette.id });
        // Klassik dizaynda reklam banneri göstərilmir, ona görə banner addımı keçilir.
        setStep(template.premium ? 2 : 3);
      });
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" && setCropSrc(reader.result);
    reader.readAsDataURL(file);
  };

  const addBanner = (blob: Blob) => {
    setCropSrc(""); // kəsmə pəncərəsi özü bağlanmır
    return run(async () => {
      let url: string;
      if (preview) url = URL.createObjectURL(blob);
      else {
        const form = new FormData();
        form.append("file", blob, "banner.jpg");
        form.append("folder", "banners");
        const res = await fetch("/api/upload", { method: "POST", body: form });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.url) throw new Error(data?.error || "Şəkil yüklənmədi.");
        url = data.url;
      }
      await save({ banners: [...banners, url] });
    });
  };

  const removeBanner = (url: string) => run(() => save({ banners: banners.filter((b) => b !== url) }));

  // Önbaxışda mağazanın öz adı, şəkli və bannerləri; boş sahələr nümunə ilə doldurulur.
  const previewProfile = (t: ShopTemplate): ShopPageData | null => {
    const demo = getShopDemo(t.id);
    if (!demo) return null;
    return {
      ...demo,
      shopName: profile.shopName || profile.name || demo.shopName,
      name: profile.name ?? demo.name,
      bio: profile.bio || demo.bio,
      image: profile.image ?? demo.image,
      banners: banners.length ? banners : demo.banners,
    };
  };

  const shopUrl = profile.username ? `/${profile.username}` : null;

  return (
    <div className="fixed inset-0 z-[160] flex items-stretch sm:items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-label="Dizaynı addım-addım qur">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full sm:max-w-4xl h-full sm:h-[min(860px,100%)] bg-white sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <ImageCropModal isOpen={Boolean(cropSrc)} onClose={() => setCropSrc("")} imageSrc={cropSrc} onCropComplete={addBanner} aspect={BANNER_ASPECT} />

        {/* Başlıq və addımlar */}
        <div className="px-4 sm:px-6 pt-4 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1a7a4a]">Dizaynını qur</p>
              <p className="text-base font-extrabold text-gray-900 truncate">
                {step + 1}. {["Şablonu seç", "Rəngi seç", "Banner əlavə et", "Mağazan hazırdır"][step]}
              </p>
            </div>
            <button type="button" onClick={onClose} aria-label="Bağla" className="w-10 h-10 shrink-0 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer">
              <X size={18} />
            </button>
          </div>
          <ol className="mt-3 flex gap-1.5" aria-label="Addımlar">
            {STEPS.map((s, i) => (
              <li key={s} className="flex-1" aria-current={i === step ? "step" : undefined}>
                <span className={`block h-1.5 rounded-full ${i <= step ? "bg-[#1a7a4a]" : "bg-gray-100"}`} />
                <span className={`hidden sm:block mt-1 text-[11px] font-bold ${i === step ? "text-[#1a7a4a]" : "text-gray-400"}`}>{s}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-5">
          {step === 0 && (
            <>
              <p className="text-sm text-gray-500 mb-4">Hazırkı dizaynın seçilidir. İstəsən başqa şablon seç, növbəti addımda rəngini dəyişəcəksən.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {templates.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => pickTemplate(t)}
                    aria-pressed={t.id === templateId}
                    className={`text-left rounded-2xl p-1.5 border-2 transition-colors cursor-pointer ${t.id === templateId ? "border-[#1a7a4a] shadow-md" : "border-gray-100 hover:border-gray-200"}`}
                  >
                    <span className="relative block aspect-[3/5] rounded-xl overflow-hidden" style={{ background: getShopPalette(t, null).bg }}>
                      <TemplateThumb template={t} palette={getShopPalette(t, t.id === templateId ? paletteId : null)} profile={previewProfile(t)} owner={profile} />
                      {t.id === templateId && (
                        <span className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-[#1a7a4a] text-white flex items-center justify-center shadow">
                          <Check size={14} strokeWidth={3} />
                        </span>
                      )}
                    </span>
                    <span className="block px-1 pt-2 pb-0.5 text-xs font-bold text-gray-800 truncate">{t.name}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {(step === 1 || step === 2) && (
            <div className="grid sm:grid-cols-[minmax(0,260px)_1fr] gap-5 sm:gap-8 items-start">
              {/* Canlı önbaxış: rəng və bannerlər dəyişdikcə yenilənir. */}
              <div className="mx-auto w-44 sm:w-full max-w-[260px]">
                <div className="relative aspect-[9/16] rounded-[1.75rem] overflow-hidden border-[6px] border-gray-900 shadow-xl" style={{ background: palette.bg }}>
                  <TemplateThumb template={template} palette={palette} profile={previewProfile(template)} owner={profile} lazy={false} />
                </div>
                <p className="mt-2 text-center text-xs font-bold text-gray-700">{template.name}</p>
              </div>

              {step === 1 ? (
                <div>
                  <p className="text-sm text-gray-500 mb-4">Rəngə toxun, önbaxış dərhal dəyişir. İstədiyin vaxt Dizayn bölməsindən yenə dəyişə bilərsən.</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {template.palettes.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPaletteId(p.id)}
                        aria-pressed={p.id === palette.id}
                        className={`min-h-14 flex items-center gap-2.5 rounded-2xl border-2 p-2 text-left cursor-pointer ${p.id === palette.id ? "border-[#1a7a4a] bg-emerald-50/50" : "border-gray-100 hover:border-gray-200"}`}
                      >
                        <span className="w-9 h-9 shrink-0 rounded-xl overflow-hidden flex border border-black/5">
                          <span className="flex-1" style={{ background: p.bg }} />
                          <span className="flex-1" style={{ background: p.accent }} />
                        </span>
                        <span className="min-w-0 flex-1 text-xs font-bold text-gray-800 truncate">{p.name}</span>
                        {p.id === palette.id && <Check size={15} className="shrink-0 text-[#1a7a4a]" strokeWidth={3} />}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-500 mb-4">
                    Banner mağazanın yuxarısında görünür: endirim, yeni kolleksiya, bayram afişası. Bir neçə şəkil olanda avtomatik dəyişən slayder olur
                    (ən çoxu {MAX_SHOP_BANNERS}). İstəyə görədir.
                  </p>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onFile} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {banners.map((url, i) => (
                      <div key={url} className="relative aspect-[21/9] rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
                        <Image src={url} alt={`Banner ${i + 1}`} fill unoptimized className="object-cover" />
                        <button
                          type="button"
                          onClick={() => removeBanner(url)}
                          disabled={saving}
                          aria-label={`Banner ${i + 1} sil`}
                          className="absolute top-2 right-2 w-9 h-9 rounded-full bg-white/95 text-red-500 shadow-sm flex items-center justify-center cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                    {banners.length < MAX_SHOP_BANNERS && (
                      <button
                        type="button"
                        onClick={() => fileRef.current?.click()}
                        disabled={saving}
                        className="aspect-[21/9] rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#1a7a4a] bg-gray-50 text-gray-500 hover:text-[#1a7a4a] flex flex-col items-center justify-center gap-1 text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {saving ? <Loader2 size={22} className="animate-spin" /> : <ImagePlus size={22} />}
                        Banner əlavə et
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="flex flex-col items-center text-center gap-4 py-6">
              <span className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
                <PartyPopper size={30} />
              </span>
              <h2 className="text-2xl font-extrabold text-gray-900">Dizaynın hazırdır! 🎉</h2>
              <p className="text-sm text-gray-500 max-w-sm">
                Mağazan indi <strong className="text-gray-900">{template.name}</strong> şablonu və <strong className="text-gray-900">{palette.name}</strong> rəngi ilə açılır.
                Hər şeyi Dizayn bölməsindən istədiyin vaxt dəyişə bilərsən.
              </p>
              {shopUrl && (
                <a
                  href={preview ? undefined : shopUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-12 px-6 rounded-full border border-gray-200 text-gray-800 font-bold text-sm flex items-center justify-center gap-2 hover:bg-gray-50"
                >
                  Mağazama bax <ExternalLink size={16} />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Düymələr həmişə altdadır. */}
        <div className="border-t border-gray-100 bg-white px-4 sm:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {error && <p className="mb-3 p-3 rounded-2xl bg-red-50 border border-red-100 text-sm font-semibold text-red-600">{error}</p>}
          <div className="flex items-center gap-2 sm:gap-3">
            {step > 0 && step < 3 && (
              <button
                type="button"
                onClick={() => setStep((s) => s - 1)}
                disabled={saving}
                aria-label="Geri"
                className="w-12 h-12 sm:w-auto sm:px-5 shrink-0 rounded-full border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <ArrowLeft size={18} /> <span className="hidden sm:inline">Geri</span>
              </button>
            )}
            {step === 2 && (
              <button type="button" onClick={nextStep} disabled={saving} className="h-12 px-4 shrink-0 rounded-full text-sm font-bold text-gray-500 hover:bg-gray-50 cursor-pointer">
                Sonra
              </button>
            )}
            <button
              type="button"
              onClick={step === 3 ? onClose : nextStep}
              disabled={saving || !templateId}
              className="h-12 flex-1 min-w-0 sm:flex-none sm:ml-auto px-5 sm:px-7 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-200 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 size={16} className="animate-spin shrink-0" />}
              <span className="truncate">{step === 1 ? "Yadda saxla və davam et" : step === 3 ? "Bitir" : "Davam et"}</span>
              {!saving && step < 3 && <ArrowRight size={16} className="shrink-0" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateThumb({
  template,
  palette,
  profile,
  owner,
  lazy = true,
}: {
  template: ShopTemplate;
  palette: ShopPalette;
  profile: ShopPageData | null;
  owner: UserProfileData;
  lazy?: boolean;
}) {
  if (profile && template.pro) return <ProPreview template={template} palette={palette} profile={profile} className="absolute inset-0" lazy={lazy} />;
  if (profile && template.bio) return <BioPreview template={template} palette={palette} profile={profile} className="absolute inset-0" animate={!lazy} />;
  if (template.id === DEFAULT_SHOP_TEMPLATE_ID) return <ClassicPreview name={owner.shopName || owner.name} image={owner.image} />;
  const cover = getShopDemoCover(template.id);
  return cover ? (
    <Image src={cover} alt="" fill unoptimized className="object-cover" />
  ) : (
    <span className="absolute inset-0 flex items-center justify-center text-lg font-black" style={{ color: palette.accent }}>
      {template.name}
    </span>
  );
}
