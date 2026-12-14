"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { ArrowRight, Check, Gift, Loader2, PartyPopper } from "lucide-react";
import PromoCodeField from "@/components/promo/PromoCodeField";
import { savePendingPromo, usePromoCode } from "@/components/promo/usePromoCode";
import { EARLY_GIFT, FREE_TRIAL_DAYS, SHOP_PLANS, planLaunchNote, planLimits, type PlanPromo } from "@/data/shopPlans";
import { formatAzDate } from "@/lib/shopPlan";
import type { GiftState } from "@/lib/earlyGift";

export type GiftViewState = GiftState | "signin";

interface GiftClaimViewProps {
  state: GiftViewState;
  /** Hədiyyə artıq aktivdirsə bitmə tarixi. */
  endsAt?: string | null;
  name?: string | null;
  /** Hesaba artıq tətbiq olunmuş promo kod. */
  promo?: PlanPromo | null;
  /** Admin önbaxışı: heç bir sorğu göndərilmir. */
  preview?: boolean;
  /** /hediyye/numune sınağında düymələrin apardığı ekranlar; yalnız `preview` ilə. */
  previewLinks?: { signedIn: string; claimed: string; claimedWithPromo: string; design: string; panel: string };
}

const standard = SHOP_PLANS.standard;
const perks = (promo: PlanPromo | null) => [
  `${planLimits("standard", promo).products} məhsul, hər məhsula ${standard.limits.images} şəkilə qədər`,
  `${standard.limits.categories} kateqoriya`,
  "Bütün hazır şablonlar və rəng palitraları",
  "Mağazanın yuxarısında reklam bannerləri",
  `${standard.statsDays} günlük statistika: baxışlar, səbət, WhatsApp klikləri`,
];

const primary =
  "w-full min-h-13 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-base inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-90 disabled:cursor-wait";
const secondary =
  "w-full min-h-12 px-6 rounded-full border border-gray-200 bg-white text-gray-800 font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-gray-50";

/** belink.az/hediyye: ilk müştərilər 2 aylıq Standart paketi bir düymə ilə aktiv edir. */
export default function GiftClaimView({ state: initialState, endsAt: initialEndsAt = null, name, promo = null, preview = false, previewLinks }: GiftClaimViewProps) {
  const router = useRouter();
  const promoControl = usePromoCode({ applied: promo, preview });
  const [state, setState] = useState<GiftViewState>(initialState);
  const [endsAt, setEndsAt] = useState<string | null>(initialEndsAt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const firstName = name?.split(" ")[0];
  const launchNote = planLaunchNote();

  const claim = async () => {
    setError(null);
    // Yazılmış kod əvvəl tətbiq olunur; səhvdirsə hədiyyə hələ başlamır.
    if (!(await promoControl.apply())) return;
    if (preview && previewLinks) {
      setLoading(true);
      router.push(promoControl.promo || promoControl.code.trim() ? previewLinks.claimedWithPromo : previewLinks.claimed);
      return;
    }
    if (preview) {
      setEndsAt(new Date(Date.now() + EARLY_GIFT.months * 30 * 86_400_000).toISOString());
      setState("claimed");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/user/plan/gift", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Hədiyyə aktiv edilmədi.");
      setEndsAt(data.endsAt ?? null);
      setState("claimed");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Hədiyyə aktiv edilmədi.");
    } finally {
      setLoading(false);
    }
  };

  const login = () => {
    // Kod Google-dan qayıdandan sonra sahədə hazır durur.
    savePendingPromo(promoControl.code.trim(), preview);
    if (!preview) signIn("google", { callbackUrl: "/hediyye" });
    else if (previewLinks) router.push(previewLinks.signedIn);
  };

  const offer = state === "offer" || state === "signin";

  return (
    <main className="min-h-dvh bg-[radial-gradient(ellipse_at_top,#e8f6ee_0%,#f8faf9_55%)] flex flex-col items-center px-5 py-8 sm:py-14">
      <div className="w-full max-w-md flex flex-col gap-6">
        <Link href={preview ? "#" : "/"} className="self-center flex items-center gap-2" aria-label="Belink">
          <Image src="/favicon.png" alt="" width={32} height={32} />
          <span className="text-lg font-extrabold text-gray-900">Belink</span>
        </Link>

        <div className="bg-white rounded-3xl shadow-[0_10px_40px_-12px_rgba(16,80,50,0.25)] border border-emerald-50 p-6 sm:p-8 flex flex-col gap-6">
          {offer && (
            <>
              <div className="flex flex-col items-center text-center gap-3">
                <span className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
                  <Gift size={30} />
                </span>
                <span className="text-xs font-bold uppercase tracking-widest text-[#1a7a4a]">İlk müştərilərimizə</span>
                <h1 className="text-2xl font-extrabold text-gray-900 leading-tight text-balance">
                  {firstName ? `${firstName}, sizə` : "Sizə"} {EARLY_GIFT.months} aylıq Standart paket hədiyyəmizdir 🎁
                </h1>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Bizimlə ilk gündən olduğunuz üçün təşəkkür edirik. Heç bir ödəniş və kart tələb olunmur.
                </p>
              </div>

              <ul className="flex flex-col gap-2.5">
                {perks(promoControl.promo).map((perk) => (
                  <li key={perk} className="flex items-start gap-2.5 text-sm text-gray-800">
                    <span className="mt-0.5 shrink-0 w-5 h-5 rounded-full bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    {perk}
                  </li>
                ))}
              </ul>

              {launchNote && (
                <p className="rounded-2xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-950 leading-relaxed">{launchNote}</p>
              )}

              {/* Girişdən əvvəl kod yoxlana bilmir: yadda saxlanır, hədiyyə ilə birlikdə tətbiq olunur. */}
              <PromoCodeField control={promoControl} withButton={state === "offer"} />

              {error && (
                <p role="alert" className="text-sm font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
                  {error}
                </p>
              )}

              {state === "signin" ? (
                <div className="flex flex-col gap-2">
                  <button onClick={login} className={primary}>
                    Google ilə daxil ol və aktiv et
                  </button>
                  <p className="text-xs text-gray-500 text-center">Mağazanızı açdığınız Google hesabı ilə daxil olun.</p>
                </div>
              ) : (
                <button onClick={claim} disabled={loading} aria-busy={loading} className={primary}>
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Gift size={18} />}
                  {loading ? "Aktiv edilir..." : "Hədiyyəni aktiv et"}
                </button>
              )}
              <p className="-mt-2 text-xs text-gray-500 text-center leading-relaxed">
                {EARLY_GIFT.months} ay sonra avtomatik bitir, sizdən heç nə tutulmur. Məhsullarınız heç vaxt silinmir.
              </p>
            </>
          )}

          {state === "claimed" && (
            <div className="flex flex-col items-center text-center gap-4">
              <span className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
                <PartyPopper size={30} />
              </span>
              <h1 className="text-2xl font-extrabold text-gray-900">Hədiyyəniz aktivdir!</h1>
              <p className="text-sm text-gray-600 leading-relaxed">
                Standart paket{" "}
                {endsAt ? (
                  <strong className="text-gray-900">{formatAzDate(endsAt)} tarixinədək</strong>
                ) : (
                  `${EARLY_GIFT.months} ay`
                )}{" "}
                açıqdır. İndi şablonu dəyişə, banner əlavə edə və statistikaya baxa bilərsiniz.
              </p>
              <Link href={preview ? (previewLinks?.design ?? "#") : "/dashboard/design?setup=1"} className={primary}>
                Şablon seç <ArrowRight size={18} />
              </Link>
              <Link href={preview ? (previewLinks?.panel ?? "#") : "/dashboard/products"} className={secondary}>
                Panelə keç
              </Link>
            </div>
          )}

          {(state === "notEligible" || state === "expired" || state === "hasPremium") && (
            <div className="flex flex-col items-center text-center gap-4">
              <span className="w-16 h-16 rounded-2xl bg-gray-50 text-gray-500 flex items-center justify-center">
                <Gift size={30} />
              </span>
              <h1 className="text-xl font-extrabold text-gray-900">
                {state === "hasPremium" ? "Sizdə artıq Pro paket var" : "Bu hədiyyə sizə aid deyil"}
              </h1>
              <p className="text-sm text-gray-600 leading-relaxed">
                {state === "notEligible" &&
                  `Bu hədiyyə ilk müştərilərimiz üçündür. Siz də Standart paketi ${FREE_TRIAL_DAYS} gün ödənişsiz sınaya bilərsiniz.`}
                {state === "expired" &&
                  `Hədiyyəni aktiv etmə müddəti bitib. Standart paketi ${FREE_TRIAL_DAYS} gün ödənişsiz sınaya bilərsiniz.`}
                {state === "hasPremium" && "Pro paketə Standartdakı hər şey daxildir, hədiyyəyə ehtiyac yoxdur."}
              </p>
              <Link href={preview ? "#" : "/dashboard/plans"} className={primary}>
                Paketlərə bax <ArrowRight size={18} />
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
