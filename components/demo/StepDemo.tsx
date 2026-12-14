"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { DEMO_MESSAGE, type DemoStep } from "@/lib/demo";

interface StepDemoProps {
  steps: readonly DemoStep[];
  /** Addımın çərçivədə açılan ünvanı. `promo`: nümunədə promo kod yazılıb. */
  screen: (id: string, promo: boolean) => string;
}

/** Yuxarıda addımın izahı, aşağıda müştərinin ekranı. İçəridəki düymələr də növbəti addıma aparır. */
export default function StepDemo({ steps, screen }: StepDemoProps) {
  const [index, setIndex] = useState(0);
  const [promo, setPromo] = useState(false);
  /** `visit` artanda çərçivə yenidən yüklənir; içəridə gəzəndə yalnız `index` dəyişir. */
  const [frame, setFrame] = useState({ src: screen(steps[0].id, false), visit: 0 });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.data?.type !== DEMO_MESSAGE) return;
      const next = steps.findIndex((s) => s.id === e.data.step);
      if (next < 0) return;
      setIndex(next);
      setPromo(Boolean(e.data.promo));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [steps]);

  const go = (next: number) => {
    const keepPromo = promo && next > 0;
    setIndex(next);
    setPromo(keepPromo);
    setFrame((f) => ({ src: screen(steps[next].id, keepPromo), visit: f.visit + 1 }));
  };

  const step = steps[index];
  const last = index === steps.length - 1;

  return (
    <div className="h-dvh bg-gray-900 flex flex-col items-center">
      <header className="w-full max-w-[430px] text-white px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => go(index - 1)}
          disabled={index === 0}
          aria-label="Əvvəlki addım"
          className="shrink-0 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-default"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="flex-1 min-w-0 min-h-[4.5rem] flex flex-col justify-center" aria-live="polite">
          <p className="text-sm font-extrabold">
            <span className="text-emerald-300 tabular-nums">
              {index + 1}/{steps.length}
            </span>{" "}
            {step.label}
          </p>
          <p className="text-xs text-white/75 leading-snug mt-0.5">{step.hint}</p>
        </div>
        <button
          onClick={() => go(last ? 0 : index + 1)}
          aria-label={last ? "Əvvəldən başla" : "Növbəti addım"}
          className="shrink-0 w-11 h-11 rounded-full bg-[#1a7a4a] hover:bg-[#156040] flex items-center justify-center cursor-pointer"
        >
          {last ? <RotateCcw size={18} /> : <ChevronRight size={20} />}
        </button>
      </header>
      <iframe
        key={frame.visit}
        src={frame.src}
        title="Müştərinin ekranı"
        className="w-full max-w-[430px] flex-1 min-h-0 bg-white border-0 rounded-t-3xl"
      />
    </div>
  );
}
