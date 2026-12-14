"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Gift, Loader2, X } from "lucide-react";
import Swal from "sweetalert2";
import {
  EARLY_GIFT,
  GIFT_STAFF,
  PAID_PLANS,
  PLAN_MONTHS,
  PLAN_MONTH_LABELS,
  SHOP_PLANS,
  planLimits,
  planPrice,
  type PaidPlanId,
  type PlanId,
  type PlanMonths,
} from "@/data/shopPlans";
import { BAKU_OFFSET_MS, addMonths, formatAzDate, nextPlanPeriod, type ResolvedPlan } from "@/lib/shopPlan";
import { describePromo, promoLabel } from "@/lib/promo";
import { showToast } from "@/lib/swal";
import type { CustomerUserItem, PlanPaymentItem } from "@/types";

interface CustomerPlanModalProps {
  customer: CustomerUserItem;
  onClose: () => void;
  onUpdated: (id: string, plan: ResolvedPlan) => void;
}

const chip = (active: boolean) =>
  `flex-1 min-h-11 px-3 rounded-full text-sm font-bold border transition-colors cursor-pointer ${
    active ? "bg-[#1a7a4a] border-[#1a7a4a] text-white" : "bg-white border-gray-200 text-gray-800 hover:border-[#1a7a4a]"
  }`;

const outlineBtn =
  "min-h-11 px-4 rounded-full border border-gray-200 text-sm font-bold text-gray-800 hover:bg-gray-50 transition-colors cursor-pointer disabled:opacity-50";

/** Bakı günü → input[type=date] dəyəri. */
const toDateInput = (iso: string | null) =>
  iso ? new Date(new Date(iso).getTime() + BAKU_OFFSET_MS).toISOString().slice(0, 10) : "";

async function fetchPayments(userId: string): Promise<PlanPaymentItem[]> {
  const res = await fetch(`/api/admin/customers/${userId}`);
  if (!res.ok) throw new Error();
  return (await res.json()).payments;
}

export const CustomerPlanModal: React.FC<CustomerPlanModalProps> = ({ customer, onClose, onUpdated }) => {
  const { plan } = customer;
  const isLifetime = plan.status === "lifetime";
  const hasPaid = plan.status === "active" || plan.status === "grace";
  const discount = plan.promo?.discountPercent ?? 0;

  const [planId, setPlanId] = useState<PaidPlanId>(
    hasPaid ? (plan.plan as PaidPlanId) : customer.productCount > planLimits("standard", plan.promo).products ? "pro" : "standard"
  );
  const [months, setMonths] = useState<PlanMonths>(1);
  const [amount, setAmount] = useState(String(planPrice(planId, 1, discount)));
  const [expiry, setExpiry] = useState(toDateInput(plan.expiresAt));
  const [confirmLifetime, setConfirmLifetime] = useState(false);
  const [busy, setBusy] = useState(false);
  const [payments, setPayments] = useState<PlanPaymentItem[] | null>(null);
  const [paymentsFailed, setPaymentsFailed] = useState(false);

  const loadPayments = useCallback(
    () =>
      fetchPayments(customer.id)
        .then(setPayments)
        .catch(() => setPaymentsFailed(true)),
    [customer.id]
  );

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = (nextPlan: PaidPlanId, nextMonths: PlanMonths) => {
    setPlanId(nextPlan);
    setMonths(nextMonths);
    setAmount(String(planPrice(nextPlan, nextMonths, discount)));
  };

  const send = async (payload: Record<string, unknown>, message: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, confirmLifetime }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error || "Dəyişikliyi yadda saxlamaq mümkün olmadı.");
      onUpdated(customer.id, data.plan);
      setExpiry(toDateInput(data.plan.expiresAt));
      setConfirmLifetime(false);
      showToast(message, "success");
      await loadPayments();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xəta baş verdi", "error");
    } finally {
      setBusy(false);
    }
  };

  // Pro paketi hədiyyə Standarta endirərdi, müddətsiz premiuma isə lazım deyil.
  const canGift = !isLifetime && !(plan.status === "active" && plan.plan === "pro");
  const lastGift = payments?.find((p) => p.staffEmail?.startsWith(GIFT_STAFF)) ?? null;
  const giftEndsAt = addMonths(
    plan.status === "active" && plan.plan === EARLY_GIFT.plan && plan.expiresAt ? new Date(plan.expiresAt) : new Date(),
    EARLY_GIFT.months
  );

  const giveGift = async () => {
    const { isConfirmed } = await Swal.fire({
      title: lastGift ? "Yenidən hədiyyə verilsin?" : `${EARLY_GIFT.months} ay hədiyyə verilsin?`,
      text: `${lastGift ? `Bu müştəri ${formatAzDate(lastGift.createdAt)} tarixində hədiyyə alıb. ` : ""}Standart paket ${formatAzDate(giftEndsAt)} tarixinədək ödənişsiz aktiv olacaq.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Bəli, aktiv et",
      cancelButtonText: "Ləğv et",
      confirmButtonColor: "#1a7a4a",
    });
    if (isConfirmed) await send({ action: "gift", repeat: lastGift !== null }, "Hədiyyə aktiv edildi");
  };

  const locked = busy || (isLifetime && !confirmLifetime);
  const period = nextPlanPeriod({ plan: hasPaid ? plan.plan : null, planExpiresAt: plan.expiresAt }, planId, months);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4" role="dialog" aria-modal="true" aria-label="Paket">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-7 flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-lg font-extrabold text-gray-900 truncate">
              {customer.shopName || customer.name || "Mağaza"}
            </h3>
            <p className="text-sm text-gray-600 mt-0.5">
              {isLifetime ? "Müddətsiz premium" : SHOP_PLANS[plan.plan].name}
              {plan.expiresAt && !isLifetime && `, ${formatAzDate(plan.expiresAt)}`} · {customer.productCount} məhsul,{" "}
              {customer.categoryCount} kateqoriya
            </p>
            {plan.promo && (
              <p className="text-sm font-semibold text-[#1a7a4a] mt-0.5">
                Promo kod {promoLabel(plan.promo.code)}: {describePromo(plan.promo)}
              </p>
            )}
          </div>
          <button onClick={onClose} aria-label="Bağla" className="p-2 -mr-2 rounded-full text-gray-500 hover:bg-gray-100 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        {isLifetime && (
          <label className="flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-950 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmLifetime}
              onChange={(e) => setConfirmLifetime(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#1a7a4a]"
            />
            <span>
              Bu mağaza müddətsiz və limitsiz premiumdur. Dəyişsəniz müddətsiz hüququ itəcək. <strong>Təsdiq edirəm.</strong>
            </span>
          </label>
        )}

        {canGift && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold text-gray-900">{EARLY_GIFT.months} ay Standart hədiyyə</p>
              <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                {lastGift
                  ? `${formatAzDate(lastGift.createdAt)} tarixində verilib.`
                  : `Ödənişsiz, ${formatAzDate(giftEndsAt)} tarixinədək aktiv olacaq.`}
              </p>
            </div>
            <button
              onClick={giveGift}
              disabled={busy || payments === null}
              className="min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              <Gift size={16} /> {lastGift ? "Yenidən ver" : "Hədiyyə ver"}
            </button>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            {PAID_PLANS.map((p) => (
              <button key={p.id} onClick={() => pick(p.id as PaidPlanId, months)} aria-pressed={planId === p.id} className={chip(planId === p.id)}>
                {p.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            {PLAN_MONTHS.map((m) => (
              <button key={m} onClick={() => pick(planId, m)} aria-pressed={months === m} className={chip(months === m)}>
                {PLAN_MONTH_LABELS[m]} · {planPrice(planId, m, discount)} AZN
              </button>
            ))}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700 sm:w-40">
              Alınan məbləğ (AZN)
              <input
                type="number"
                min={0}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="min-h-11 px-4 rounded-2xl border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1a7a4a]"
              />
            </label>
            <button
              onClick={() =>
                send({ action: "activate", plan: planId, months, amount: Number(amount) }, "Paket aktivləşdirildi")
              }
              disabled={locked || amount === ""}
              className="flex-1 min-h-11 px-5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              {busy && <Loader2 size={15} className="animate-spin" />}
              {hasPaid && plan.plan === planId ? "Uzat" : "Aktiv et"} ({formatAzDate(period.endsAt)} tarixinədək)
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 border-t border-gray-100 pt-5">
          {hasPaid && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700">
                Bitmə tarixi
                <input
                  type="date"
                  value={expiry}
                  onChange={(e) => setExpiry(e.target.value)}
                  className="min-h-11 px-4 rounded-2xl border border-gray-300 text-gray-900 focus:outline-none focus:border-[#1a7a4a]"
                />
              </label>
              <button
                onClick={() =>
                  send({ action: "setExpiry", expiresAt: `${expiry}T23:59:59+04:00` }, "Tarix dəyişdirildi")
                }
                disabled={locked || !expiry}
                className={outlineBtn}
              >
                Tarixi saxla
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {(hasPaid || isLifetime) && (
              <button
                onClick={() => send({ action: "deactivate" }, "Paket söndürüldü")}
                disabled={locked}
                className={`${outlineBtn} !text-red-700`}
              >
                Ödənişsiz paketə keçir
              </button>
            )}
            {!isLifetime && (
              <button
                onClick={() => send({ action: "lifetime" }, "Müddətsiz premium verildi")}
                disabled={busy}
                className={outlineBtn}
              >
                Müddətsiz premium ver
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-gray-100 pt-5">
          <h4 className="text-sm font-extrabold text-gray-900">Ödəniş tarixçəsi</h4>
          {paymentsFailed ? (
            <p className="text-sm text-red-700">Tarixçə yüklənmədi.</p>
          ) : payments === null ? (
            <Loader2 size={18} className="animate-spin text-gray-400" />
          ) : payments.length === 0 ? (
            <p className="text-sm text-gray-500">Hələ ödəniş yoxdur.</p>
          ) : (
            <ul className="divide-y divide-gray-100 text-sm">
              {payments.map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="text-gray-700">
                    <strong className="text-gray-900">{SHOP_PLANS[p.plan as PlanId]?.name ?? p.plan}</strong>,{" "}
                    {PLAN_MONTH_LABELS[p.months as PlanMonths] ?? `${p.months} ay`} · {formatAzDate(p.startsAt)} –{" "}
                    {formatAzDate(p.endsAt)}
                  </span>
                  <span className="shrink-0 font-bold text-gray-900 tabular-nums">{p.amount} AZN</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default CustomerPlanModal;
