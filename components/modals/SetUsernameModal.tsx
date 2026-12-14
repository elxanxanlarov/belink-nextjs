"use client";

import React, { useState, useSyncExternalStore } from "react";
import { clearClaim, normalizeUsername, peekClaim } from "@/lib/claimUsername";

const noopSubscribe = () => () => {};
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { UserCheck } from "lucide-react";
import PromoCodeField from "@/components/promo/PromoCodeField";
import { usePromoCode } from "@/components/promo/usePromoCode";
import { Input } from "@/components/ui/Input";

interface SetUsernameModalProps {
  /** Admin önbaxışı: pəncərə həmişə görünür, heç nə göndərilmir. */
  preview?: boolean;
  /** /qeydiyyat/numune: forma tamamlananda; `promo` — promo kod yazılıb. */
  onPreviewDone?: (promo: boolean, username: string) => void;
}

export default function SetUsernameModal({ preview = false, onPreviewDone }: SetUsernameModalProps = {}) {
  const { data: session, status, update } = useSession();
  const [typedUsername, setTypedUsername] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const pathname = usePathname();
  const promo = usePromoCode({ preview });

  // Etiraf müştərilərinə mağaza istifadəçi adı lazım deyil.
  const isEtirafFlow = pathname === "/etiraf" || pathname?.startsWith("/etiraf/");

  const needsUsername =
    preview || (!isEtirafFlow && status === "authenticated" && Boolean((session?.user as { needsUsername?: boolean } | undefined)?.needsUsername));

  // Ana səhifədə yazılmış "belink.az/ad" varsa, istifadəçi yazmağa başlayana qədər sahədə göstərilir.
  const claimed = useSyncExternalStore(noopSubscribe, peekClaim, () => "");
  const username = typedUsername ?? claimed;
  const setUsername = setTypedUsername;

  if (!needsUsername) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (preview) {
      if (await promo.apply()) onPreviewDone?.(Boolean(promo.promo || promo.code.trim()), username);
      return;
    }
    setLoading(true);

    try {
      // Səhv kodda qeydiyyat dayanır ki, müştəri güzəştsiz qalmasın; kodu düzəldə və ya silə bilər.
      if (!(await promo.apply())) return;
      const res = await fetch("/api/user/username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Xəta baş verdi.");
        setLoading(false);
        return;
      }

      clearClaim();
      await update({ username: data.user.username });
      // Qeydiyyatdan sonra mağaza addım-addım qurulur: ad → dizayn → logo → əlaqə → ilk məhsul.
      window.location.href = "/onboarding";
    } catch {
      setError("Xəta baş verdi. Yenidən cəhd edin.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" />
      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex flex-col items-center text-center gap-2">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-1 shadow-md p-2.5 relative overflow-hidden">
            <Image src="/favicon.png" alt="Belink" width={44} height={44} className="object-contain" priority />
          </div>
          <span className="text-xs font-bold uppercase tracking-widest text-[#1a7a4a] bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
            Qeydiyyatın Tamamlanması
          </span>
          <h2 className="text-xl font-extrabold text-gray-900 mt-1">İstifadəçi Adınızı Qeyd Edin</h2>
          <p className="text-xs text-gray-500">
            Şəxsi səhifənizin ünvanı bu adla hazır olacaq: <br />
            <strong className="text-gray-800">belink.az/{username || "username"}</strong>
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-100 text-xs font-semibold text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="İstifadəçi Adı (Username)"
            type="text"
            required
            maxLength={30}
            value={username}
            onChange={(e) => setUsername(normalizeUsername(e.target.value))}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="məs: myshop"
            autoFocus
          />
          <PromoCodeField control={promo} />

          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="w-full py-3.5 rounded-full bg-[#1a7a4a] hover:bg-[#156040] text-white font-bold text-sm transition-all shadow-md shadow-emerald-200 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Yoxlanılır..." : "Qeydiyyatı Tamamla"}
          </button>
        </form>
      </div>
    </div>
  );
}
