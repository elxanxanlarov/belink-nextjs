"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { BankCard } from "@/components/ui/BankCard";
import { Input } from "@/components/ui/Input";
import { formatCardNumber, parsePaymentCard, type AdminPaymentCard } from "@/lib/paymentCard";
import { showToast } from "@/lib/swal";

const EMPTY_FORM = { number: "", holder: "", bank: "" };

async function request(url: string, init?: RequestInit) {
  const res = await fetch(url, { cache: "no-store", headers: { "Content-Type": "application/json" }, ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Əməliyyat alınmadı.");
  return data;
}

const message = (error: unknown) => (error instanceof Error ? error.message : "Əməliyyat alınmadı.");

/** Paket ödənişi üçün kartlar: aktiv olanları müştəri ödəniş pəncərəsində görür. */
export const PaymentCardsManager: React.FC = () => {
  const [cards, setCards] = useState<AdminPaymentCard[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    request("/api/admin/payment-cards")
      .then((data) => {
        setCards(data.cards);
        setLoadError(null);
      })
      .catch((error) => setLoadError(message(error)));

  useEffect(() => {
    load();
  }, []);

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
  };

  const run = async (action: () => Promise<unknown>, success: string) => {
    setBusy(true);
    try {
      await action();
      showToast(success, "success");
      await load();
      return true;
    } catch (error) {
      showToast(message(error), "error");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parsePaymentCard(form);
    if ("error" in parsed) {
      setFormError(parsed.error);
      return;
    }
    setFormError(null);
    const saved = await run(
      () =>
        request(editingId ? `/api/admin/payment-cards/${editingId}` : "/api/admin/payment-cards", {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(parsed.data),
        }),
      editingId ? "Kart yeniləndi" : "Kart əlavə edildi"
    );
    if (saved) resetForm();
  };

  const startEdit = (card: AdminPaymentCard) => {
    setForm({ number: formatCardNumber(card.number), holder: card.holder, bank: card.bank });
    setEditingId(card.id);
    setFormError(null);
  };

  const toggle = (card: AdminPaymentCard) =>
    run(
      () =>
        request(`/api/admin/payment-cards/${card.id}`, {
          method: "PATCH",
          body: JSON.stringify({ active: !card.active }),
        }),
      card.active ? "Kart müştərilərdən gizlədildi" : "Kart müştərilərə göstərilir"
    );

  const remove = async (card: AdminPaymentCard) => {
    const result = await Swal.fire({
      title: "Kartı silmək?",
      text: `${formatCardNumber(card.number)} müştərilərə daha göstərilməyəcək.`,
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
    if (!result.isConfirmed) return;
    const removed = await run(() => request(`/api/admin/payment-cards/${card.id}`, { method: "DELETE" }), "Kart silindi");
    if (removed && editingId === card.id) resetForm();
  };

  const actionClass =
    "min-h-10 px-3.5 rounded-full bg-gray-100 text-gray-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50";

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
        <div>
          <h2 className="text-base font-extrabold text-gray-900">{editingId ? "Kartı redaktə et" : "Yeni kart əlavə et"}</h2>
          <p className="text-sm text-gray-500 mt-1">
            Müştəri paket alanda bu kartı görür, pulu köçürüb çeki yükləyir. Yalnız köçürmə üçün lazım olanı yazın, CVV və bitmə tarixi lazım deyil.
          </p>
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Input
            label="Kart nömrəsi"
            aria-label="Kart nömrəsi"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0000 0000 0000 0000"
            value={form.number}
            onChange={(e) => setForm({ ...form, number: formatCardNumber(e.target.value) })}
            className="tabular-nums"
          />
          <Input
            label="Kart sahibi"
            aria-label="Kart sahibi"
            autoComplete="off"
            placeholder="Ad Soyad"
            maxLength={60}
            value={form.holder}
            onChange={(e) => setForm({ ...form, holder: e.target.value })}
          />
          <Input
            label="Bank"
            aria-label="Bank"
            autoComplete="off"
            placeholder="Məs: Kapital Bank"
            maxLength={60}
            value={form.bank}
            onChange={(e) => setForm({ ...form, bank: e.target.value })}
          />
        </div>
        {formError && (
          <p role="alert" className="text-sm font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
            {formError}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="min-h-11 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            {busy ? <Loader2 size={16} className="animate-spin" /> : !editingId && <Plus size={16} />}
            {editingId ? "Yadda saxla" : "Kartı əlavə et"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              disabled={busy}
              className="min-h-11 px-6 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              Ləğv et
            </button>
          )}
        </div>
      </form>

      {loadError ? (
        <div className="bg-white rounded-3xl border border-gray-100 py-12 px-5 text-center text-sm text-red-700">
          {loadError}{" "}
          <button onClick={load} className="font-bold underline cursor-pointer">
            Yenidən cəhd et
          </button>
        </div>
      ) : cards === null ? (
        <div className="py-12 flex justify-center">
          <Loader2 size={24} className="animate-spin text-[#1a7a4a]" />
        </div>
      ) : (
        <>
          {!cards.some((card) => card.active) && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
              Müştərilərə göstərilən kart yoxdur. Aktiv kart olmayınca paket üçün ödəniş göndərə bilmirlər.
            </p>
          )}
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {cards.map((card) => (
              <article key={card.id} className="bg-white rounded-3xl border border-gray-100 p-4 flex flex-col gap-3">
                <BankCard {...card} muted={!card.active} />
                <p className={`text-xs font-bold ${card.active ? "text-[#1a7a4a]" : "text-gray-500"}`}>
                  {card.active ? "Müştərilər görür" : "Gizlədilib"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => toggle(card)} disabled={busy} className={`${actionClass} hover:bg-gray-200`}>
                    {card.active ? <EyeOff size={14} /> : <Eye size={14} />} {card.active ? "Gizlət" : "Göstər"}
                  </button>
                  <button onClick={() => startEdit(card)} disabled={busy} className={`${actionClass} hover:bg-gray-200`}>
                    <Pencil size={14} /> Redaktə
                  </button>
                  <button onClick={() => remove(card)} disabled={busy} className={`${actionClass} hover:bg-red-50 hover:text-red-700`}>
                    <Trash2 size={14} /> Sil
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default PaymentCardsManager;
