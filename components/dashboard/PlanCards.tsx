"use client";

import React, { useState } from "react";
import { Check, Clock, Gift, Minus, Sparkles } from "lucide-react";
import {
  PLAN_MONTHS,
  PLAN_MONTH_LABELS,
  CUSTOM_DESIGN_GIFT,
  EARLY_GIFT,
  FREE_TRIAL_DAYS,
  SHOP_PLANS,
  includesCustomDesign,
  planFeatures,
  planLimits,
  planOfferLabel,
  planPrice,
  planSaving,
  type PaidPlanId,
  type PlanId,
  type PlanMonths,
  type PlanOffer,
  type PlanPromo,
} from "@/data/shopPlans";

interface PlanCardsProps {
  /** Vurğulanan paket. */
  highlight: PlanId;
  /**
   * Paketin düyməsi. `primary`: telefonda seçilmiş paketin əsas (tam enli, parlaq) düyməsidir.
   */
  renderAction: (planId: PlanId, months: PlanMonths, options?: { primary?: boolean }) => React.ReactNode;
  /** picker: telefonda müqayisəli seçim paneli; stack: telefonda kartlar alt-alta, müddət seçimi ekranın altında sabit. */
  layout?: "picker" | "stack";
  /** Standart kartının nişanı: 14 gün sınaq və ya ilk müştərilərə 2 ay hədiyyə; `null` — təklif yoxdur. */
  offer?: PlanOffer | null;
  /** Müştərinin promo kodu: Standartın məhsul sayı və qiymətlər buna görə göstərilir. */
  promo?: PlanPromo | null;
}

const PLAN_ORDER: PlanId[] = ["free", "standard", "pro"];

const priceOf = (id: PlanId, months: PlanMonths, promo?: PlanPromo | null) =>
  SHOP_PLANS[id].prices ? planPrice(id as PaidPlanId, months, promo?.discountPercent) : 0;
const savingOf = (id: PlanId, months: PlanMonths, promo?: PlanPromo | null) =>
  SHOP_PLANS[id].prices ? planSaving(id as PaidPlanId, months, promo?.discountPercent) : 0;

/** Müqayisə cədvəli: true = var, false = yox, mətn = məhdud dəyər. Rəqəmlər SHOP_PLANS-dan gəlir. */
type Cell = boolean | string;
const comparisonRows = (offer?: PlanOffer | null, promo?: PlanPromo | null): { label: string; cells: Record<PlanId, Cell> }[] => [
  {
    label: "Məhsul",
    cells: {
      free: String(SHOP_PLANS.free.limits.products),
      standard: String(planLimits("standard", promo).products),
      pro: String(SHOP_PLANS.pro.limits.products),
    },
  },
  {
    label: "Kateqoriya",
    cells: {
      free: String(SHOP_PLANS.free.limits.categories),
      standard: String(SHOP_PLANS.standard.limits.categories),
      pro: String(SHOP_PLANS.pro.limits.categories),
    },
  },
  {
    label: "Hər məhsula şəkil",
    cells: {
      free: String(SHOP_PLANS.free.limits.images),
      standard: String(SHOP_PLANS.standard.limits.images),
      pro: String(SHOP_PLANS.pro.limits.images),
    },
  },
  { label: "Səbət və WhatsApp sifarişi", cells: { free: true, standard: true, pro: true } },
  { label: "Bütün şablon və rənglər", cells: { free: false, standard: true, pro: true } },
  { label: "Reklam bannerləri", cells: { free: false, standard: true, pro: true } },
  { label: "Statistika", cells: { free: "7 gün", standard: "30 gün", pro: "12 ay" } },
  ...(offer
    ? [
        {
          label: offer === "trial" ? `${FREE_TRIAL_DAYS} gün ödənişsiz sınaq` : `Sizə özəl ${EARLY_GIFT.months} ay hədiyyə`,
          cells: { free: false, standard: true, pro: false },
        },
      ]
    : []),
  { label: "Ən çox baxılan məhsullar", cells: { free: false, standard: "Top 5", pro: "Hamısı" } },
  { label: "Müştəri haradan gəlir", cells: { free: false, standard: false, pro: true } },
  { label: "Özəl dizayn hədiyyə", cells: { free: false, standard: false, pro: true } },
];

/** Müddət seçimi və paketlər: telefonda müqayisəli seçim paneli, kompüterdə üç kart. */
export const PlanCards: React.FC<PlanCardsProps> = ({ highlight, renderAction, layout = "picker", offer = null, promo = null }) => {
  const [months, setMonths] = useState<PlanMonths>(6);
  const view = { highlight, months, setMonths, renderAction, offer, promo };

  return (
    <>
      {layout === "stack" ? <MobilePlanStack {...view} /> : <MobilePlanPicker {...view} />}
      <DesktopPlanGrid {...view} />
    </>
  );
};

interface ViewProps extends PlanCardsProps {
  months: PlanMonths;
  setMonths: (m: PlanMonths) => void;
}

/** Standartın aylıq qiymətə görə endirim faizi (müddət düymələrində göstərilir). */
const discountPercent = (months: PlanMonths) => {
  const full = planPrice("standard", 1) * months;
  return Math.round((planSaving("standard", months) / full) * 100);
};

/**
 * Telefon (stack): paket kartları alt-alta; müddət seçimi ekranın altında sabit paneldə, baş barmaqla rahat çatılır.
 * Səhifə aşağıda panel hündürlüyü qədər boşluq saxlamalıdır (məs. pb-40 md:pb-…), yoxsa son blok panelin altında qalar.
 */
function MobilePlanStack({ highlight, months, setMonths, renderAction, offer, promo }: ViewProps) {
  const maxSaving = Math.max(...PLAN_ORDER.map((id) => savingOf(id, months, promo)));

  return (
    <div className="md:hidden">
      <div className="flex flex-col gap-4">
        {PLAN_ORDER.map((id) => (
          <PlanCard key={id} id={id} months={months} highlight={highlight} renderAction={renderAction} offer={offer} promo={promo} />
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200/80 bg-white/90 backdrop-blur-xl shadow-[0_-12px_30px_-18px_rgba(11,42,32,0.35)] px-4 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md">
          <div className="flex items-center justify-between px-1 pb-2 text-xs">
            <span className="font-bold text-gray-500">Müddət seç</span>
            <span key={months} className="font-extrabold text-[#1a7a4a] animate-[tpl-fade-in_.3s_ease-out_both]">
              {maxSaving > 0 ? `${maxSaving} AZN-ə qədər qənaət` : "Aylıq ödəniş"}
            </span>
          </div>
          <div role="group" aria-label="Paket müddəti" className="grid grid-cols-4 gap-1 rounded-2xl bg-gray-100 p-1">
            {PLAN_MONTHS.map((m) => {
              const on = months === m;
              const pct = discountPercent(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonths(m)}
                  aria-pressed={on}
                  className={`flex min-h-12 flex-col items-center justify-center rounded-xl transition-all duration-200 cursor-pointer active:scale-95 ${
                    on ? "bg-[#1a7a4a] text-white shadow-[0_8px_18px_-8px_rgba(26,122,74,0.8)]" : "text-gray-700"
                  }`}
                >
                  <span className="text-sm font-extrabold leading-none">{PLAN_MONTH_LABELS[m]}</span>
                  <span className={`mt-1 text-[10px] font-bold leading-none ${on ? "text-lime-200" : pct > 0 ? "text-[#1a7a4a]" : "text-gray-400"}`}>
                    {pct > 0 ? `−${pct}%` : "aylıq"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Bir paket kartı: ad, qiymət, imkanlar, Pro-da hədiyyə və düymə. Telefonda (stack) və kompüterdə eynidir. */
function PlanCard({
  id,
  months,
  highlight,
  renderAction,
  offer,
  promo,
}: {
  id: PlanId;
  months: PlanMonths;
  highlight: PlanId;
  renderAction: PlanCardsProps["renderAction"];
  offer?: PlanOffer | null;
  promo?: PlanPromo | null;
}) {
  const plan = SHOP_PLANS[id];
  const isHighlight = id === highlight;
  const price = priceOf(id, months, promo);
  const saving = savingOf(id, months, promo);
  const badge = offer && id === "standard" ? planOfferLabel(offer) : null;

  return (
    <section
      aria-label={`${plan.name} paketi`}
      className={`relative rounded-3xl bg-white p-5 md:p-6 flex flex-col gap-4 md:gap-5 border-2 ${
        isHighlight
          ? "border-[#1a7a4a] shadow-[0_24px_50px_-28px_rgba(26,122,74,0.55)]"
          : "border-gray-100 shadow-[0_18px_40px_-30px_rgba(15,23,42,0.35)]"
      }`}
    >
      {(isHighlight || badge) && (
        <div className="absolute -top-3 left-5 flex gap-1.5">
          {isHighlight && (
            <span className="rounded-full bg-[#1a7a4a] px-2.5 py-1 text-[11px] font-extrabold text-white">Populyar</span>
          )}
          {badge && (
            <span className="rounded-full bg-lime-300 px-2.5 py-1 text-[11px] font-extrabold text-[#0b2a20]">
              {badge}
            </span>
          )}
        </div>
      )}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-extrabold text-gray-900">{plan.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">{plan.tagline}</p>
        </div>
        <div key={`${id}-${months}`} className="shrink-0 text-right md:hidden animate-[tpl-fade-in_.3s_ease-out_both]">
          <p className="text-3xl font-black tabular-nums leading-none text-gray-900">
            {price} <span className="text-sm font-bold">AZN</span>
          </p>
          <p className="mt-1 text-[11px] font-semibold text-gray-500">{plan.prices ? PLAN_MONTH_LABELS[months] : "həmişəlik"}</p>
        </div>
      </div>

      {saving > 0 && (
        <p className="md:hidden -mt-2 self-start rounded-full bg-[#e3f4e9] px-2.5 py-1 text-[11px] font-extrabold text-[#1a7a4a]">
          {saving} AZN qənaət · ayda {Math.round((price / months) * 10) / 10} AZN
        </p>
      )}

      <div className="hidden md:block min-h-16">
        <p className="flex items-baseline gap-1.5 text-gray-900">
          <span className="text-4xl font-black tracking-tight tabular-nums">{price}</span>
          <span className="text-base font-bold">AZN</span>
          {plan.prices && <span className="text-sm text-gray-500">/ {PLAN_MONTH_LABELS[months]}</span>}
        </p>
        {saving > 0 && <p className="text-xs font-bold text-[#1a7a4a] mt-1">{saving} AZN qənaət</p>}
      </div>

      <ul className="flex flex-col gap-2.5 flex-1">
        {planFeatures(id, promo).map((feature) => (
          <li key={feature} className="flex items-start gap-2.5 text-sm text-gray-700 leading-snug">
            <Check size={16} strokeWidth={2.5} className="shrink-0 mt-0.5 text-[#1a7a4a]" />
            {feature}
          </li>
        ))}
      </ul>

      {id === "pro" && <CustomDesignGift active={includesCustomDesign("pro")} />}

      <div className="[&>*]:w-full flex flex-col">{renderAction(id, months)}</div>
    </section>
  );
}

/** Telefon: yuxarıda tünd yaşıl panel (paket + müddət), altında müqayisə cədvəli və tək əsas düymə. */
function MobilePlanPicker({ highlight, months, setMonths, renderAction, offer, promo }: ViewProps) {
  const [selected, setSelected] = useState<PlanId>(highlight);
  const plan = SHOP_PLANS[selected];
  const price = priceOf(selected, months, promo);
  const saving = savingOf(selected, months, promo);
  const rows = comparisonRows(offer, promo);

  return (
    <div className="md:hidden overflow-hidden rounded-[28px] bg-white shadow-[0_30px_60px_-30px_rgba(11,42,32,0.55)] ring-1 ring-black/5">
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0b2a20] via-[#124a35] to-[#1a7a4a] px-4 pt-5 pb-6 text-white">
        {/* Dekorativ dalğalı xətlər */}
        <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12]" viewBox="0 0 400 300" preserveAspectRatio="none">
          <path d="M-20 60 C 80 10, 160 120, 260 60 S 420 40, 440 90" fill="none" stroke="white" strokeWidth="1.5" />
          <path d="M-20 150 C 60 100, 180 210, 280 140 S 400 120, 440 170" fill="none" stroke="white" strokeWidth="1.5" />
          <path d="M-20 240 C 90 190, 170 290, 290 230 S 410 210, 440 260" fill="none" stroke="white" strokeWidth="1.5" />
        </svg>
        <span aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-300/20 blur-2xl" />

        <div role="radiogroup" aria-label="Paket seç" className="relative grid grid-cols-3 gap-2">
          {PLAN_ORDER.map((id) => {
            const on = id === selected;
            const itemSaving = savingOf(id, months, promo);
            const badge = id === highlight ? "Populyar" : itemSaving > 0 ? `-${itemSaving} AZN` : null;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setSelected(id)}
                className={`relative flex flex-col items-center rounded-2xl px-1.5 pt-4 pb-3 text-center transition-all duration-200 cursor-pointer ${
                  on
                    ? "bg-white text-gray-900 shadow-[0_14px_30px_-14px_rgba(0,0,0,0.55)] scale-[1.03]"
                    : "bg-white/10 text-white ring-1 ring-white/15 hover:bg-white/15"
                }`}
              >
                {badge && (
                  <span
                    className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      id === highlight ? "bg-lime-300 text-[#0b2a20]" : "bg-amber-300 text-[#3a2a05]"
                    }`}
                  >
                    {badge}
                  </span>
                )}
                <span className={`text-xs font-bold ${on ? "text-gray-500" : "text-white/70"}`}>{SHOP_PLANS[id].name}</span>
                <span className="mt-1 text-xl font-black tabular-nums leading-none">{priceOf(id, months, promo)}</span>
                <span className={`mt-1 text-[10px] font-semibold ${on ? "text-gray-400" : "text-white/55"}`}>
                  {SHOP_PLANS[id].prices ? `AZN / ${PLAN_MONTH_LABELS[months]}` : "AZN"}
                </span>
                {on && <span className="mt-2 h-1 w-8 rounded-full bg-[#1a7a4a]" aria-hidden />}
              </button>
            );
          })}
        </div>

        <div role="group" aria-label="Paket müddəti" className="relative mt-4 grid grid-cols-4 rounded-full bg-black/20 p-1 ring-1 ring-white/10">
          {PLAN_MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMonths(m)}
              aria-pressed={months === m}
              className={`min-h-10 rounded-full text-[13px] font-bold transition-colors cursor-pointer ${
                months === m ? "bg-white text-[#0b2a20] shadow-sm" : "text-white/75"
              }`}
            >
              {PLAN_MONTH_LABELS[m]}
            </button>
          ))}
        </div>

        <div className="relative mt-5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-lg font-extrabold leading-tight">{plan.name}</p>
            <p className="text-xs text-white/70">{plan.tagline}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-3xl font-black tabular-nums leading-none">
              {price} <span className="text-sm font-bold">AZN</span>
            </p>
            {saving > 0 ? (
              <p className="mt-1.5 inline-block rounded-full bg-lime-300 px-2 py-0.5 text-[11px] font-extrabold text-[#0b2a20]">
                {saving} AZN qənaət
              </p>
            ) : (
              <p className="mt-1 text-[11px] text-white/60">{plan.prices ? PLAN_MONTH_LABELS[months] : "Həmişəlik ödənişsiz"}</p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pt-4 pb-5">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles size={15} className="text-[#1a7a4a]" />
          <p className="text-sm font-extrabold text-gray-900">Paketləri müqayisə et</p>
        </div>

        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="text-[11px] text-gray-500">
              <th className="py-2 text-left font-semibold">İmkanlar</th>
              {PLAN_ORDER.map((id) => (
                <th
                  key={id}
                  className={`w-[58px] py-2 text-center font-bold transition-colors ${
                    id === selected ? "rounded-t-xl bg-[#e3f4e9] text-[#1a7a4a]" : ""
                  }`}
                >
                  {SHOP_PLANS[id].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={row.label} className="border-t border-gray-100">
                <td className="py-2.5 pr-2 text-gray-700 leading-snug">{row.label}</td>
                {PLAN_ORDER.map((id) => (
                  <td
                    key={id}
                    className={`text-center align-middle transition-colors ${id === selected ? "bg-[#e3f4e9]" : ""} ${
                      id === selected && i === rows.length - 1 ? "rounded-b-xl" : ""
                    }`}
                  >
                    <CellMark value={row.cells[id]} on={id === selected} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {selected === "pro" && includesCustomDesign("pro") && (
          <div className="mt-4">
            <CustomDesignGift active />
          </div>
        )}

        <div className="mt-5 [&>*]:w-full">{renderAction(selected, months, { primary: true })}</div>
        <p className="mt-3 text-center text-[11px] text-gray-400">
          {plan.prices ? "Sifariş WhatsApp vasitəsilə təsdiqlənir." : "Kart tələb olunmur."}
        </p>
      </div>
    </div>
  );
}

function CellMark({ value, on }: { value: Cell; on: boolean }) {
  if (value === true) {
    return (
      <span className={`mx-auto flex h-5 w-5 items-center justify-center rounded-full ${on ? "bg-[#1a7a4a] text-white" : "bg-emerald-100 text-[#1a7a4a]"}`}>
        <Check size={12} strokeWidth={3} />
        <span className="sr-only">var</span>
      </span>
    );
  }
  if (value === false) {
    return (
      <span className="mx-auto flex h-5 w-5 items-center justify-center rounded-full ring-1 ring-gray-300 text-gray-400">
        <Minus size={11} strokeWidth={3} />
        <span className="sr-only">yoxdur</span>
      </span>
    );
  }
  return <span className={`text-[11.5px] font-bold tabular-nums ${on ? "text-[#0b2a20]" : "text-gray-600"}`}>{value}</span>;
}

/** Kompüter: müddət seçimi və üç paket kartı yan-yana. */
function DesktopPlanGrid({ highlight, months, setMonths, renderAction, offer, promo }: ViewProps) {
  return (
    <div className="hidden md:flex flex-col gap-6">
      <div role="group" aria-label="Paket müddəti" className="self-center inline-flex bg-gray-100 p-1 rounded-full">
        {PLAN_MONTHS.map((m) => (
          <button
            key={m}
            onClick={() => setMonths(m)}
            aria-pressed={months === m}
            className={`min-h-11 px-7 rounded-full text-sm font-bold transition-colors cursor-pointer ${
              months === m ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"
            }`}
          >
            {PLAN_MONTH_LABELS[m]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4 pt-3">
        {PLAN_ORDER.map((id) => (
          <PlanCard key={id} id={id} months={months} highlight={highlight} renderAction={renderAction} offer={offer} promo={promo} />
        ))}
      </div>
    </div>
  );
}

/** Pro paketin hədiyyəsi: özəl dizayn. */
function CustomDesignGift({ active }: { active: boolean }) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-3.5 md:p-4 transition-all duration-300 ${
        active
          ? "bg-gradient-to-br from-amber-50 via-rose-50 to-emerald-50 ring-1 ring-amber-200 shadow-[0_12px_30px_-18px_rgba(217,119,6,0.6)]"
          : "bg-gray-50 ring-1 ring-gray-100"
      }`}
    >
      {/* Hədiyyə lenti */}
      <span aria-hidden className={`absolute inset-y-0 right-8 w-2 ${active ? "bg-rose-300/50" : "bg-gray-200/60"}`} />
      <span aria-hidden className={`absolute inset-x-0 top-9 h-2 ${active ? "bg-rose-300/40" : "bg-gray-200/50"}`} />

      <div className="relative flex items-start gap-3">
        <span
          className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
            active ? "bg-gradient-to-br from-amber-400 to-rose-500 text-white shadow-md" : "bg-white text-gray-400 ring-1 ring-gray-200"
          }`}
        >
          <Gift size={20} />
        </span>
        <div className="min-w-0">
          <p className={`text-sm font-extrabold leading-tight ${active ? "text-gray-900" : "text-gray-500"}`}>{CUSTOM_DESIGN_GIFT.title}</p>
          <p className={`mt-1 text-xs leading-relaxed hidden md:block ${active ? "text-gray-600" : "text-gray-400"}`}>{CUSTOM_DESIGN_GIFT.text}</p>
          <p className={`mt-0.5 text-xs leading-snug md:hidden ${active ? "text-gray-600" : "text-gray-400"}`}>Mağazanıza uyğun dizayn 24 saatda sıfırdan yığılır.</p>
        </div>
      </div>

      <div className="relative mt-3 flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold ${
            active ? "bg-white text-amber-700 ring-1 ring-amber-200" : "bg-white text-gray-400 ring-1 ring-gray-200"
          }`}
        >
          <Clock size={12} /> 24 saatda hazır
        </span>
        <span className={`text-[11px] font-semibold ${active ? "text-emerald-700" : "text-gray-400"}`}>
          {active ? "✓ Bu paketə daxildir" : CUSTOM_DESIGN_GIFT.condition}
        </span>
      </div>
    </div>
  );
}

export default PlanCards;
