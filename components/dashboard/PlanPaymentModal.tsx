"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Copy, ImagePlus, Loader2, RefreshCw, X } from "lucide-react";
import { BankCard } from "@/components/ui/BankCard";
import type { PaymentCardInfo } from "@/lib/paymentCard";
import { PLAN_MONTH_LABELS, SHOP_PLANS, planPrice, type PaidPlanId, type PlanMonths } from "@/data/shopPlans";
import type { CustomerPlanRequest } from "@/types/planRequest";

interface PlanPaymentModalProps {
  plan: PaidPlanId;
  months: PlanMonths;
  /** Promo kodun endirimi; məbləği server də eyni qayda ilə hesablayır. */
  discountPercent?: number;
  onClose: () => void;
  onSubmitted: (request: CustomerPlanRequest) => void;
  /** Admin simulyatoru: yükləmə və göndərmə yalnız göstərilir, serverə heç nə getmir. */
  preview?: boolean;
}

/** Girişsiz sınaqda (/hediyye/numune) real kart əvəzinə göstərilir. */
const SAMPLE_CARD: PaymentCardInfo = { id: "sample", number: "0000000000000000", holder: "Nümunə kart", bank: "Bank" };

const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;

/** Kartla ödəniş: məbləğ və kart göstərilir, müştəri köçürmə edib çekin şəklini yükləyir. */
export const PlanPaymentModal: React.FC<PlanPaymentModalProps> = ({ plan, months, discountPercent = 0, onClose, onSubmitted, preview = false }) => {
  const amount = planPrice(plan, months, discountPercent);
  /** null: hələ yüklənir. */
  const [cards, setCards] = useState<PaymentCardInfo[] | null>(null);
  const [cardsFailed, setCardsFailed] = useState(false);
  const [cardsAttempt, setCardsAttempt] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  /** Artıq yüklənmiş çekin URL-i: təkrar cəhddə şəkil yenidən yüklənmir. */
  const uploadedUrlRef = useRef<string | null>(null);
  const [stage, setStage] = useState<"idle" | "uploading" | "sending">("idle");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = stage !== "idle";

  // Kartlar admin panelindən idarə olunur.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/payment-cards", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : preview && res.status === 401 ? { cards: [SAMPLE_CARD] } : Promise.reject(new Error(`HTTP ${res.status}`))))
      .then((data) => {
        if (!cancelled) setCards(data.cards);
      })
      .catch(() => {
        if (!cancelled) setCardsFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [cardsAttempt, preview]);

  // Önizləmə URL-i dəyişəndə və pəncərə bağlananda köhnəsini təmizləyirik.
  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, busy]);

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  const copyCard = async (card: PaymentCardInfo) => {
    try {
      await navigator.clipboard.writeText(card.number);
      setCopiedId(card.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // kopyalama bağlıdırsa nömrə ekranda görünür
    }
  };

  /** Şəkil seçiləndə yalnız yoxlanır və önizlənir; yükləmə "Təsdiqə göndər" basılanda olur. */
  const handleFile = (file: File | undefined) => {
    if (fileRef.current) fileRef.current.value = "";
    if (!file) return;
    setError(null);
    if (file.type && !file.type.startsWith("image/")) {
      setError("Çekin şəklini (ekran görüntüsünü) yükləyin.");
      return;
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      setError("Şəkil çox böyükdür (maks. 10 MB).");
      return;
    }
    uploadedUrlRef.current = null;
    setReceiptFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const uploadReceipt = async (file: File): Promise<string> => {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", "belink/receipts");
    const res = await fetch("/api/upload", { method: "POST", body: form });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) throw new Error(data.error || "Çekin şəkli yüklənmədi. Yenidən cəhd edin.");
    return data.url as string;
  };

  const submit = async () => {
    if (!receiptFile && !preview) {
      setError("Əvvəlcə ödəniş çekinin şəklini seçin.");
      return;
    }
    setError(null);
    if (preview) {
      setStage("uploading");
      await wait(1200);
      setStage("sending");
      await wait(900);
      setStage("idle");
      onSubmitted({
        id: "preview-request",
        plan,
        months,
        amount,
        status: "pending",
        note: null,
        createdAt: new Date().toISOString(),
        reviewedAt: null,
      });
      return;
    }
    if (!receiptFile) return;
    try {
      let receiptUrl = uploadedUrlRef.current;
      if (!receiptUrl) {
        setStage("uploading");
        receiptUrl = await uploadReceipt(receiptFile);
        uploadedUrlRef.current = receiptUrl;
      }
      setStage("sending");
      const res = await fetch("/api/user/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, months, receiptUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.request) throw new Error(data.error || "Sorğu göndərilmədi.");
      onSubmitted(data.request);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sorğu göndərilmədi.");
    } finally {
      setStage("idle");
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={() => !busy && onClose()} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="plan-payment-title"
        className="relative w-full max-w-lg max-h-[94vh] overflow-y-auto bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-7 flex flex-col gap-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-gray-500">
              {SHOP_PLANS[plan].name} paketi · {PLAN_MONTH_LABELS[months]}
            </p>
            <h2 id="plan-payment-title" className="text-2xl font-black text-gray-900 mt-0.5">
              Ödəniş: <span className="tabular-nums">{amount} AZN</span>
            </h2>
          </div>
          <button
            onClick={onClose}
            disabled={busy}
            aria-label="Bağla"
            className="p-2 -m-1 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-40"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="text-sm font-bold text-gray-900">
            1. <span className="tabular-nums">{amount} AZN</span> məbləği {cards && cards.length > 1 ? "bu kartlardan birinə" : "bu karta"} köçürün
          </p>
          {cardsFailed ? (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-2xl px-4 py-3.5">
              Kart məlumatı yüklənmədi.{" "}
              <button
                onClick={() => {
                  setCardsFailed(false);
                  setCardsAttempt((n) => n + 1);
                }}
                className="font-bold underline cursor-pointer"
              >
                Yenidən cəhd et
              </button>
            </p>
          ) : cards === null ? (
            <div className="h-40 rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400" aria-busy="true">
              <Loader2 size={22} className="animate-spin" />
            </div>
          ) : cards.length === 0 ? (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3.5">
              Kartla ödəniş hazırda mümkün deyil. Bir az sonra yenidən yoxlayın.
            </p>
          ) : (
            cards.map((card) => (
              <BankCard
                key={card.id}
                {...card}
                action={
                  <button
                    onClick={() => copyCard(card)}
                    className="shrink-0 min-h-10 px-4 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {copiedId === card.id ? <Check size={14} /> : <Copy size={14} />} {copiedId === card.id ? "Kopyalandı" : "Kopyala"}
                  </button>
                }
              />
            ))
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="text-sm font-bold text-gray-900">2. Ödəniş çekinin şəklini yükləyin</p>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {previewUrl ? (
            <div className="relative rounded-2xl border border-gray-200 overflow-hidden bg-gray-50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={previewUrl} alt="Ödəniş çeki" className="w-full max-h-72 object-contain" />
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="absolute top-2.5 right-2.5 min-h-9 px-3.5 rounded-full bg-white/95 shadow text-xs font-bold text-gray-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw size={13} /> Dəyiş
              </button>
            </div>
          ) : (
            <button
              onClick={() => fileRef.current?.click()}
              disabled={busy}
              className="min-h-32 rounded-2xl border-2 border-dashed border-gray-200 hover:border-[#1a7a4a] hover:bg-emerald-50/40 flex flex-col items-center justify-center gap-2 text-gray-500 transition-colors cursor-pointer"
            >
              <ImagePlus size={24} />
              <span className="text-sm font-bold">Çekin şəklini seçin</span>
              <span className="text-xs">Bank tətbiqindən ekran görüntüsü də olar</span>
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="text-sm font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}

        <button
          onClick={submit}
          disabled={busy || (!preview && (!receiptFile || !cards?.length))}
          aria-busy={busy}
          className={`min-h-12 px-6 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${
            busy ? "disabled:opacity-90" : "disabled:opacity-50"
          }`}
        >
          {busy && <Loader2 size={16} className="animate-spin" />}
          {stage === "uploading" ? "Çek yüklənir..." : stage === "sending" ? "Göndərilir..." : "Təsdiqə göndər"}
        </button>
        <p className="-mt-2 text-xs text-gray-500 text-center leading-relaxed">
          Çeki yoxlayıb təsdiqləyən kimi paket hesabınızda avtomatik aktiv olacaq.
        </p>
      </div>
    </div>
  );
};

export default PlanPaymentModal;
