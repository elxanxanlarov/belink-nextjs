"use client";

import React, { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Copy, ExternalLink, MessageCircle, X } from "lucide-react";
import { hasShop } from "@/components/admin/CustomerEtirafsModal";
import { PreviewFrame } from "@/components/admin/PreviewFrame";
import { earlyGiftMessage } from "@/data/shopPlans";
import {
  PREVIEW_FLOWS,
  PREVIEW_STATES,
  previewScreenSrc,
  type PreviewFlow,
  type PreviewStateId,
} from "@/lib/planPreview";
import type { CustomerUserItem, DashboardTab } from "@/types";

type PreviewTab = DashboardTab | "shop";

const TABS: { id: PreviewTab; label: string }[] = [
  { id: "products", label: "Məhsullarım" },
  { id: "plans", label: "Paketlər" },
  { id: "stats", label: "Statistika" },
  { id: "design", label: "Dizayn" },
  { id: "shop", label: "Alıcının gördüyü mağaza" },
];

const field = "min-h-11 px-4 rounded-2xl border border-gray-300 bg-white text-gray-900 w-full";
const pill = (active: boolean) =>
  `shrink-0 min-h-11 px-4 rounded-full text-sm font-bold border transition-colors cursor-pointer ${
    active ? "bg-[#1a7a4a] border-[#1a7a4a] text-white" : "bg-white border-gray-200 text-gray-800 hover:border-[#1a7a4a]"
  }`;

/** Telefon ekranının real ölçüsü (iPhone 14/15). */
const PHONE_W = 390;
const PHONE_H = 844;
const MINI_SCALE = 0.5;

/** Müştərinin telefonda nə gördüyünü ssenarilərlə göstərir. Heç nə yazılmır. */
export const CustomerPreviewManager: React.FC<{ secretId: string; customers: CustomerUserItem[] }> = ({
  secretId,
  customers,
}) => {
  const [mode, setMode] = useState<"flows" | "detailed">("flows");

  return (
    <div className="flex flex-col gap-5">
      <div role="group" aria-label="Rejim" className="inline-flex self-start bg-gray-100 p-1 rounded-full">
        {(
          [
            ["flows", "Ssenarilər"],
            ["detailed", "Ətraflı"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setMode(id)}
            aria-pressed={mode === id}
            className={`min-h-10 px-5 rounded-full text-sm font-bold cursor-pointer transition-colors ${
              mode === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "flows" ? <FlowsView secretId={secretId} /> : <DetailedView secretId={secretId} customers={customers} />}

      <p className="text-sm text-gray-500">
        Bu yalnız önbaxışdır: müştəriyə mesaj getmir, heç nə yadda saxlanmır, baxış sayılmır. Rəqəmlər nümunədir.
      </p>
    </div>
  );
};

// ───────────────────────── Ssenarilər ─────────────────────────

function FlowsView({ secretId }: { secretId: string }) {
  const [flowId, setFlowId] = useState(PREVIEW_FLOWS[0].id);
  const [open, setOpen] = useState<number | null>(null);
  const flow = PREVIEW_FLOWS.find((f) => f.id === flowId)!;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex gap-2 overflow-x-auto -mx-1 px-1 pb-1" role="group" aria-label="Ssenari">
          {PREVIEW_FLOWS.map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFlowId(f.id);
                setOpen(null);
              }}
              aria-pressed={flowId === f.id}
              className={pill(flowId === f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <p className="text-sm text-gray-600">
          {flow.description} <span className="text-gray-400">Telefona klikləyin: böyüdülür və içində gəzmək olur.</span>
        </p>
      </div>

      {flow.id === "early" && <GiftMessageCard />}

      <div className="rounded-3xl bg-gradient-to-b from-gray-100 to-gray-50 border border-gray-200 p-4 sm:p-6">
        <ol className="flex gap-5 overflow-x-auto pb-3 snap-x" aria-label={`${flow.label}: ekranlar`}>
          {flow.screens.map((screen, i) => (
            <li key={`${flow.id}-${i}`} className="shrink-0 snap-start flex flex-col gap-2.5" style={{ width: PHONE_W * MINI_SCALE + 12 }}>
              <button
                onClick={() => setOpen(i)}
                className="group relative cursor-pointer rounded-[2.2rem] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1a7a4a]"
                aria-label={`${i + 1}. ${screen.label}: böyüt`}
              >
                <PhoneShell scale={MINI_SCALE}>
                  <iframe
                    src={previewScreenSrc(secretId, screen)}
                    title={screen.label}
                    loading="lazy"
                    tabIndex={-1}
                    className="pointer-events-none border-0 bg-white origin-top-left"
                    style={{ width: PHONE_W, height: PHONE_H, transform: `scale(${MINI_SCALE})` }}
                  />
                </PhoneShell>
                <span className="absolute inset-0 rounded-[2.2rem] bg-black/0 group-hover:bg-black/5 transition-colors" />
              </button>
              <div className="px-1">
                <p className="text-sm font-bold text-gray-900">
                  <span className="text-[#1a7a4a] tabular-nums">{i + 1}.</span> {screen.label}
                </p>
                <p className="text-xs text-gray-500 leading-snug mt-0.5">{screen.hint}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {open !== null && <PhoneModal flow={flow} index={open} secretId={secretId} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Telefon çərçivəsi: içindəki ekran `scale` ilə kiçildilmiş real 390×844 ölçüdədir. */
function PhoneShell({ scale, children }: { scale: number; children: React.ReactNode }) {
  const pad = scale < 1 ? 6 : 10;
  return (
    <span
      className="block rounded-[2.2rem] bg-gray-900 shadow-xl shadow-gray-900/20"
      style={{ padding: pad, width: PHONE_W * scale + pad * 2 }}
    >
      <span
        className="relative block overflow-hidden rounded-[1.8rem] bg-white"
        style={{ width: PHONE_W * scale, height: PHONE_H * scale }}
      >
        {children}
      </span>
    </span>
  );
}

function PhoneModal({
  flow,
  index,
  secretId,
  onIndex,
  onClose,
}: {
  flow: PreviewFlow;
  index: number;
  secretId: string;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const screen = flow.screens[index];
  const src = previewScreenSrc(secretId, screen);
  const hasPrev = index > 0;
  const hasNext = index < flow.screens.length - 1;
  // Kiçik ekranlarda telefon pəncərəyə sığsın.
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => setScale(Math.min(1, (window.innerHeight - 190) / (PHONE_H + 20)));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && hasPrev) onIndex(index - 1);
      if (e.key === "ArrowRight" && hasNext) onIndex(index + 1);
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [index, hasPrev, hasNext, onIndex, onClose]);

  const nav =
    "w-12 h-12 rounded-full bg-white/95 text-gray-900 shadow-lg flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default";

  return (
    <div className="fixed inset-0 z-[150] flex flex-col items-center justify-center gap-4 p-4" role="dialog" aria-modal="true" aria-label={screen.label}>
      <div className="absolute inset-0 bg-gray-950/80" onClick={onClose} />

      <div className="relative w-full max-w-xl flex items-start justify-between gap-3 text-white">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-white/60">
            {flow.label} · {index + 1}/{flow.screens.length}
          </p>
          <p className="text-lg font-extrabold leading-tight">{screen.label}</p>
          <p className="text-sm text-white/75 mt-0.5">{screen.hint}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center"
            aria-label="Ayrıca aç"
          >
            <ExternalLink size={17} />
          </a>
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            aria-label="Bağla"
          >
            <X size={19} />
          </button>
        </div>
      </div>

      <div className="relative flex items-center gap-3 sm:gap-6">
        <button onClick={() => onIndex(index - 1)} disabled={!hasPrev} className={nav} aria-label="Əvvəlki ekran">
          <ChevronLeft size={22} />
        </button>
        <PhoneShell scale={scale}>
          <iframe
            key={src}
            src={src}
            title={screen.label}
            className="border-0 bg-white origin-top-left"
            style={{ width: PHONE_W, height: PHONE_H, transform: scale < 1 ? `scale(${scale})` : undefined }}
          />
        </PhoneShell>
        <button onClick={() => onIndex(index + 1)} disabled={!hasNext} className={nav} aria-label="Növbəti ekran">
          <ChevronRight size={22} />
        </button>
      </div>
    </div>
  );
}

function GiftMessageCard() {
  const [copied, setCopied] = useState(false);
  const host = (process.env.NEXT_PUBLIC_SITE_URL || "https://belink.az").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const message = earlyGiftMessage(host);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // kopyalama bağlıdırsa mətn ekranda seçilə bilər
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-emerald-100 p-5 sm:p-6 flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-extrabold text-gray-900">İlk müştərilərə göndəriləcək mesaj</h3>
          <p className="text-sm text-gray-500">WhatsApp və ya Instagram-da göndərin. Link müştərini hədiyyə səhifəsinə aparır.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={copy}
            className="min-h-11 px-4 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Kopyalandı" : "Kopyala"}
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(message)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-11 px-4 rounded-full border border-gray-200 text-gray-800 text-sm font-bold inline-flex items-center gap-2 hover:bg-gray-50"
          >
            <MessageCircle size={16} /> WhatsApp-da paylaş
          </a>
        </div>
      </div>
      <pre className="whitespace-pre-wrap font-sans text-sm text-gray-800 leading-relaxed bg-gray-50 rounded-2xl p-4 border border-gray-100">
        {message}
      </pre>
    </div>
  );
}

// ───────────────────────── Ətraflı (tək ekran, istənilən mağaza) ─────────────────────────

function DetailedView({ secretId, customers }: { secretId: string; customers: CustomerUserItem[] }) {
  const shops = customers.filter(hasShop).sort((a, b) => b.productCount - a.productCount);
  const [userId, setUserId] = useState("");
  const [products, setProducts] = useState(159);
  const [categories, setCategories] = useState(20);
  const [state, setState] = useState<PreviewStateId>("notice");
  const [tab, setTab] = useState<PreviewTab>("products");

  const query = new URLSearchParams({ state, tab });
  if (userId) query.set("userId", userId);
  else {
    query.set("products", String(products));
    query.set("categories", String(categories));
  }
  const src = `/admin-panel/${secretId}/preview?${query}`;
  const active = PREVIEW_STATES.find((s) => s.id === state)!;

  return (
    <div className="flex flex-col gap-5">
      <div className="bg-white rounded-3xl border border-gray-100 p-5 sm:p-6 flex flex-col gap-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700 lg:col-span-2">
            Mağaza
            <select value={userId} onChange={(e) => setUserId(e.target.value)} className={field}>
              <option value="">Nümunə (sayları özünüz yazın)</option>
              {shops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shopName || c.name || c.username} ({c.productCount} məhsul, {c.categoryCount} kateqoriya)
                </option>
              ))}
            </select>
          </label>
          {!userId && (
            <>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700">
                Məhsul sayı
                <input
                  type="number"
                  min={0}
                  max={600}
                  value={products}
                  onChange={(e) => setProducts(Math.max(0, Math.min(600, Number(e.target.value) || 0)))}
                  className={field}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-semibold text-gray-700">
                Kateqoriya sayı
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={categories}
                  onChange={(e) => setCategories(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
                  className={field}
                />
              </label>
            </>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-gray-700">Vəziyyət</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Vəziyyət">
            {PREVIEW_STATES.map((s) => (
              <button key={s.id} onClick={() => setState(s.id)} aria-pressed={state === s.id} className={pill(state === s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-gray-600">{active.hint}</p>
        </div>

        <div className="flex gap-1 overflow-x-auto border-t border-gray-100 pt-4" role="group" aria-label="Bölmə">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={`shrink-0 min-h-10 px-4 rounded-full text-sm font-bold cursor-pointer ${
                tab === t.id ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <PreviewFrame src={src} title="Müştəri görünüşü" />
    </div>
  );
}

export default CustomerPreviewManager;
