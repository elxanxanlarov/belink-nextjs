"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Check, ImagePlus, Loader2, Lock, Palette, Sparkles, Trash2 } from "lucide-react";
import DesignSetupWizard from "@/components/dashboard/DesignSetupWizard";
import { TemplateDetailModal } from "@/components/dashboard/TemplateDetailModal";
import { UserProfileData } from "@/types";
import { showToast } from "@/lib/swal";
import ImageCropModal from "@/components/modals/ImageCropModal";
import {
  DEFAULT_SHOP_TEMPLATE_ID,
  MAX_SHOP_BANNERS,
  canUseTemplate,
  getShopPalette,
  resolveShopTemplate,
  templatesForOwner,
} from "@/data/shopTemplates";
import { getShopDemo, getShopDemoCover } from "@/data/shopDemos";
import { BIO_COLLECTIONS, templateCollection, themeIcon } from "@/data/bioThemes";
import BioPreview from "@/components/shop/storefront/bio/BioPreview";
import ProPreview from "@/components/shop/storefront/pro/ProPreview";
import type { BioCollectionId, ShopPageData } from "@/types";
import { customDesignWhatsappUrl } from "@/lib/shopPlan";

export interface DesignViewProps {
  profile: UserProfileData | null;
  onProfileUpdated: (updated: UserProfileData) => void;
  onOpenPlans: () => void;
  /** Admin simulyatoru: addım-addım qurulum heç nə yadda saxlamır. */
  preview?: boolean;
}

const BANNER_ASPECT = 21 / 9;

export const DesignView: React.FC<DesignViewProps> = ({ profile, onProfileUpdated, onOpenPlans, preview = false }) => {
  // ?setup=1: paket açılandan sonra (sınaq, hədiyyə) dizayn addım-addım qurulur.
  const searchParams = useSearchParams();
  const [setupOpen, setSetupOpen] = useState(searchParams.get("setup") === "1");
  const closeSetup = () => {
    setSetupOpen(false);
    // Səhifə yenilənəndə usta təkrar açılmasın.
    if (!preview && searchParams.get("setup")) window.history.replaceState(null, "", window.location.pathname);
  };
  const [savingTemplateId, setSavingTemplateId] = useState<string | null>(null);
  const [pickedPalettes, setPickedPalettes] = useState<Record<string, string>>({});
  const [bannerBusy, setBannerBusy] = useState(false);
  const [cropSrc, setCropSrc] = useState("");
  const [cropOpen, setCropOpen] = useState(false);
  const [collection, setCollection] = useState<BioCollectionId | "all">("all");
  // Tema önbaxışları yalnız siçan üstündə hərəkət edir (çoxlu animasiya səhifəni yavaşladır).
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!profile) return null;

  const ownerTemplates = templatesForOwner(profile.id, profile.shopTemplate);
  const visibleTemplates =
    collection === "all" ? ownerTemplates : ownerTemplates.filter((t) => t.premium && templateCollection(t) === collection);
  const collectionChips = BIO_COLLECTIONS.filter((c) => ownerTemplates.some((t) => t.premium && templateCollection(t) === c.id));

  // Tema önbaxışında sahibin öz adı, şəkli və linkləri göstərilir; boş sahələr nümunə ilə doldurulur.
  const ownSocials = {
    whatsappPhone: profile.whatsappPhone,
    instagram: profile.instagram,
    tiktok: profile.tiktok,
    linkedin: profile.linkedin,
    twitter: profile.twitter,
    facebook: profile.facebook,
    youtube: profile.youtube,
  };
  const hasOwnSocials = Object.values(ownSocials).some(Boolean);
  const previewProfile = (demo: ShopPageData): ShopPageData => ({
    ...demo,
    ...(hasOwnSocials ? ownSocials : {}),
    name: profile.name ?? demo.name,
    shopName: profile.shopName || profile.name || demo.shopName,
    bio: profile.bio || demo.bio,
    image: profile.image ?? demo.image,
    products: profile.productCount > 0 ? demo.products : [],
  });

  const { plan } = profile;
  const isPremium = plan.hasPremium;
  const access = { userId: profile.id, hasPremium: plan.hasPremium, hasCustomDesign: plan.hasCustomDesign };
  const banners = profile.banners ?? [];
  const activeTemplate = resolveShopTemplate(profile.shopTemplate ?? DEFAULT_SHOP_TEMPLATE_ID, access);
  const activePalette = getShopPalette(activeTemplate, profile.shopPalette);

  const saveDesign = async (payload: { shopTemplate?: string; shopPalette?: string; banners?: string[] }) => {
    const res = await fetch("/api/user/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || "Dəyişiklik yadda saxlanılmadı.");
    onProfileUpdated({ ...profile, ...data.user });
  };

  const handleApply = async (templateId: string, paletteId: string) => {
    setSavingTemplateId(templateId);
    try {
      await saveDesign({ shopTemplate: templateId, shopPalette: paletteId });
      showToast("Dizayn tətbiq edildi", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xəta baş verdi", "error");
    } finally {
      setSavingTemplateId(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setCropSrc(reader.result);
        setCropOpen(true);
      }
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleBannerCropped = async (blob: Blob) => {
    setCropOpen(false);
    setBannerBusy(true);
    try {
      const formData = new FormData();
      formData.append("file", blob, "banner.jpg");
      formData.append("folder", "banners");
      const uploadRes = await fetch("/api/upload", { method: "POST", body: formData });
      const uploadData = await uploadRes.json().catch(() => null);
      if (!uploadRes.ok || !uploadData?.url) {
        throw new Error(uploadData?.error || "Şəkil yüklənmədi.");
      }
      await saveDesign({ banners: [...banners, uploadData.url] });
      showToast("Banner əlavə edildi", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xəta baş verdi", "error");
    } finally {
      setBannerBusy(false);
    }
  };

  const handleRemoveBanner = async (url: string) => {
    setBannerBusy(true);
    try {
      await saveDesign({ banners: banners.filter((b) => b !== url) });
      showToast("Banner silindi", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xəta baş verdi", "error");
    } finally {
      setBannerBusy(false);
    }
  };

  const detailTemplate = detailId ? ownerTemplates.find((t) => t.id === detailId) ?? null : null;

  return (
    <>
      {/* Köməkçi önbaxışda da işləyir (heç nə yazmır), ona görə `inert` blokundan kənardadır. */}
      {setupOpen && isPremium && (
        <DesignSetupWizard profile={profile} onProfileUpdated={onProfileUpdated} onClose={closeSetup} preview={preview} />
      )}
      <div inert={preview} className="flex flex-col gap-6 select-none">
      {isPremium && (
        <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <span className="w-11 h-11 shrink-0 rounded-2xl bg-[#1a7a4a] text-white flex items-center justify-center">
            <Sparkles size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-gray-900 text-sm sm:text-base">
              {activeTemplate.premium ? "Dizaynını addım-addım dəyiş" : "Paketin aktivdir: indi şablonunu seç"}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">Şablon → rəng → bannerlər. Hər addımda mağazanın necə görünəcəyini görürsən.</p>
          </div>
          <button
            type="button"
            onClick={() => setSetupOpen(true)}
            className="shrink-0 min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold shadow-md shadow-emerald-200 cursor-pointer"
          >
            Addım-addım qur
          </button>
        </div>
      )}
      {detailTemplate && (
        <TemplateDetailModal
          template={detailTemplate}
          initialPaletteId={getShopPalette(
            detailTemplate,
            pickedPalettes[detailTemplate.id] ?? (detailTemplate.id === activeTemplate.id ? activePalette.id : null)
          ).id}
          username={profile.username}
          isActive={detailTemplate.id === activeTemplate.id}
          activePaletteId={activePalette.id}
          isLocked={!canUseTemplate(detailTemplate, access)}
          saving={savingTemplateId === detailTemplate.id}
          onPaletteChange={(paletteId) => setPickedPalettes((prev) => ({ ...prev, [detailTemplate.id]: paletteId }))}
          onApply={(paletteId) => handleApply(detailTemplate.id, paletteId)}
          onGetPlan={() => {
            setDetailId(null);
            onOpenPlans();
          }}
          onClose={() => setDetailId(null)}
        />
      )}
      <ImageCropModal
        isOpen={cropOpen}
        onClose={() => setCropOpen(false)}
        imageSrc={cropSrc}
        onCropComplete={handleBannerCropped}
        aspect={BANNER_ASPECT}
      />

      <div className="bg-white rounded-3xl border border-gray-100 p-4 sm:p-6 shadow-xs flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-extrabold text-gray-900 text-base">Mağaza şablonu</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Hazırda aktiv: <span className="font-bold text-gray-700">{activeTemplate.name}</span>
              {activeTemplate.palettes.length > 1 && (
                <>
                  {" "}
                  · rəng: <span className="font-bold text-gray-700">{activePalette.name}</span>
                </>
              )}
            </p>
          </div>
          {plan.hasCustomDesign && (
            <a
              href={customDesignWhatsappUrl(profile)}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 self-start min-h-11 px-5 rounded-full inline-flex items-center gap-2 bg-gray-900 hover:bg-black text-white text-xs font-bold transition-colors"
            >
              <Palette size={15} /> Xüsusi dizayn sifariş et
            </a>
          )}
        </div>

        {collectionChips.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1" role="group" aria-label="Kolleksiyalar">
            {[{ id: "all" as const, name: "Hamısı", icon: "sparkles" }, ...collectionChips].map((c) => {
              const active = collection === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCollection(c.id)}
                  aria-pressed={active}
                  className={`shrink-0 inline-flex items-center gap-1.5 min-h-10 pl-1.5 pr-3.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    active ? "bg-gray-900 text-white" : "bg-gray-50 text-gray-600 border border-gray-100 hover:bg-gray-100"
                  }`}
                >
                  <span className={`w-7 h-7 rounded-full flex items-center justify-center ${active ? "bg-white/15" : "bg-white"}`}>
                    <Image src={themeIcon(c.icon)} alt="" width={17} height={17} unoptimized />
                  </span>
                  {c.name}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {visibleTemplates.map((template) => {
            const isActive = template.id === activeTemplate.id;
            const isLocked = !canUseTemplate(template, access);
            const cover = getShopDemoCover(template.id);
            const demo = template.bio || template.pro ? getShopDemo(template.id) : null;
            const picked = getShopPalette(
              template,
              pickedPalettes[template.id] ?? (isActive ? activePalette.id : null)
            );

            return (
              <article
                key={template.id}
                className={`group relative bg-white rounded-2xl p-2 sm:p-3 flex flex-col gap-2.5 border-2 transition-colors ${
                  isActive ? "border-[#1a7a4a]" : "border-gray-100 hover:border-gray-200"
                }`}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHoveredId(template.id)}
                onPointerLeave={() => setHoveredId(null)}
              >
                <div
                  className="relative aspect-[3/5] w-full overflow-hidden rounded-xl flex items-center justify-center [contain:layout_paint]"
                  style={{ background: picked.bg }}
                >
                  {demo && template.pro ? (
                    <ProPreview
                      template={template}
                      palette={picked}
                      profile={previewProfile(demo)}
                      className="absolute inset-0"
                    />
                  ) : demo ? (
                    <BioPreview
                      template={template}
                      palette={picked}
                      profile={previewProfile(demo)}
                      className="absolute inset-0"
                      animate={hoveredId === template.id}
                    />
                  ) : cover ? (
                    <Image src={cover} alt={`${template.name} şablonunun nümunəsi`} fill unoptimized className="object-cover" />
                  ) : (
                    <span className="text-xl font-black" style={{ color: picked.accent }}>
                      {template.name}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 rounded-full bg-[#1a7a4a] px-2 py-0.5 text-[10px] font-bold text-white shadow">
                      <Check size={10} strokeWidth={3} /> Aktiv
                    </span>
                  )}
                  {isLocked && !isActive && (
                    <span className="absolute top-2 right-2 z-20 w-6 h-6 rounded-full bg-white/90 text-gray-700 flex items-center justify-center shadow">
                      <Lock size={12} />
                    </span>
                  )}
                </div>

                <h4 className="px-1 pb-0.5 font-bold text-gray-900 text-sm truncate">{template.name}</h4>

                {/* Bütün kart detallar pəncərəsini açır (önbaxışın içindəki linklər də örtülür). */}
                <button
                  type="button"
                  onClick={() => setDetailId(template.id)}
                  aria-label={`${template.name} şablonuna bax`}
                  className="absolute inset-0 z-30 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a7a4a]"
                />
              </article>
            );
          })}
        </div>
      </div>

      {isPremium && (
        <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 shadow-xs flex flex-col gap-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-extrabold text-gray-900 text-base">Bannerlər və üz şəkli</h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Bütün premium şablonlarda səhifənin yuxarısında üz şəkli (cover) kimi görünür, bir neçə şəkil olanda slayder olur
                (ən çoxu {MAX_SHOP_BANNERS} şəkil).
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={bannerBusy || banners.length >= MAX_SHOP_BANNERS}
              className="shrink-0 inline-flex items-center gap-1.5 bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-xs px-4 py-2.5 rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {bannerBusy ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
              <span className="hidden sm:inline">Banner əlavə et</span>
            </button>
          </div>

          {banners.length === 0 ? (
            <div className="p-8 rounded-2xl bg-gray-50/70 border border-dashed border-gray-200 text-center">
              <p className="text-xs text-gray-400 font-medium">Hələ banner əlavə edilməyib.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {banners.map((url, index) => (
                <div
                  key={url}
                  className="relative aspect-[21/9] rounded-2xl overflow-hidden border border-gray-100 bg-gray-50"
                >
                  <Image src={url} alt={`Banner ${index + 1}`} fill unoptimized className="object-cover" />
                  <button
                    onClick={() => handleRemoveBanner(url)}
                    disabled={bannerBusy}
                    aria-label={`Banner ${index + 1} sil`}
                    title="Banneri sil"
                    className="absolute top-2 right-2 p-2.5 rounded-full bg-white/95 text-red-500 hover:text-red-600 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      </div>
    </>
  );
};

export default DesignView;
