"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Check, ExternalLink, Loader2, RefreshCw, Send, X } from "lucide-react";
import Swal from "sweetalert2";
import { PLAN_MONTH_LABELS, SHOP_PLANS, isPaidPlanId, isPlanMonths } from "@/data/shopPlans";
import { showToast } from "@/lib/swal";
import { AvatarImage } from "@/components/ui/AvatarImage";
import type { AdminPlanRequest, PlanRequestStatus } from "@/types/planRequest";

const REFRESH_MS = 30_000;

const FILTERS: { id: PlanRequestStatus; label: string }[] = [
  { id: "pending", label: "Gözləyir" },
  { id: "approved", label: "Təsdiqlənib" },
  { id: "rejected", label: "Rədd edilib" },
  { id: "cancelled", label: "Ləğv edilib" },
];

const dateFmt = new Intl.DateTimeFormat("az-AZ", {
  timeZone: "Asia/Baku",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
});

const planLabel = (r: AdminPlanRequest) =>
  `${isPaidPlanId(r.plan) ? SHOP_PLANS[r.plan].name : r.plan} · ${
    isPlanMonths(r.months) ? PLAN_MONTH_LABELS[r.months] : `${r.months} ay`
  }`;

const shopTitle = (r: AdminPlanRequest) => r.user.shopName || r.user.name || r.user.username || r.user.email || "Mağaza";

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const swalClasses = {
  popup: "rounded-3xl shadow-2xl font-sans border border-gray-100",
  confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-[#1a7a4a] text-white cursor-pointer",
  cancelButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-gray-100 text-gray-700 cursor-pointer mr-2",
  input: "rounded-2xl text-sm",
};

/** Telegram bildirişlərinin vəziyyəti və əl ilə göndərmə düymələri. */
function TelegramBar() {
  const [state, setState] = useState<{ configured: boolean; enabled: boolean } | null>(null);
  const [busy, setBusy] = useState<"test" | "reminders" | "backup" | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/notifications", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setState(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const run = async (action: "test" | "reminders" | "backup") => {
    setBusy(action);
    try {
      const res = await fetch("/api/admin/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Göndərilmədi.");
      showToast(
        action === "test"
          ? "Test mesajı Telegram-a göndərildi"
          : action === "backup"
            ? "Backup Telegram-a göndərildi"
            : data.total
              ? `${data.sent}/${data.total} xatırlatma göndərildi`
              : "Bu gün xatırlatma yoxdur",
        "success"
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Göndərilmədi.", "error");
    } finally {
      setBusy(null);
    }
  };

  if (!state) return null;
  const tone = !state.configured ? "bg-gray-50 border-gray-200" : state.enabled ? "bg-sky-50 border-sky-100" : "bg-amber-50 border-amber-200";

  return (
    <div className={`rounded-2xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 ${tone}`}>
      <Send size={18} className="shrink-0 text-sky-600 hidden sm:block" />
      <p className="flex-1 text-sm text-gray-700 leading-relaxed">
        <b>Telegram bildirişləri:</b>{" "}
        {!state.configured
          ? "qoşulmayıb. TELEGRAM_BOT_TOKEN və TELEGRAM_CHAT_ID-ni .env-ə əlavə edin."
          : state.enabled
            ? "aktivdir. Yeni çek, sınaq, təsdiq/rədd və hər gün 10:00-da paket xatırlatmaları gəlir. Hər gecə 03:00-da bazanın zip backup-ı göndərilir."
            : "söndürülüb (TELEGRAM_NOTIFICATIONS=off)."}
      </p>
      {state.configured && (
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            onClick={() => run("test")}
            disabled={busy !== null}
            className="min-h-10 px-4 rounded-full bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {busy === "test" && <Loader2 size={13} className="animate-spin" />} Test
          </button>
          <button
            onClick={() => run("backup")}
            disabled={busy !== null}
            className="min-h-10 px-4 rounded-full bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {busy === "backup" && <Loader2 size={13} className="animate-spin" />} Backup göndər
          </button>
          {state.enabled && (
            <button
              onClick={() => run("reminders")}
              disabled={busy !== null}
              className="min-h-10 px-4 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {busy === "reminders" && <Loader2 size={13} className="animate-spin" />} Xatırlatmaları indi göndər
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface PlanRequestsViewProps {
  /** Gözləyən çeklərin sayı dəyişəndə (menyu nişanı üçün). */
  onPendingCount?: (count: number) => void;
}

/** Müştərilərin yüklədiyi ödəniş çekləri: baxıb təsdiqləyəndə paket dərhal aktiv olur. */
export const PlanRequestsView: React.FC<PlanRequestsViewProps> = ({ onPendingCount }) => {
  const [status, setStatus] = useState<PlanRequestStatus>("pending");
  const [requests, setRequests] = useState<AdminPlanRequest[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/plan-requests?status=${status}`, { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Sorğular yüklənmədi.");
      setRequests(data.requests ?? []);
      onPendingCount?.(data.pendingCount ?? 0);
    } catch (error) {
      setRequests((prev) => prev ?? []);
      showToast(error instanceof Error ? error.message : "Sorğular yüklənmədi.", "error");
    } finally {
      setLoading(false);
    }
  }, [status, onPendingCount]);

  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [load]);

  const review = async (r: AdminPlanRequest, action: "approve" | "reject") => {
    const result =
      action === "approve"
        ? await Swal.fire({
            title: "Ödənişi təsdiqləmək?",
            html: `<p style="font-size:14px;color:#4b5563;line-height:1.6"><b>${escapeHtml(shopTitle(r))}</b> üçün <b>${escapeHtml(
              planLabel(r)
            )}</b> paketi aktiv olacaq. Məbləğ: <b>${r.amount} AZN</b>.<br/>Pulun karta gəldiyini yoxlamısınız?</p>`,
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Bəli, aktiv et",
            cancelButtonText: "Ləğv et",
            reverseButtons: true,
            customClass: swalClasses,
            buttonsStyling: false,
          })
        : await Swal.fire({
            title: "Çeki rədd etmək?",
            text: "Səbəbi müştəri öz panelində görəcək.",
            input: "text",
            inputPlaceholder: "Məs: məbləğ uyğun gəlmir, çek oxunmur",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Rədd et",
            cancelButtonText: "Ləğv et",
            reverseButtons: true,
            customClass: {
              ...swalClasses,
              confirmButton: "px-6 py-2.5 rounded-full font-bold text-sm bg-red-600 text-white cursor-pointer",
            },
            buttonsStyling: false,
          });
    if (!result.isConfirmed) return;

    setBusyId(r.id);
    try {
      const res = await fetch(`/api/admin/plan-requests/${r.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: action === "reject" ? result.value : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Dəyişiklik yadda saxlanmadı.");
      showToast(action === "approve" ? "Paket aktiv edildi" : "Çek rədd edildi", "success");
      await load();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Dəyişiklik yadda saxlanmadı.", "error");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <TelegramBar />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5 bg-gray-100 p-1 rounded-2xl">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                if (f.id === status) return;
                setRequests(null);
                setStatus(f.id);
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                status === f.id ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => {
            setLoading(true);
            load();
          }}
          disabled={loading}
          aria-label="Yenilə"
          className="ml-auto p-2.5 rounded-xl text-gray-500 hover:bg-white hover:text-gray-900 transition-colors cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {requests === null ? (
        <div className="py-16 flex justify-center">
          <Loader2 size={24} className="animate-spin text-[#1a7a4a]" />
        </div>
      ) : requests.length === 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 py-16 text-center text-sm text-gray-500">
          {status === "pending" ? "Gözləyən ödəniş yoxdur." : "Burada hələ heç nə yoxdur."}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {requests.map((r) => (
            <article key={r.id} className="bg-white rounded-3xl border border-gray-100 overflow-hidden flex flex-col">
              <a
                href={r.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative block bg-gray-50 aspect-[4/3]"
                title="Çeki tam ölçüdə aç"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={r.receiptUrl} alt={`${shopTitle(r)} — ödəniş çeki`} className="w-full h-full object-contain" />
                <span className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-white/90 text-gray-700 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ExternalLink size={14} />
                </span>
              </a>

              <div className="p-4 flex flex-col gap-3 flex-1">
                <div className="flex items-center gap-2.5 min-w-0">
                  <AvatarImage
                    src={r.user.image}
                    alt={shopTitle(r)}
                    size={36}
                    fallbackInitials={shopTitle(r)[0]?.toUpperCase() ?? "M"}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">{shopTitle(r)}</p>
                    {r.user.username ? (
                      <a
                        href={`/${r.user.username}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#1a7a4a] hover:underline truncate block"
                      >
                        belink.az/{r.user.username}
                      </a>
                    ) : (
                      <p className="text-xs text-gray-500 truncate">{r.user.email}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-semibold text-gray-700">{planLabel(r)}</p>
                  <p className="text-lg font-black text-gray-900 tabular-nums">{r.amount} AZN</p>
                </div>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Göndərilib: {dateFmt.format(new Date(r.createdAt))}
                  {r.reviewedAt && ` · Baxılıb: ${dateFmt.format(new Date(r.reviewedAt))}`}
                  {r.staffEmail && ` · ${r.staffEmail}`}
                </p>
                {r.note && <p className="text-xs text-red-700 bg-red-50 rounded-lg px-2.5 py-1.5">{r.note}</p>}

                {r.status === "pending" && (
                  <div className="mt-auto pt-1 flex gap-2">
                    <button
                      onClick={() => review(r, "reject")}
                      disabled={busyId !== null}
                      className="min-h-11 px-4 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-700 text-sm font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <X size={16} /> Rədd et
                    </button>
                    <button
                      onClick={() => review(r, "approve")}
                      disabled={busyId !== null}
                      className="flex-1 min-h-11 px-4 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {busyId === r.id ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Təsdiqlə
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default PlanRequestsView;
