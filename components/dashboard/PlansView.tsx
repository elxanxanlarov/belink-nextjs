"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarClock, Check, CreditCard, Crown, Gift, Hourglass, Loader2, PartyPopper, Receipt, X, XCircle } from "lucide-react";
import {
  EARLY_GIFT,
  FREE_TRIAL_DAYS,
  PLAN_MONTH_LABELS,
  SHOP_PLANS,
  includesCustomDesign,
  isPaidPlanId,
  isPlanMonths,
  planFeatures,
  planLimits,
  recommendPlan,
  type PaidPlanId,
  type PlanMonths,
  type ShopPlan,
} from "@/data/shopPlans";
import { customPlanWhatsappUrl, daysLeft, formatAzDate, resolvePlan } from "@/lib/shopPlan";
import { showToast } from "@/lib/swal";
import { PlanCards } from "@/components/dashboard/PlanCards";
import PromoCodeField from "@/components/promo/PromoCodeField";
import { usePromoCode } from "@/components/promo/usePromoCode";
import { PlanPaymentModal } from "@/components/dashboard/PlanPaymentModal";
import type { UserProfileData } from "@/types";
import type { CustomerPlanRequest } from "@/types/planRequest";

interface PlansViewProps {
  profile: UserProfileData;
  /** Admin önbaxışı: heç nə göndərilmir, heç nə yazılmır. */
  readOnly?: boolean;
  /** Sınaq başlayanda yeni paket vəziyyəti panelə ötürülür. */
  onProfileUpdated?: (updated: UserProfileData) => void;
  /** Admin simulyatoru: nümunə çek sorğuları və açıq ödəniş pəncərəsi; düymələr işləyir, amma heç nə göndərilmir. */
  preview?: PlansPreview;
}

export interface PlansPreview {
  requests?: CustomerPlanRequest[];
  checkout?: { plan: PaidPlanId; months: PlanMonths };
}

const requestTitle = (r: CustomerPlanRequest) =>
  `${isPaidPlanId(r.plan) ? SHOP_PLANS[r.plan].name : r.plan} paketi, ${
    isPlanMonths(r.months) ? PLAN_MONTH_LABELS[r.months] : `${r.months} ay`
  } — ${r.amount} AZN`;

interface PlanPaymentItem {
  id: string;
  plan: string;
  months: number;
  amount: number;
  startsAt: string;
  endsAt: string;
  createdAt: string;
}

const DAY_MS = 86_400_000;

type Tone = "green" | "amber" | "red" | "gray" | "gold";
const BADGE_TONES: Record<Tone, string> = {
  green: "bg-lime-300 text-[#0b2a20]",
  amber: "bg-amber-300 text-[#3a2a05]",
  red: "bg-red-500 text-white",
  gray: "bg-white/15 text-white",
  gold: "bg-amber-200 text-[#3a2a05]",
};

/** Paneldə göstərilən paket: sınaqda Standart, köhnə premiumda Pro imkanları açıqdır. */
function effectivePlan(profile: UserProfileData): ShopPlan {
  const { plan } = profile;
  if (plan.status === "lifetime") return SHOP_PLANS.pro;
  if (plan.status === "trial") return SHOP_PLANS.standard;
  return SHOP_PLANS[plan.plan];
}

function planTitle(profile: UserProfileData): string {
  const { plan } = profile;
  if (plan.status === "lifetime") return "Premium";
  if (plan.status === "trial") return "Standart · sınaq";
  return SHOP_PLANS[plan.plan].name;
}

function statusBadge(profile: UserProfileData): { label: string; tone: Tone } {
  switch (profile.plan.status) {
    case "active":
      return { label: "Aktiv", tone: "green" };
    case "grace":
      return { label: "Vaxtı bitib", tone: "red" };
    case "trial":
      return { label: "Ödənişsiz sınaq", tone: "amber" };
    case "lifetime":
      return { label: "Müddətsiz", tone: "gold" };
    default:
      return { label: "Aktiv", tone: "gray" };
  }
}

function statusText(profile: UserProfileData): string {
  const { plan } = profile;
  switch (plan.status) {
    case "lifetime":
      return "Premium mağaza: müddətsiz və limitsiz. Heç nə ödəmək lazım deyil.";
    case "active":
      return `${formatAzDate(plan.expiresAt)} tarixinədək aktivdir. Vaxtından əvvəl uzatsanız qalan günlər itmir.`;
    case "grace":
      return `Paketin vaxtı ${formatAzDate(plan.expiresAt)} tarixində bitib. ${formatAzDate(plan.graceEndsAt)} tarixinədək hər şey işləyir, sonra mağaza ödənişsiz paketə keçəcək.`;
    case "trial":
      return `${formatAzDate(plan.trialEndsAt)} tarixinədək Standart paketin bütün imkanları ödənişsiz açıqdır. Sonra mağaza ödənişsiz paketə (Klassik dizayn, ${SHOP_PLANS.free.limits.products} məhsul) keçəcək.`;
    case "legacyGrace":
      if (profile.productCount > SHOP_PLANS.free.limits.products) {
        return `Ödənişsiz paket. Bütün məhsullarınız ${formatAzDate(plan.graceEndsAt)} tarixinədək görünür.`;
      }
      return "Ödənişsiz paket. Daha çox məhsul, şablon və statistika üçün aşağıdan paket seçin.";
    default:
      return "Ödənişsiz paket. Daha çox məhsul, şablon və statistika üçün aşağıdan paket seçin.";
  }
}

/** Qalan müddət: sınaq üçün 14 gün, ödənişli paket üçün son ödənişin müddəti üzərindən zolaq. */
function remaining(profile: UserProfileData, payments: PlanPaymentItem[] | null) {
  const { plan } = profile;
  if (plan.status === "trial" && plan.trialEndsAt) {
    const left = daysLeft(plan.trialEndsAt);
    return { left, total: FREE_TRIAL_DAYS as number | null, label: "Sınağın bitməsinə", danger: left <= 3 };
  }
  if (plan.status === "grace" && plan.graceEndsAt) {
    return { left: daysLeft(plan.graceEndsAt), total: null, label: "Ödənişsiz paketə keçməyə", danger: true };
  }
  if (plan.status === "active" && plan.expiresAt) {
    const left = daysLeft(plan.expiresAt);
    const expires = new Date(plan.expiresAt).getTime();
    const current = payments?.find((p) => Math.abs(new Date(p.endsAt).getTime() - expires) < DAY_MS);
    const total = current
      ? Math.max(1, Math.round((new Date(current.endsAt).getTime() - new Date(current.startsAt).getTime()) / DAY_MS))
      : null;
    return { left, total, label: "Paketin bitməsinə", danger: left <= 7 };
  }
  return null;
}

function UsageBar({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const over = limit !== null && used > limit;
  const ratio = limit === null ? 0 : Math.min(1, used / limit);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold text-gray-600">{label}</span>
        <span className={`font-extrabold tabular-nums ${over ? "text-red-700" : "text-gray-900"}`}>
          {used} / {limit ?? "limitsiz"}
        </span>
      </div>
      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${over ? "bg-red-600" : "bg-[#1a7a4a]"}`}
          style={{ width: `${Math.max(ratio * 100, used > 0 && limit !== null ? 2 : 0)}%` }}
        />
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, children }: { icon: typeof Receipt; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-base font-extrabold text-gray-900">
      <Icon size={18} className="text-[#1a7a4a]" /> {children}
    </h3>
  );
}

export const PlansView: React.FC<PlansViewProps> = ({ profile, readOnly = false, onProfileUpdated, preview }) => {
  const { plan, productCount, categoryCount } = profile;
  const [payments, setPayments] = useState<PlanPaymentItem[] | null>(null);
  const [requests, setRequests] = useState<CustomerPlanRequest[]>(preview?.requests ?? []);
  const [checkout, setCheckout] = useState<{ plan: PaidPlanId; months: PlanMonths } | null>(preview?.checkout ?? null);
  const [trialLoading, setTrialLoading] = useState(false);
  /** Sınaq yenicə başlayıb: təbrik pəncərəsi bitmə tarixi ilə göstərilir. */
  const [trialWelcome, setTrialWelcome] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (readOnly) return;
    let cancelled = false;
    fetch("/api/user/plan", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled) return;
        setPayments(Array.isArray(data?.payments) ? data.payments : []);
        setRequests(Array.isArray(data?.requests) ? data.requests : []);
      })
      .catch(() => {
        if (!cancelled) setPayments([]);
      });
    return () => {
      cancelled = true;
    };
  }, [readOnly]);

  const pending = requests.find((r) => r.status === "pending" || r.status === "processing") ?? null;
  const lastRejected = !pending && requests[0]?.status === "rejected" ? requests[0] : null;

  const shown = effectivePlan(profile);
  const promoControl = usePromoCode({
    applied: plan.promo,
    preview: readOnly,
    onApplied: (promo, updated) => {
      onProfileUpdated?.({
        ...profile,
        plan: updated ?? { ...plan, promo, limits: plan.limits && planLimits(shown.id, promo) },
      });
      showToast("Promo kod tətbiq olundu", "success");
    },
  });
  const badge = statusBadge(profile);
  const left = remaining(profile, payments);
  const limits = plan.status === "lifetime" ? null : (plan.limits ?? planLimits(shown.id, plan.promo));
  const currentPaid: PaidPlanId | null =
    (plan.status === "active" || plan.status === "grace") && isPaidPlanId(plan.plan) ? plan.plan : null;
  const highlight: PaidPlanId = currentPaid ?? recommendPlan(productCount, categoryCount, plan.promo) ?? "pro";
  const features =
    plan.status === "lifetime" ? ["Limitsiz məhsul və kateqoriya", ...SHOP_PLANS.pro.features.slice(2)] : planFeatures(shown.id, plan.promo);

  // İlk müştərilərə 14 günlük sınaq yox, onlara özəl 2 aylıq hədiyyə göstərilir.
  const giftAvailable = Boolean(profile.giftAvailable);
  const canStartTrial = plan.trialAvailable && !giftAvailable && !currentPaid && plan.status !== "lifetime";

  const openCheckout = (id: PaidPlanId, months: PlanMonths) => {
    if (readOnly && !preview) return;
    if (pending) {
      showToast("Əvvəlki ödənişiniz hələ yoxlanılır", "info");
      return;
    }
    setCheckout({ plan: id, months });
  };

  const startTrial = async () => {
    if (preview && !trialLoading) {
      // Simulyator: sınaq bu andan başlamış kimi hesablanır, bazaya yazılmır.
      const now = new Date();
      const trialPlan = resolvePlan({ createdAt: now, trialStartedAt: now }, now, new Date(0).toISOString());
      onProfileUpdated?.({ ...profile, plan: trialPlan });
      setTrialWelcome(trialPlan.trialEndsAt ?? now.toISOString());
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (readOnly || trialLoading) return;
    setTrialLoading(true);
    try {
      const res = await fetch("/api/user/plan/trial", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.plan) throw new Error(data.error || "Sınaq başladılmadı.");
      onProfileUpdated?.({ ...profile, plan: data.plan });
      setTrialWelcome(data.plan.trialEndsAt ?? new Date().toISOString());
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Sınaq başladılmadı.", "error");
    } finally {
      setTrialLoading(false);
    }
  };

  const cancelPending = async () => {
    if (readOnly || cancelling) return;
    setCancelling(true);
    try {
      const res = await fetch("/api/user/plan", { method: "DELETE" });
      if (!res.ok) throw new Error();
      setRequests((prev) => prev.filter((r) => r.id !== pending?.id));
      showToast("Sorğu ləğv edildi", "success");
    } catch {
      showToast("Sorğu ləğv edilmədi", "error");
    } finally {
      setCancelling(false);
    }
  };

  const handleSubmitted = (request: CustomerPlanRequest) => {
    setRequests((prev) => [request, ...prev]);
    setCheckout(null);
    showToast("Çek göndərildi, yoxlanılır", "success");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToPlans = () => document.getElementById("plan-catalog")?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Cari paket */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0f5c37] via-[#1a7a4a] to-[#0b2a20] text-white p-5 sm:p-8">
        <div className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-lime-300/10 blur-2xl" aria-hidden />
        <div className="relative grid md:grid-cols-[1.3fr_1fr] gap-6 md:gap-10 md:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-white/70">Aktiv paketiniz</p>
              <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${BADGE_TONES[badge.tone]}`}>
                {badge.label}
              </span>
            </div>
            <h2 className="mt-2 flex items-center gap-2.5 text-3xl sm:text-4xl font-black tracking-tight">
              {shown.id === "pro" && <Crown size={28} className="text-amber-300 shrink-0" />}
              {planTitle(profile)}
            </h2>
            <p className="mt-2 text-sm text-white/80 leading-relaxed max-w-xl">{statusText(profile)}</p>
            {plan.status !== "lifetime" && (
              <button
                onClick={scrollToPlans}
                className="mt-5 min-h-11 px-5 rounded-full bg-white text-[#0b2a20] hover:bg-lime-100 text-sm font-bold transition-colors cursor-pointer"
              >
                {currentPaid ? "Uzat və ya paketi dəyiş" : "Paket seç"}
              </button>
            )}
          </div>

          {left && (
            <div className="rounded-2xl bg-white/10 border border-white/15 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm text-white/75">
                <CalendarClock size={16} /> {left.label}
              </div>
              <p className="mt-1 text-3xl font-black tabular-nums">
                {left.left} <span className="text-base font-bold text-white/70">gün</span>
              </p>
              {left.total !== null && (
                <div className="mt-3 h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${left.danger ? "bg-amber-300" : "bg-lime-300"}`}
                    style={{ width: `${Math.min(100, Math.max(3, (left.left / left.total) * 100))}%` }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {pending && (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 text-amber-950"
        >
          <Hourglass size={20} className="shrink-0 text-amber-600 hidden sm:block" />
          <p className="flex-1 text-sm font-semibold leading-relaxed">
            {requestTitle(pending)} üçün ödənişiniz yoxlanılır ({formatAzDate(pending.createdAt)}). Təsdiqlənən kimi paket
            burada aktiv görünəcək.
          </p>
          {pending.status === "pending" && (
            <button
              onClick={cancelPending}
              disabled={cancelling}
              className="shrink-0 min-h-10 px-4 rounded-full bg-white border border-amber-200 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              Ləğv et
            </button>
          )}
        </div>
      )}

      {lastRejected && (
        <div role="status" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 flex gap-3 text-red-950">
          <XCircle size={20} className="shrink-0 text-red-600 mt-0.5" />
          <p className="text-sm font-semibold leading-relaxed">
            {requestTitle(lastRejected)} üçün göndərdiyiniz çek təsdiqlənmədi
            {lastRejected.note ? `: ${lastRejected.note}` : "."} Yenidən göndərə və ya bizimlə əlaqə saxlaya bilərsiniz.
          </p>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-5 sm:gap-6">
        <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 flex flex-col gap-4">
          <SectionTitle icon={Receipt}>İstifadə</SectionTitle>
          <UsageBar label="Məhsul" used={productCount} limit={limits?.products ?? null} />
          <UsageBar label="Kateqoriya" used={categoryCount} limit={limits?.categories ?? null} />
          <div className="flex items-baseline justify-between text-sm">
            <span className="font-semibold text-gray-600">Hər məhsula şəkil</span>
            <span className="font-extrabold text-gray-900 tabular-nums">
              {limits ? `${limits.images}-ə qədər` : "limitsiz"}
            </span>
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 flex flex-col gap-4">
          <SectionTitle icon={Check}>Paketinizə daxildir</SectionTitle>
          <ul className="flex flex-col gap-2.5">
            {features.map((feature) => (
              <li key={feature} className="flex gap-2.5 text-sm text-gray-700 leading-relaxed">
                <Check size={16} className="shrink-0 mt-0.5 text-[#1a7a4a]" strokeWidth={3} />
                {feature}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {!readOnly && payments && payments.length > 0 && (
        <section className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-7 flex flex-col gap-2">
          <SectionTitle icon={Receipt}>Ödənişlərim</SectionTitle>
          <ul className="divide-y divide-gray-100">
            {payments.map((p) => (
              <li key={p.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-gray-900">
                    {isPaidPlanId(p.plan) ? SHOP_PLANS[p.plan].name : p.plan} ·{" "}
                    {isPlanMonths(p.months) ? PLAN_MONTH_LABELS[p.months] : `${p.months} ay`}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatAzDate(p.startsAt)} — {formatAzDate(p.endsAt)}
                  </p>
                </div>
                <span className="shrink-0 text-sm font-extrabold text-gray-900 tabular-nums">{p.amount} AZN</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {plan.status !== "lifetime" && (
        <section id="plan-catalog" className="scroll-mt-24 flex flex-col gap-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-gray-900">Bütün paketlər</h2>
            <p className="text-sm text-gray-500 mt-1">
              Müddəti seçin, karta ödəyin və çeki yükləyin: təsdiqlənən kimi paket aktiv olur.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 w-full max-w-xl">
            <PromoCodeField control={promoControl} withButton standardActive={shown.id === "pro" ? undefined : shown.id === "standard"} />
          </div>

          <PlanCards
            highlight={giftAvailable && !currentPaid ? "standard" : highlight}
            offer={giftAvailable ? "gift" : canStartTrial ? "trial" : null}
            promo={plan.promo}
            renderAction={(id, months) => {
              if (id === "free") {
                return (
                  <p className="min-h-12 flex items-center justify-center text-sm font-bold text-gray-500">
                    {currentPaid ? "Paket bitəndə avtomatik" : "Cari paket"}
                  </p>
                );
              }
              const giftHere = giftAvailable && id === "standard";
              const trialHere = canStartTrial && id === "standard";
              const primaryClass = "bg-[#1a7a4a] hover:bg-[#156040] text-white";
              const secondaryClass = "bg-gray-100 hover:bg-gray-200 text-gray-900";
              return (
                <div className="flex flex-col gap-3">
                  {includesCustomDesign(id) && (
                    <p className="text-xs text-gray-500 text-center leading-relaxed">
                      Özəl dizayn daxildir: materialları göndərəndən sonra 24 saata hazır olur.
                    </p>
                  )}
                  {giftHere && (
                    <Link
                      href="/hediyye"
                      onClick={(e) => readOnly && e.preventDefault()}
                      className={`min-h-12 px-5 rounded-full inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors ${primaryClass}`}
                    >
                      <Gift size={17} /> {EARLY_GIFT.months} ay hədiyyəni aktiv et
                    </Link>
                  )}
                  {trialHere && (
                    <button
                      onClick={startTrial}
                      disabled={trialLoading || (readOnly && !preview)}
                      className={`min-h-12 px-5 rounded-full inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors cursor-pointer disabled:opacity-60 ${primaryClass}`}
                    >
                      {trialLoading ? <Loader2 size={17} className="animate-spin" /> : <Gift size={17} />}
                      {FREE_TRIAL_DAYS} gün ödənişsiz əldə et
                    </button>
                  )}
                  <button
                    onClick={() => openCheckout(id, months)}
                    disabled={readOnly && !preview}
                    className={`min-h-12 px-5 rounded-full inline-flex items-center justify-center gap-2 text-sm font-bold transition-colors cursor-pointer disabled:cursor-default ${
                      id === highlight && !trialHere && !giftHere ? primaryClass : secondaryClass
                    }`}
                  >
                    <CreditCard size={17} />
                    {pending ? "Ödəniş yoxlanılır" : currentPaid === id ? "Paketi uzat" : trialHere || giftHere ? "İndi al" : "Sifariş et"}
                  </button>
                </div>
              );
            }}
          />

          <p className="text-sm text-gray-600 text-center">
            500-dən çox məhsulunuz var?{" "}
            <a
              href={customPlanWhatsappUrl(profile)}
              onClick={(e) => readOnly && e.preventDefault()}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[#1a7a4a] hover:underline"
            >
              Bizimlə əlaqə saxlayın
            </a>
          </p>
        </section>
      )}

      {checkout && (
        <PlanPaymentModal
          plan={checkout.plan}
          months={checkout.months}
          discountPercent={plan.promo?.discountPercent}
          onClose={() => setCheckout(null)}
          onSubmitted={handleSubmitted}
          preview={Boolean(preview)}
        />
      )}

      {trialWelcome && <TrialWelcomeModal endsAt={trialWelcome} preview={Boolean(preview)} onClose={() => setTrialWelcome(null)} />}
    </div>
  );
};

/** "14 gün ödənişsiz əldə et" basılandan sonra: təbrik, bitmə tarixi və nələrin açıldığı. */
function TrialWelcomeModal({ endsAt, preview, onClose }: { endsAt: string; preview: boolean; onClose: () => void }) {
  const standard = SHOP_PLANS.standard;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="trial-welcome-title">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative w-full sm:max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] animate-in fade-in slide-in-from-bottom-4 duration-200">
        <button type="button" onClick={onClose} aria-label="Bağla" className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center cursor-pointer">
          <X size={17} />
        </button>
        <div className="flex flex-col items-center text-center gap-3">
          <span className="w-16 h-16 rounded-2xl bg-emerald-50 text-[#1a7a4a] flex items-center justify-center">
            <PartyPopper size={30} />
          </span>
          <h2 id="trial-welcome-title" className="text-xl sm:text-2xl font-extrabold text-gray-900">Təbriklər! 🎉</h2>
          <p className="text-sm text-gray-600">
            Siz <strong className="text-gray-900">{standard.name} paketi {FREE_TRIAL_DAYS} gün ödənişsiz</strong> əldə etdiniz.
            <br />
            <span className="text-[#1a7a4a] font-bold">{formatAzDate(endsAt)}</span> tarixinədək bütün imkanlar açıqdır.
          </p>
        </div>
        <ul className="mt-5 flex flex-col gap-2 rounded-2xl bg-emerald-50/60 border border-emerald-100 p-4 text-sm text-gray-700">
          {standard.features.slice(0, 4).map((f) => (
            <li key={f} className="flex gap-2">
              <Check size={16} className="shrink-0 mt-0.5 text-[#1a7a4a]" /> <span>{f}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-gray-500 text-center">
          Sınaq bitəndə heç nə silinmir: mağaza ödənişsiz paketə keçir, istəsəniz paketi alıb davam edə bilərsiniz.
        </p>
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <Link
            href="/dashboard/design?setup=1"
            onClick={(e) => {
              if (preview) e.preventDefault();
              onClose();
            }}
            className="flex-1 min-h-12 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md shadow-emerald-200"
          >
            <Crown size={16} /> Şablon seç
          </Link>
          <button type="button" onClick={onClose} className="flex-1 min-h-12 rounded-full border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-50 cursor-pointer">
            Davam et
          </button>
        </div>
      </div>
    </div>
  );
}

export default PlansView;
