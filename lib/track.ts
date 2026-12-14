"use client";

import { useEffect } from "react";
import { trafficSource, type TrackEvent } from "@/lib/trackShared";

const VISITOR_KEY = "belink_visit_";
const SOURCE_KEY = "belink_source_";

const bakuDay = () => new Date(Date.now() + 4 * 3_600_000).toISOString().slice(0, 10);

/** Mənbə sessiya boyu yadda qalır: Instagram-dan gələn alıcının sonrakı klikləri də ona yazılır. */
function sessionSource(shopId: string): string {
  const own = window.location.hostname;
  const params = new URLSearchParams(window.location.search);
  const fresh = trafficSource(params.get("utm_source"), document.referrer, own);
  try {
    const key = SOURCE_KEY + shopId;
    const saved = window.sessionStorage.getItem(key);
    if (saved) return saved;
    window.sessionStorage.setItem(key, fresh);
  } catch {
    // storage bağlıdırsa mənbə hər səhifədə yenidən hesablanır
  }
  return fresh;
}

/** Bu brauzerin mağazaya bu günkü ilk gəlişidir? */
function isFirstVisitToday(shopId: string): boolean {
  try {
    const key = VISITOR_KEY + shopId;
    const today = bakuDay();
    if (window.localStorage.getItem(key) === today) return false;
    window.localStorage.setItem(key, today);
    return true;
  } catch {
    return false;
  }
}

/** Hadisəni göndərir; heç vaxt xəta atmır və səhifəni gözlətmir. */
export function track(shopId: string | null | undefined, event: TrackEvent, productId?: string) {
  if (!shopId || typeof window === "undefined") return;
  // Admin önbaxışı (iframe) alıcı deyil.
  if (window.self !== window.top) return;
  try {
    const body = JSON.stringify({
      shopId,
      event,
      productId,
      source: sessionSource(shopId),
      unique: event === "shop_view" || event === "product_view" ? isFirstVisitToday(shopId) : false,
    });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track", blob)) {
      void fetch("/api/track", {
        method: "POST",
        body,
        headers: { "Content-Type": "application/json" },
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // statistika alıcının işinə mane olmamalıdır
  }
}

/**
 * WhatsApp sifarişini admin jurnalına göndərir: hansı məhsullar, neçə ədəd. Ad və qiyməti server bazadan götürür.
 * Heç vaxt xəta atmır və WhatsApp-ın açılmasını gözlətmir.
 */
export function trackOrder(
  shopId: string | null | undefined,
  kind: "cart" | "product",
  items: { productId: string; quantity: number }[]
) {
  if (!shopId || items.length === 0 || typeof window === "undefined") return;
  if (window.self !== window.top) return;
  try {
    const body = JSON.stringify({ shopId, kind, items, source: sessionSource(shopId) });
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/track/order", blob)) {
      void fetch("/api/track/order", {
        method: "POST",
        body,
        headers: { "Content-Type": "application/json" },
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // jurnal alıcının işinə mane olmamalıdır
  }
}

/** Səhifə açılanda baxışı bir dəfə sayır. `shopId` boşdursa (demo, önbaxış) heç nə etmir. */
export function useTrackView(shopId: string | null | undefined, event: TrackEvent, productId?: string) {
  useEffect(() => {
    // Strict Mode-da effekt iki dəfə işləyir; taymer ləğv olunduğu üçün baxış bir dəfə sayılır.
    const timer = window.setTimeout(() => track(shopId, event, productId), 0);
    return () => window.clearTimeout(timer);
  }, [shopId, event, productId]);
}
