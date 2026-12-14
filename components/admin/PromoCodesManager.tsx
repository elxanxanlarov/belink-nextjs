"use client";

import React, { useEffect, useState } from "react";
import { Check, Copy, Loader2, Plus, Power, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { Input } from "@/components/ui/Input";
import { SHOP_PLANS } from "@/data/shopPlans";
import { describePromo, normalizePromoCode, promoLabel, type AdminPromoCode } from "@/lib/promo";
import { formatAzDate } from "@/lib/shopPlan";
import { showToast } from "@/lib/swal";

const EMPTY_FORM = { code: "", standardProducts: "", discountPercent: "", maxUses: "", expiresOn: "" };

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Əməliyyat alınmadı.");
  return data;
}

const message = (error: unknown) => (error instanceof Error ? error.message : "Əməliyyat alınmadı.");

/** Promo kodlar: müştəri qeydiyyatda, hədiyyə səhifəsində və ya panelində yazır. */
export const PromoCodesManager: React.FC = () => {
  const [codes, setCodes] = useState<AdminPromoCode[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const load = () =>
    request("/api/admin/promo-codes")
      .then((data) => {
        setCodes(data.codes);
        setLoadError(null);
      })
      .catch((error) => setLoadError(message(error)));

  useEffect(() => {
    load();
  }, []);

  const field = (key: keyof typeof EMPTY_FORM) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
  });

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    try {
      await request("/api/admin/promo-codes", { method: "POST", body: JSON.stringify(form) });
      showToast("Promo kod yaradıldı", "success");
      setForm(EMPTY_FORM);
      await load();
    } catch (error) {
      setFormError(message(error));
    } finally {
      setBusy(false);
    }
  };

  const change = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      showToast(success, "success");
      await load();
    } catch (error) {
      showToast(message(error), "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (promo: AdminPromoCode) => {
    const result = await Swal.fire({
      title: `${promoLabel(promo.code)} silinsin?`,
      text: "Yeni müştərilər bu kodu yaza bilməyəcək. Kodu artıq almış müştərilərin güzəşti qalır.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Bəli, sil",
      cancelButtonText: "Ləğv et",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl shadow-2xl font-sans border border-gray-100",
        confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-red-600 text-white cursor-pointer",
        cancelButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-gray-100 text-gray-700 cursor-pointer mr-2",
      },
      buttonsStyling: false,
    });
    if (result.isConfirmed) await change(() => request(`/api/admin/promo-codes/${promo.id}`, { method: "DELETE" }), "Kod silindi");
  };

  const copy = async (promo: AdminPromoCode) => {
    try {
      await navigator.clipboard.writeText(promoLabel(promo.code));
      setCopiedId(promo.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // kopyalama bağlıdırsa kod ekranda görünür
    }
  };

  const status = (promo: AdminPromoCode) => {
    if (!promo.active) return { label: "Söndürülüb", ok: false };
    if (promo.expiresAt && new Date(promo.expiresAt).getTime() <= now) return { label: "Vaxtı bitib", ok: false };
    if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) return { label: "Sayı bitib", ok: false };
    return { label: "İşləyir", ok: true };
  };

  const actionClass =
    "min-h-10 px-3.5 rounded-full bg-gray-100 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50";

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={create} className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">Yeni promo kod</h2>
          <p className="text-sm text-gray-500 mt-1">
            Müştəri kodu qeydiyyatda, hədiyyə səhifəsində və ya panelindəki “Paketim” bölməsində yazır. Hər hesab bir kod işlədə bilər.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 xl:grid-cols-5 gap-4">
          <Input
            label="Kod"
            aria-label="Kod"
            placeholder="məs: promo1"
            maxLength={20}
            autoComplete="off"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: promoLabel(normalizePromoCode(e.target.value)) })}
          />
          <Input
            label="Standartda məhsul"
            aria-label="Standart paketdə məhsul sayı"
            type="number"
            placeholder={`Adi ${SHOP_PLANS.standard.limits.products}, məs: 500`}
            {...field("standardProducts")}
          />
          <Input label="Endirim, %" aria-label="Endirim faizi" type="number" placeholder="Yoxdursa boş" {...field("discountPercent")} />
          <Input label="Neçə müştəri üçün" aria-label="İstifadə sayı" type="number" placeholder="Limitsiz" {...field("maxUses")} />
          <Input label="Son gün" aria-label="Son gün" type="date" {...field("expiresOn")} />
        </div>
        {formError && (
          <p role="alert" className="text-sm font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
            {formError}
          </p>
        )}
        <button
          type="submit"
          disabled={busy || !form.code}
          className="self-start min-h-11 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
        >
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Kod yarat
        </button>
      </form>

      {loadError ? (
        <div className="bg-white rounded-3xl border border-gray-100 py-12 px-5 text-center text-sm text-red-700">
          {loadError}{" "}
          <button onClick={load} className="font-bold underline cursor-pointer">
            Yenidən cəhd et
          </button>
        </div>
      ) : codes === null ? (
        <div className="py-12 flex justify-center">
          <Loader2 size={24} className="animate-spin text-[#1a7a4a]" />
        </div>
      ) : codes.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 py-12 text-center text-sm text-gray-500">Hələ promo kod yoxdur.</div>
      ) : (
        <ul className="bg-white rounded-3xl border border-gray-100 divide-y divide-gray-100">
          {codes.map((promo) => {
            const state = status(promo);
            return (
              <li key={promo.id} className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-5">
                <div className="flex-1 min-w-0">
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-black tracking-wide text-gray-900">{promoLabel(promo.code)}</span>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                        state.ok ? "bg-emerald-50 text-[#1a7a4a]" : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {state.label}
                    </span>
                  </p>
                  <p className="text-sm text-gray-700 mt-1">{describePromo(promo)}</p>
                  <p className="text-xs text-gray-500 mt-1 tabular-nums">
                    İstifadə: {promo.usedCount}
                    {promo.maxUses !== null && ` / ${promo.maxUses}`}
                    {promo.expiresAt && ` · ${formatAzDate(promo.expiresAt)} tarixinədək`}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => copy(promo)} className={`${actionClass} hover:bg-gray-200`}>
                    {copiedId === promo.id ? <Check size={14} /> : <Copy size={14} />} {copiedId === promo.id ? "Kopyalandı" : "Kopyala"}
                  </button>
                  <button
                    onClick={() =>
                      change(
                        () =>
                          request(`/api/admin/promo-codes/${promo.id}`, {
                            method: "PATCH",
                            body: JSON.stringify({ active: !promo.active }),
                          }),
                        promo.active ? "Kod söndürüldü" : "Kod yandırıldı"
                      )
                    }
                    disabled={busy}
                    className={`${actionClass} hover:bg-gray-200`}
                  >
                    <Power size={14} /> {promo.active ? "Söndür" : "Yandır"}
                  </button>
                  <button onClick={() => remove(promo)} disabled={busy} className={`${actionClass} hover:bg-red-50 hover:text-red-700`}>
                    <Trash2 size={14} /> Sil
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default PromoCodesManager;
