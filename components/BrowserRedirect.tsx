"use client";

import { useEffect, useState } from "react";
import { ExternalLink, X } from "lucide-react";

const DISMISS_KEY = "belink_browser_bar_dismissed";

/** Tətbiq daxili brauzerləri (Instagram, Facebook, TikTok ...) tanıyır. */
function detectInAppBrowser(ua: string): string | null {
  if (/Instagram/i.test(ua)) return "Instagram";
  if (/FBAN|FBAV|FB_IAB|FBIOS|Messenger/i.test(ua)) return "Facebook";
  if (/TikTok|musical_ly|Bytedance/i.test(ua)) return "TikTok";
  if (/Snapchat/i.test(ua)) return "Snapchat";
  if (/Twitter/i.test(ua)) return "X";
  if (/LinkedInApp/i.test(ua)) return "LinkedIn";
  if (/Line\//i.test(ua)) return "Line";
  if (/Telegram/i.test(ua)) return "Telegram";
  return null;
}

function isIOS(ua: string): boolean {
  return /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
}

/**
 * Səhifəni telefonun əsas brauzerində açmağa çalışır.
 * Android: intent:// ilə sistem brauzeri (Chrome yoxdursa — seçim pəncərəsi).
 * iOS: x-safari-https:// ilə Safari (iOS 17+). Alınmasa `false` qaytarır.
 */
function openExternally(): Promise<boolean> {
  const url = window.location.href;
  const ua = navigator.userAgent;

  return new Promise((resolve) => {
    let left = false;
    const onHide = () => {
      if (document.visibilityState === "hidden") left = true;
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);

    if (/Android/i.test(ua)) {
      const noScheme = url.replace(/^https?:\/\//, "");
      const fallback = encodeURIComponent(url);
      window.location.href =
        `intent://${noScheme}#Intent;scheme=https;action=android.intent.action.VIEW;` +
        `category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallback};end`;
    } else if (isIOS(ua)) {
      window.location.href = url.replace(/^https?:\/\//, "x-safari-https://");
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }

    window.setTimeout(() => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      resolve(left);
    }, 1500);
  });
}

async function copyLink(): Promise<boolean> {
  const url = window.location.href;
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = url;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
}

export default function BrowserRedirect() {
  const [platform, setPlatform] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    const found = detectInAppBrowser(navigator.userAgent || "");
    if (!found) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY)) return;
    } catch {
      /* sessionStorage bağlı ola bilər */
    }
    setPlatform(found);
  }, []);

  if (!platform) return null;

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* ignore */
    }
    setPlatform(null);
  };

  const handleOpen = async () => {
    setHint(null);
    const opened = await openExternally();
    if (opened) return;
    // Brauzer açılmadı: linki kopyalayıb menyudan açmağı göstəririk.
    const copied = await copyLink();
    const menu = isIOS(navigator.userAgent) ? "Safari-də aç" : "Brauzerdə aç";
    setHint(
      copied
        ? `Link kopyalandı. Yuxarıdakı ⋯ menyusundan «${menu}» seçin və ya brauzerə yapışdırın.`
        : `Yuxarıdakı ⋯ menyusundan «${menu}» seçin.`,
    );
  };

  return (
    <div className="w-full bg-[#1a7a4a] text-white text-xs relative z-[60]">
      <div className="max-w-4xl mx-auto flex items-center gap-2 pl-3 pr-1 min-h-9 py-0.5">
        <ExternalLink size={14} className="shrink-0 opacity-90" />
        <p className={`flex-1 min-w-0 font-medium leading-snug ${hint ? "" : "truncate"}`}>
          {hint ?? "Daha rahat baxmaq üçün brauzerdə açın"}
        </p>
        {!hint && (
          <button
            type="button"
            onClick={handleOpen}
            className="shrink-0 h-7 px-3 rounded-full bg-white text-[#1a7a4a] font-bold whitespace-nowrap cursor-pointer"
          >
            Brauzerdə aç
          </button>
        )}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Bağla"
          className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
