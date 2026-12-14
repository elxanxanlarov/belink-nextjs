"use client";

import { useState, useSyncExternalStore } from "react";
import type { PlanPromo } from "@/data/shopPlans";
import { SAMPLE_PROMO, normalizePromoCode, promoLabel } from "@/lib/promo";
import type { ResolvedPlan } from "@/lib/shopPlan";

// Girişdən əvvəl yazılan kod Google-dan qayıdanda itməsin.
const KEY = "belink:promo-code";
const noopSubscribe = () => () => {};

const storageKey = (preview: boolean) => (preview ? `${KEY}:demo` : KEY);

function peekPending(preview: boolean): string {
  try {
    return sessionStorage.getItem(storageKey(preview)) ?? "";
  } catch {
    return "";
  }
}

export function savePendingPromo(code: string, preview = false) {
  try {
    if (code) sessionStorage.setItem(storageKey(preview), code);
    else sessionStorage.removeItem(storageKey(preview));
  } catch {
    // Gizli rejimdə sessionStorage əlçatan olmaya bilər.
  }
}

interface Options {
  /** Hesaba artıq tətbiq olunmuş kod. */
  applied?: PlanPromo | null;
  /** Nümunə və admin önbaxışı: yalnız SAMPLE_PROMO qəbul olunur, sorğu getmir. */
  preview?: boolean;
  onApplied?: (promo: PlanPromo, plan: ResolvedPlan | null) => void;
}

export function usePromoCode({ applied = null, preview = false, onApplied }: Options) {
  const pending = useSyncExternalStore(noopSubscribe, () => peekPending(preview), () => "");
  const [typed, setTyped] = useState<string | null>(null);
  const [promo, setPromo] = useState<PlanPromo | null>(applied);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const code = typed ?? pending;

  const setCode = (value: string) => {
    setTyped(value.slice(0, 20));
    setError("");
  };

  const done = (next: PlanPromo, plan: ResolvedPlan | null) => {
    setPromo(next);
    savePendingPromo("", preview);
    onApplied?.(next, plan);
  };

  /** Kod boşdursa və ya artıq tətbiq olunubsa `true`; səhv kodda `false` və `error`. */
  const apply = async (): Promise<boolean> => {
    if (promo || !code.trim()) return true;
    setError("");
    if (preview) {
      if (normalizePromoCode(code) !== SAMPLE_PROMO.code) {
        setError(`Belə promo kod yoxdur. Nümunə üçün ${promoLabel(SAMPLE_PROMO.code)} yazın.`);
        return false;
      }
      done(SAMPLE_PROMO, null);
      return true;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/user/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.promo) throw new Error(data.error || "Promo kod tətbiq olunmadı.");
      done(data.promo, data.plan ?? null);
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Promo kod tətbiq olunmadı.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { code, setCode, promo, error, busy, apply };
}

export type PromoCodeControl = ReturnType<typeof usePromoCode>;
