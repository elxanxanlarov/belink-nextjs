"use client";

import React, { useId } from "react";
import { Check, Loader2, Ticket } from "lucide-react";
import { describePromo, promoLabel } from "@/lib/promo";
import type { PromoCodeControl } from "@/components/promo/usePromoCode";

interface PromoCodeFieldProps {
  control: PromoCodeControl;
  /** "Tətbiq et" düyməsi; yoxdursa kod formanın öz düyməsi ilə göndərilir. */
  withButton?: boolean;
  /** Standart paket (və ya sınağı) hazırda açıqdır: güzəşt dərhal işləyir. Bilinmirsə ümumi mətn göstərilir. */
  standardActive?: boolean;
}

/** Promo kod sahəsi: qeydiyyat pəncərəsi, hədiyyə səhifəsi və paneldəki Paketim bölməsi. */
export default function PromoCodeField({ control, withButton = false, standardActive }: PromoCodeFieldProps) {
  const id = useId();
  const { code, setCode, promo, error, busy, apply } = control;

  if (promo) {
    return (
      <p role="status" className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-950">
        <Check size={17} strokeWidth={3} className="shrink-0 mt-0.5 text-[#1a7a4a]" />
        <span>
          <strong>{promoLabel(promo.code)}</strong> kodu aktivdir: {describePromo(promo)}.
          {promo.standardProducts && standardActive === true && ` Paketiniz aktivdir, indi ${promo.standardProducts} məhsula qədər əlavə edə bilərsiniz.`}
          {promo.standardProducts && standardActive === false && " Standart paket aktiv olan kimi işləyəcək."}
        </span>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 text-left">
      <label htmlFor={id} className="text-xs font-bold text-gray-700">
        Promo kod <span className="font-normal text-gray-500">(varsa)</span>
      </label>
      <div className="flex gap-2">
        <div className="relative flex-1 min-w-0">
          <Ticket size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            id={id}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || !withButton) return;
              e.preventDefault();
              void apply();
            }}
            maxLength={20}
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="məs: promo1"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className="w-full min-h-12 pl-10 pr-4 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-900 placeholder:font-normal focus:outline-none focus:border-[#1a7a4a] focus:ring-1 focus:ring-[#1a7a4a]"
          />
        </div>
        {withButton && (
          <button
            type="button"
            onClick={() => void apply()}
            disabled={busy || !code.trim()}
            className="shrink-0 min-h-12 px-5 rounded-2xl bg-gray-900 hover:bg-gray-700 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default"
          >
            {busy && <Loader2 size={15} className="animate-spin" />} Tətbiq et
          </button>
        )}
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs font-semibold text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
