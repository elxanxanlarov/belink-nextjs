"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  Crown,
  ExternalLink,
  Eye,
  Loader2,
  Lock,
  PartyPopper,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/Input";
import { CategorySelect } from "@/components/ui/CategorySelect";
import { MultiImageUpload, type UploadedImage } from "@/components/ui/MultiImageUpload";
import { CreateCategoryModal } from "@/components/modals/CreateCategoryModal";
import ClassicPreview from "@/components/shop/ClassicPreview";
import ProPreview from "@/components/shop/storefront/pro/ProPreview";
import { FacebookIcon, InstagramIcon, LinkedInIcon, TikTokIcon, TwitterIcon, YouTubeIcon } from "@/assets/icons";
import { DEFAULT_SHOP_TEMPLATE_ID, PREMIUM_SHOP_TEMPLATES, getShopTemplate } from "@/data/shopTemplates";
import { getShopDemo, getShopDemoCover } from "@/data/shopDemos";
import { SHOP_PLANS, planLimits } from "@/data/shopPlans";
import { SOCIAL_PLATFORMS, extractHandle, type SocialPlatformConfig } from "@/data/socialMedia";
import { giftDemoScreen } from "@/lib/giftDemo";
import { describePromo, promoLabel } from "@/lib/promo";
import { planOrderWhatsappUrl, type ResolvedPlan } from "@/lib/shopPlan";
import type { ShopTemplate, UserProfileData } from "@/types";

const STEPS = [
  { id: "about", label: "Mağaza" },
  { id: "design", label: "Dizayn" },
  { id: "contact", label: "Əlaqə" },
  { id: "product", label: "Məhsul" },
] as const;

type SocialId = SocialPlatformConfig["id"];
const EMPTY_SOCIALS: Record<SocialId, string> = { instagram: "", tiktok: "", linkedin: "", twitter: "", facebook: "", youtube: "" };

const SOCIAL_ICONS: Record<SocialId, React.ReactNode> = {
  instagram: <InstagramIcon size={18} className="text-pink-600" />,
  tiktok: <TikTokIcon size={18} className="text-gray-900" />,
  linkedin: <LinkedInIcon size={18} className="text-blue-600" />,
  twitter: <TwitterIcon size={18} className="text-gray-900" />,
  facebook: <FacebookIcon size={18} className="text-blue-700" />,
  youtube: <YouTubeIcon size={18} className="text-red-600" />,
};

/** Onboarding-də göstərilən şablonlar: ödənişsiz Klassik + hədiyyə/peşəkar şablonlardan seçmələr. */
const DESIGN_CHOICES: ShopTemplate[] = [
  getShopTemplate(DEFAULT_SHOP_TEMPLATE_ID),
  ...PREMIUM_SHOP_TEMPLATES.filter((t) => t.pro).slice(0, 7),
];

/** Şəkli brauzerdə kiçildir (ən uzun tərəf `max` px, JPEG): yükləmə limitinə düşməsin. */
async function compressImage(file: File, max = 1200): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Şəkil hazırlanmadı."))), "image/jpeg", 0.86)
  );
}

async function uploadImage(file: File, folder: "avatars" | "products"): Promise<string> {
  const blob = await compressImage(file);
  const form = new FormData();
  form.append("file", blob, `${folder}.jpg`);
  form.append("folder", folder);
  const res = await fetch("/api/upload", { method: "POST", body: form });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) throw new Error(data.error || "Şəkil yüklənmədi.");
  return data.url as string;
}

async function patchProfile(body: Record<string, unknown>): Promise<UserProfileData> {
  const res = await fetch("/api/user/profile", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Yadda saxlanmadı.");
  return data.user as UserProfileData;
}

/** Admin önbaxışı: profil verilir, heç nə yadda saxlanmır və yüklənmir. */
export interface OnboardingPreview {
  profile: UserProfileData;
  step?: number;
  done?: boolean;
  /** /qeydiyyat/numune: addım dəyişəndə. */
  onStep?: (step: number | "done") => void;
  /** /qeydiyyat/numune: son ekrandakı düymələr. */
  onFinish?: (target: "plans" | "products") => void;
}

/** Qeydiyyatdan sonra mağazanı 5 addımda qurur; hər addım dərhal yadda saxlanır. */
export default function OnboardingWizard({ preview }: { preview?: OnboardingPreview } = {}) {
  const router = useRouter();
  const finish = (target: "plans" | "products") => (preview ? preview.onFinish?.(target) : router.push(`/dashboard/${target}`));
  const [profile, setProfile] = useState<UserProfileData | null>(preview?.profile ?? null);
  const [step, setStep] = useState(Math.min(Math.max(preview?.step ?? 0, 0), STEPS.length - 1));
  const [done, setDone] = useState(preview?.done ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showShop, setShowShop] = useState(false);
  /** Hər yadda saxlamadan sonra artır: önbaxış yenidən yüklənib son məlumatı göstərir. */
  const [reloadKey, setReloadKey] = useState(0);

  // 1. Mağaza
  const [shopName, setShopName] = useState(preview?.profile.shopName ?? "");
  const [bio, setBio] = useState("");
  // 2. Dizayn
  const [templateId, setTemplateId] = useState<string>(DEFAULT_SHOP_TEMPLATE_ID);
  // 3. Logo
  const [logoFile, setLogoFile] = useState<File | null>(null);
  // 4. Əlaqə
  const [phone, setPhone] = useState("");
  const [socials, setSocials] = useState<Record<SocialId, string>>(EMPTY_SOCIALS);
  const [addedSocials, setAddedSocials] = useState<SocialId[]>([]);
  // 5. Məhsul (paneldəki məhsul forması ilə eyni sahələr)
  const [productTitle, setProductTitle] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productDesc, setProductDesc] = useState("");
  const [productImages, setProductImages] = useState<UploadedImage[]>([]);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [categoryKey, setCategoryKey] = useState(0);
  const [createCategoryOpen, setCreateCategoryOpen] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    if (preview) return;
    let alive = true;
    fetch("/api/user/profile")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ user }: { user: UserProfileData }) => {
        if (!alive) return;
        setProfile(user);
        // Yeni mağazada ad kimi istifadəçi adı hazır gəlir; müştəri istəsə dəyişir.
        setShopName(user.shopName || user.username || user.name || "");
        setBio(user.bio || "");
        setTemplateId(user.shopTemplate || DEFAULT_SHOP_TEMPLATE_ID);
        setPhone(user.whatsappPhone || "");
        const initial = { ...EMPTY_SOCIALS };
        for (const p of SOCIAL_PLATFORMS) initial[p.id] = extractHandle(user[p.id] || "", p.domainPrefix);
        setSocials(initial);
        setAddedSocials(SOCIAL_PLATFORMS.filter((p) => initial[p.id]).map((p) => p.id));
      })
      .catch(() => alive && setError("Profil yüklənmədi. Səhifəni yeniləyin."));
    return () => {
      alive = false;
    };
  }, [preview]);

  const logoPreview = useMemo(() => (logoFile ? URL.createObjectURL(logoFile) : null), [logoFile]);
  useEffect(() => () => void (logoPreview && URL.revokeObjectURL(logoPreview)), [logoPreview]);

  const hasPremium = profile?.plan.hasPremium ?? false;
  const selectedTemplate = getShopTemplate(templateId);
  const templateLocked = selectedTemplate.premium && !hasPremium;

  const next = () => {
    setError("");
    const last = step === STEPS.length - 1;
    if (last) setDone(true);
    else setStep(step + 1);
    preview?.onStep?.(last ? "done" : step + 1);
  };
  const back = () => {
    setError("");
    const previous = Math.max(0, step - 1);
    setStep(previous);
    preview?.onStep?.(previous);
  };

  /** Addımın məlumatını saxlayıb növbətiyə keçir. */
  const saveAndNext = async () => {
    setError("");
    if (preview) {
      // Önbaxışda yalnız növbəti addıma keçilir, heç nə yazılmır.
      next();
      return;
    }
    setSaving(true);
    try {
      const id = STEPS[step].id;
      if (id === "about") {
        if (shopName.trim().length < 2) throw new Error("Mağaza adını yazın (ən azı 2 hərf).");
        // Profil şəkli istəyə görədir: seçilibsə ad ilə birlikdə yadda saxlanır.
        const image = logoFile ? await uploadImage(logoFile, "avatars") : undefined;
        setProfile(await patchProfile({ shopName: shopName.trim(), bio: bio.trim(), ...(image ? { image } : {}) }));
        setLogoFile(null);
      } else if (id === "design") {
        // Kilidli şablon seçilibsə, mağaza Klassik ilə açılır; paket alınanda şablon dəyişdirilə bilər.
        const target = templateLocked ? DEFAULT_SHOP_TEMPLATE_ID : templateId;
        setProfile(await patchProfile({ shopTemplate: target }));
      } else if (id === "contact") {
        if (phone && !isValidPhoneNumber(phone)) throw new Error("WhatsApp nömrəsi düzgün deyil.");
        const links: Record<string, string | null> = {};
        for (const platform of SOCIAL_PLATFORMS) {
          if (!addedSocials.includes(platform.id)) {
            links[platform.id] = null;
            continue;
          }
          const res = platform.validateHandle(socials[platform.id].trim());
          if (!res.isValid) throw new Error(`${platform.name}: ${res.error ?? "yanlış link"}`);
          links[platform.id] = res.normalizedUrl || null;
        }
        setProfile(await patchProfile({ whatsappPhone: phone || null, ...links }));
      } else if (id === "product") {
        const price = Number(productPrice.replace(",", "."));
        if (productImages.length === 0) throw new Error("Ən azı 1 şəkil yükləyin.");
        if (!productTitle.trim()) throw new Error("Məhsulun adını yazın.");
        if (!productPrice.trim() || !Number.isFinite(price) || price < 0) throw new Error("Qiyməti düzgün yazın.");
        // Şəkillər ProductForm-dakı kimi yalnız indi yüklənir; üz şəkli seçilmiş şəkildir.
        const urls: string[] = [];
        for (const img of productImages) {
          if (img.isUploaded) urls.push(img.url);
          else if (img.blob) {
            const form = new FormData();
            form.append("file", img.blob, img.fileName || "product.jpg");
            form.append("folder", "products");
            const up = await fetch("/api/upload", { method: "POST", body: form });
            const upData = await up.json().catch(() => ({}));
            if (!up.ok || !upData.url) throw new Error(upData.error || "Şəkil yüklənmədi.");
            urls.push(upData.url);
          }
        }
        const coverIndex = productImages.findIndex((img) => img.isCover);
        const res = await fetch("/api/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: productTitle.trim(),
            price,
            imageUrl: urls[coverIndex] || urls[0],
            images: urls,
            description: productDesc.trim() || null,
            categoryId,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Məhsul əlavə olunmadı.");
      }
      setReloadKey((k) => k + 1);
      next();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Xəta baş verdi.");
    } finally {
      setSaving(false);
    }
  };

  const optional = step >= 2; // əlaqə və məhsul sonraya saxlanıla bilər
  const shopUrl = profile?.username ? `/${profile.username}` : null;
  // Seçilmiş şablon ?template ilə dərhal görünür (statistikaya yazılmır); önbaxışda nümunə mağaza göstərilir.
  // Klassikin nümunə səhifəsi yoxdur: /hediyye/numune-dəki mağaza göstərilir.
  const sampleSrc = templateId === DEFAULT_SHOP_TEMPLATE_ID ? giftDemoScreen("magaza") : `/templates/${templateId}`;
  const previewSrc = preview || !shopUrl ? sampleSrc : `${shopUrl}?template=${templateId}`;

  if (done) {
    return (
      <Shell>
        <div className="flex flex-col items-center text-center gap-5 py-4">
          <span className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
            <PartyPopper size={30} />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">Təbriklər! Mağazan hazırdır 🎉</h1>
            <p className="mt-2 text-gray-500">
              Linkini müştərilərinlə paylaş:{" "}
              {profile?.username && <strong className="text-gray-900">belink.az/{profile.username}</strong>}
            </p>
          </div>
          {profile && <PlanCard plan={profile.plan} now={now} onPlans={() => finish("plans")} />}
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            {shopUrl && (
              <a
                href={shopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-12 px-6 rounded-full border border-gray-200 text-gray-800 font-bold text-sm flex items-center justify-center gap-2 hover:bg-gray-50"
              >
                Mağazama bax <ExternalLink size={16} />
              </a>
            )}
            <button
              onClick={() => finish("products")}
              className="min-h-12 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              Panelə keç <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      {profile && (
        <button
          type="button"
          onClick={() => setShowShop(true)}
          className="-mt-1 mb-5 w-full flex items-center gap-3 rounded-2xl bg-emerald-50/70 border border-emerald-100 p-2.5 text-left hover:bg-emerald-50 cursor-pointer"
        >
          <span className="relative w-10 h-10 shrink-0 rounded-full overflow-hidden bg-white border border-emerald-100 flex items-center justify-center text-sm font-extrabold text-[#1a7a4a]">
            {logoPreview || profile.image ? (
              <Image src={logoPreview || profile.image!} alt="" fill unoptimized className="object-cover" />
            ) : (
              (shopName || profile.shopName || profile.name || "B").trim().charAt(0).toUpperCase()
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[11px] font-semibold text-gray-500">Mağazan indi belə görünür</span>
            <span className="block text-sm font-bold text-gray-900 truncate">{shopName || profile.shopName || `belink.az/${profile.username ?? ""}`}</span>
          </span>
          <span className="shrink-0 min-h-9 px-3.5 rounded-full bg-[#1a7a4a] text-white text-xs font-bold flex items-center gap-1.5">
            <Eye size={14} /> Bax
          </span>
        </button>
      )}

      <Progress step={step} />

      <div className="mt-8 min-h-[340px]">
        {!profile && !error ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <Loader2 className="animate-spin" />
          </div>
        ) : (
          <>
            {STEPS[step].id === "about" && (
              <StepHead title="Mağazanın adı nədir?" text="Seçdiyin istifadəçi adı hazır yazılıb, istəsən dəyiş. Şəkil və ad səhifənin başında görünəcək.">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center gap-4">
                    <label className="relative w-20 h-20 shrink-0 rounded-full border-2 border-dashed border-gray-200 hover:border-[#1a7a4a] bg-gray-50 flex items-center justify-center overflow-hidden cursor-pointer transition-colors">
                      {logoPreview || profile?.image ? (
                        <Image src={logoPreview || profile!.image!} alt="Profil şəkli" fill unoptimized className="object-cover" />
                      ) : (
                        <Camera size={24} className="text-gray-400" />
                      )}
                      <input type="file" accept="image/*" aria-label="Profil şəkli və ya logo seç" className="sr-only" onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
                    </label>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-800">Profil şəkli və ya logo</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {logoPreview || profile?.image ? "Dəyişmək üçün şəklə toxun." : "İstəyə görə. Kvadrat şəkil ən yaxşı görünür."}
                      </p>
                    </div>
                  </div>
                  <Input label="Mağaza adı" value={shopName} maxLength={50} onChange={(e) => setShopName(e.target.value)} placeholder="məs: Aysel Flowers" autoFocus />
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-bio" className="text-xs font-bold text-gray-700">
                      Qısa təsvir <span className="text-gray-400 font-normal">(istəyə görə)</span>
                    </label>
                    <textarea
                      id="onb-bio"
                      value={bio}
                      maxLength={250}
                      rows={3}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="məs: Təzə güllər və hədiyyə qutuları. Bakı daxili 2 saata çatdırılma."
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-[#1a7a4a] focus:ring-2 focus:ring-emerald-100 resize-none"
                    />
                    <span className="text-[11px] text-gray-400 text-right">{bio.length}/250</span>
                  </div>
                </div>
              </StepHead>
            )}

            {STEPS[step].id === "design" && (
              <StepHead
                title="Dizaynını seç"
                text={
                  profile?.plan.status === "trial"
                    ? "İlk 14 gün Standart paket ödənişsizdir: bütün şablonlar açıqdır. Sonra Dizayn bölməsindən istədiyin vaxt dəyişə bilərsən."
                    : "Sonra Dizayn bölməsindən istədiyin vaxt dəyişə bilərsən."
                }
              >
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DESIGN_CHOICES.map((t) => (
                    <DesignCard key={t.id} template={t} selected={t.id === templateId} locked={t.premium && !hasPremium} onSelect={() => setTemplateId(t.id)} />
                  ))}
                </div>
                {templateLocked && (
                  <div className="mt-4 rounded-2xl bg-amber-50 border border-amber-100 p-4 text-sm text-amber-900 flex flex-col sm:flex-row sm:items-center gap-3">
                    <p className="flex-1">
                      <strong>{selectedTemplate.name}</strong> paketlə açılır. İndilik mağazan Klassik dizaynla açılacaq, paket alanda bu şablona keçə bilərsən.
                    </p>
                    <a
                      href={planOrderWhatsappUrl("standard", 6, profile)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 min-h-10 px-4 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold flex items-center justify-center"
                    >
                      Paket sifariş et
                    </a>
                  </div>
                )}
              </StepHead>
            )}

            {STEPS[step].id === "contact" && (
              <StepHead title="Müştərilər səninlə necə əlaqə saxlasın?" text="Sifarişlər bu WhatsApp nömrəsinə gələcək. Sosial şəbəkələr səhifədə ikon kimi görünür.">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-bold text-gray-700">WhatsApp nömrəsi</span>
                    <div className="px-4 py-3 rounded-2xl border border-gray-200 bg-white focus-within:border-[#1a7a4a] focus-within:ring-2 focus-within:ring-emerald-100">
                      <PhoneInput international defaultCountry="AZ" value={phone} onChange={(v) => setPhone(v || "")} className="w-full text-sm text-gray-900" />
                    </div>
                  </div>
                  <SocialLinks
                    values={socials}
                    added={addedSocials}
                    onChange={(id, v) => setSocials((s) => ({ ...s, [id]: v }))}
                    onAdd={(id) => setAddedSocials((a) => (a.includes(id) ? a : [...a, id]))}
                    onRemove={(id) => {
                      setAddedSocials((a) => a.filter((x) => x !== id));
                      setSocials((s) => ({ ...s, [id]: "" }));
                    }}
                  />
                </div>
              </StepHead>
            )}

            {STEPS[step].id === "product" && (
              <StepHead title="İlk məhsulunu əlavə et" text="Bir məhsul kifayətdir, qalanlarını paneldən əlavə edərsən.">
                {/* Paneldəki məhsul forması ilə eyni: bir neçə şəkil, üz şəkli, kateqoriya və təsvir. */}
                <CreateCategoryModal
                  isOpen={createCategoryOpen}
                  onClose={() => setCreateCategoryOpen(false)}
                  onCreated={(c) => {
                    setCategoryId(c.id);
                    setCategoryKey((k) => k + 1);
                  }}
                />
                <div className="flex flex-col gap-4">
                  <MultiImageUpload images={productImages} onChange={setProductImages} maxImages={profile?.plan.maxImages ?? 1} />
                  <Input label="Məhsulun adı" value={productTitle} maxLength={80} onChange={(e) => setProductTitle(e.target.value)} placeholder="məs: Qırmızı güllər buketi" />
                  <Input label="Qiymət (AZN)" type="number" step="0.01" inputMode="decimal" value={productPrice} onChange={(e) => setProductPrice(e.target.value)} placeholder="məs: 45.00" />
                  <CategorySelect key={categoryKey} value={categoryId} onChange={setCategoryId} onCreateNew={() => setCreateCategoryOpen(true)} />
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="onb-desc" className="text-xs font-bold text-gray-700">
                      Təsvir <span className="text-gray-400 font-normal">(istəyə görə)</span>
                    </label>
                    <textarea
                      id="onb-desc"
                      rows={4}
                      maxLength={600}
                      value={productDesc}
                      onChange={(e) => setProductDesc(e.target.value)}
                      placeholder="Məhsul haqqında məlumat, ölçülər, rənglər, çatdırılma şərtləri..."
                      className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm text-gray-900 outline-none focus:border-[#1a7a4a] focus:ring-2 focus:ring-emerald-100 resize-none"
                    />
                  </div>
                </div>
              </StepHead>
            )}
          </>
        )}
      </div>

      {/* Düymələr həmişə ekranın ən altındadır (qısa addımlarda da yuxarı qalxmır); boşluq onların altında qalan məzmun üçündür. */}
      <div aria-hidden className="h-24" />
      <div className="fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur border-t border-gray-100 shadow-[0_-4px_20px_rgba(0,0,0,0.04)]">
      <div className="max-w-3xl mx-auto px-4 sm:px-8 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {error && <p className="mb-3 p-3 rounded-2xl bg-red-50 border border-red-100 text-sm font-semibold text-red-600">{error}</p>}
        <div className="flex items-center gap-2 sm:gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={back}
              disabled={saving}
              aria-label="Geri"
              className="w-12 h-12 sm:w-auto sm:px-5 shrink-0 rounded-full border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <ArrowLeft size={18} /> <span className="hidden sm:inline">Geri</span>
            </button>
          )}
          {optional && (
            <button
              type="button"
              onClick={next}
              disabled={saving}
              className="h-12 px-4 sm:px-5 shrink-0 rounded-full text-sm font-bold text-gray-500 hover:text-gray-900 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
            >
              Sonra
            </button>
          )}
          <button
            type="button"
            onClick={saveAndNext}
            disabled={saving || !profile}
            className="h-12 flex-1 min-w-0 sm:flex-none sm:ml-auto px-5 sm:px-7 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-emerald-200 disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 size={16} className="animate-spin shrink-0" />}
            <span className="truncate">
              {step === STEPS.length - 1 ? "Bitir" : STEPS[step].id === "design" && templateLocked ? "Klassik ilə davam et" : "Davam et"}
            </span>
            {!saving && <ArrowRight size={16} className="shrink-0" />}
          </button>
        </div>
      </div>
      </div>

      {showShop && <ShopPreviewSheet src={previewSrc} reloadKey={reloadKey} templateName={selectedTemplate.name} onClose={() => setShowShop(false)} />}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    // Telefonda forma ekranın bütün enini tutur (yan boşluq yoxdur); kompüterdə ortada kart kimi görünür.
    <div className="min-h-dvh bg-white sm:bg-gradient-to-br sm:from-emerald-50/60 sm:via-white sm:to-amber-50/40 pt-4 sm:px-4 sm:py-14">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="px-4 sm:px-0 text-2xl font-bold text-[#1a7a4a] tracking-tight">
          belink
        </Link>
        <div className="mt-3 sm:mt-6 bg-white sm:rounded-3xl sm:border border-gray-100 sm:shadow-xl shadow-emerald-900/5 px-4 pt-4 pb-5 sm:p-8">{children}</div>
      </div>
    </div>
  );
}

/** Profildəki kimi: "Əlavə et" menyusundan şəbəkə seçilir, hər biri ayrıca sətirdə yazılır və silinə bilər. */
function SocialLinks({
  values,
  added,
  onChange,
  onAdd,
  onRemove,
}: {
  values: Record<SocialId, string>;
  added: SocialId[];
  onChange: (id: SocialId, value: string) => void;
  onAdd: (id: SocialId) => void;
  onRemove: (id: SocialId) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const available = SOCIAL_PLATFORMS.filter((p) => !added.includes(p.id));

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div className="flex flex-col gap-3 pt-1">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-gray-700">Sosial şəbəkələr</p>
          <p className="text-[11px] text-gray-400 mt-0.5">İstəyə görə: mağazanda ikon kimi görünür.</p>
        </div>
        {available.length > 0 && (
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="min-h-10 flex items-center gap-1.5 px-3.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-[#1a7a4a] text-xs font-bold border border-emerald-200 cursor-pointer"
            >
              <Plus size={14} strokeWidth={2.5} /> Əlavə et
              <ChevronDown size={13} className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-1.5 z-30">
                {available.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onAdd(p.id);
                      setOpen(false);
                    }}
                    className="w-full min-h-11 flex items-center gap-2.5 px-3.5 text-sm font-semibold text-gray-700 hover:bg-emerald-50 hover:text-[#1a7a4a] cursor-pointer text-left"
                  >
                    {SOCIAL_ICONS[p.id]} {p.name}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {added.length === 0 ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="p-4 rounded-2xl bg-gray-50/70 border border-dashed border-gray-200 text-xs font-semibold text-gray-500 hover:text-[#1a7a4a] flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus size={13} /> Instagram, TikTok və ya başqa hesab əlavə et
        </button>
      ) : (
        added.map((id) => {
          const p = SOCIAL_PLATFORMS.find((x) => x.id === id)!;
          const value = values[id];
          const res = value.trim() ? p.validateHandle(value.trim()) : null;
          return (
            <div key={id} className="flex flex-col gap-1">
              <div
                className={`flex items-center gap-2 pl-3 pr-1.5 min-h-12 rounded-2xl border bg-white min-w-0 ${
                  res && !res.isValid
                    ? "border-red-300 ring-1 ring-red-100"
                    : "border-gray-200 focus-within:border-[#1a7a4a] focus-within:ring-2 focus-within:ring-emerald-100"
                }`}
              >
                <span className="shrink-0" title={p.name}>
                  {SOCIAL_ICONS[id]}
                </span>
                <span className="shrink-0 text-xs font-semibold text-gray-400 select-none hidden min-[380px]:inline">{p.domainPrefix}</span>
                <input
                  type="text"
                  value={value}
                  onChange={(e) => onChange(id, e.target.value)}
                  placeholder={p.placeholder}
                  aria-label={`${p.name} istifadəçi adı və ya linki`}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className="flex-1 min-w-0 text-sm text-gray-900 bg-transparent outline-none"
                />
                {res?.isValid && <Check size={15} strokeWidth={2.5} className="shrink-0 text-emerald-500" />}
                <button
                  type="button"
                  onClick={() => onRemove(id)}
                  aria-label={`${p.name} sil`}
                  className="w-9 h-9 shrink-0 rounded-xl text-gray-400 hover:text-red-500 hover:bg-red-50 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
              {res && !res.isValid && <span className="text-[11px] text-red-500 font-semibold px-1">{res.error}</span>}
            </div>
          );
        })
      )}
    </div>
  );
}

/** Təbrik ekranında hazırkı paket: adı, nə qədər qaldığı, limitlər və "Paketlərə bax". */
function PlanCard({ plan, now, onPlans }: { plan: ResolvedPlan; now: number; onPlans: () => void }) {
  const info = SHOP_PLANS[plan.plan];
  const endsAt = plan.status === "trial" ? plan.trialEndsAt : plan.status === "active" || plan.status === "grace" ? plan.expiresAt : null;
  const daysLeft = endsAt ? Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 86_400_000)) : null;
  const badge =
    plan.status === "trial" ? "14 gün ödənişsiz sınaq" : plan.status === "lifetime" ? "Müddətsiz" : plan.plan === "free" ? "Ödənişsiz" : "Aktiv";
  const limits = plan.limits ?? planLimits(info.id, plan.promo);

  return (
    <div className="w-full text-left rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 to-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 shrink-0 rounded-xl bg-[#1a7a4a] text-white flex items-center justify-center">
          <Crown size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-gray-500">Hazırkı paketin</p>
          <p className="text-lg font-extrabold text-gray-900 leading-tight">
            {info.name}{" "}
            <span className="align-middle ml-1 inline-flex rounded-full bg-white border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-[#1a7a4a]">{badge}</span>
          </p>
          {daysLeft !== null && (
            <p className="mt-0.5 text-xs font-semibold text-amber-700">{daysLeft === 0 ? "Bu gün bitir" : `${daysLeft} gün qalıb`}</p>
          )}
        </div>
      </div>
      <ul className="mt-3 grid gap-1.5 text-xs text-gray-700">
        <li className="flex gap-2">
          <Check size={14} className="shrink-0 text-[#1a7a4a]" /> {limits.products} məhsul, hər məhsula {limits.images} şəkil
        </li>
        <li className="flex gap-2">
          <Check size={14} className="shrink-0 text-[#1a7a4a]" /> {limits.categories} kateqoriya
        </li>
        <li className="flex gap-2">
          <Check size={14} className="shrink-0 text-[#1a7a4a]" />
          {plan.hasPremium ? "Bütün şablonlar və reklam bannerləri açıqdır" : "Klassik dizayn"}
        </li>
      </ul>
      {plan.promo && (
        <p className="mt-3 rounded-xl bg-white border border-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-900">
          Promo kod {promoLabel(plan.promo.code)} aktivdir: {describePromo(plan.promo)}.
        </p>
      )}
      {plan.trialAvailable && (
        <p className="mt-3 text-xs text-gray-600">
          Standart paketi <strong>14 gün ödənişsiz</strong> sınaya bilərsən: bütün şablonlar, {planLimits("standard", plan.promo).products} məhsul və statistika açılır.
        </p>
      )}
      <button
        type="button"
        onClick={onPlans}
        className="mt-4 w-full min-h-11 rounded-full border border-[#1a7a4a] text-[#1a7a4a] hover:bg-emerald-50 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
      >
        {plan.trialAvailable ? "14 gün ödənişsiz sına" : "Paketlərə bax"} <ArrowRight size={15} />
      </button>
    </div>
  );
}

/** Mağazanın canlı önbaxışı: telefonda tam ekran, kompüterdə telefon ölçüsündə pəncərə. */
function ShopPreviewSheet({ src, reloadKey, templateName, onClose }: { src: string; reloadKey: number; templateName: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center sm:p-6" role="dialog" aria-modal="true" aria-label="Mağazanın önbaxışı">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative w-full h-full sm:w-[400px] sm:h-[min(820px,100%)] bg-white sm:rounded-3xl overflow-hidden flex flex-col shadow-2xl">
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-gray-900">Mağazan indi belə görünür</p>
            <p className="text-[11px] text-gray-500 truncate">Dizayn: {templateName} · “Davam et” basanda yenilənir</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Bağla" className="w-10 h-10 shrink-0 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer">
            <X size={18} />
          </button>
        </div>
        <iframe key={`${src}-${reloadKey}`} src={src} title="Mağazanın önbaxışı" className="flex-1 w-full border-0 bg-gray-50" />
      </div>
    </div>
  );
}

function Progress({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Addımlar">
      {STEPS.map((s, i) => (
        <li key={s.id} className="flex-1 flex flex-col gap-1.5" aria-current={i === step ? "step" : undefined}>
          <span className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-[#1a7a4a]" : "bg-gray-100"}`} />
          <span className={`hidden sm:flex items-center gap-1 text-[11px] font-bold ${i === step ? "text-[#1a7a4a]" : i < step ? "text-gray-600" : "text-gray-300"}`}>
            {i < step && <Check size={12} strokeWidth={3} />} {i + 1}. {s.label}
          </span>
        </li>
      ))}
      <li className="sm:hidden text-xs font-bold text-gray-500 whitespace-nowrap">
        {step + 1}/{STEPS.length}
      </li>
    </ol>
  );
}

function StepHead({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">{title}</h1>
      <p className="mt-2 mb-6 text-sm sm:text-base text-gray-500">{text}</p>
      {children}
    </section>
  );
}

function DesignCard({ template, selected, locked, onSelect }: { template: ShopTemplate; selected: boolean; locked: boolean; onSelect: () => void }) {
  const demo = template.pro ? getShopDemo(template.id) : null;
  const cover = getShopDemoCover(template.id);
  return (
    // Önbaxışın içində öz link və düymələri var: seçim düyməsi ayrıca üst qatdadır (iç-içə düymə olmasın).
    <div
      className={`group relative text-left rounded-2xl p-1.5 border-2 transition-all ${
        selected ? "border-[#1a7a4a] shadow-md" : "border-transparent hover:border-gray-200"
      }`}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`${template.name} dizaynını seç${locked ? " (paketlə)" : ""}`}
        className="absolute inset-0 z-10 rounded-2xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a7a4a]"
      />
      <span className="relative block aspect-[3/4] rounded-xl overflow-hidden bg-gray-100">
        {template.pro && demo ? (
          <ProPreview template={template} palette={template.palettes[0]} profile={demo} className="absolute inset-0" />
        ) : cover ? (
          <Image src={cover} alt="" fill unoptimized className="object-cover" />
        ) : (
          <ClassicPreview />
        )}
        {locked && (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-amber-700 shadow-sm">
            <Lock size={10} /> Paket
          </span>
        )}
        {selected && (
          <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#1a7a4a] text-white flex items-center justify-center shadow">
            <Check size={14} strokeWidth={3} />
          </span>
        )}
      </span>
      <span className="block px-1 pt-2 pb-0.5 text-xs font-bold text-gray-800 truncate">
        {template.name}
        {!template.premium && <span className="ml-1 text-[10px] font-bold text-[#1a7a4a]">Ödənişsiz</span>}
      </span>
    </div>
  );
}
