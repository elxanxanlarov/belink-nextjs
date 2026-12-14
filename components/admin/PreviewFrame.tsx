"use client";

import React, { useState } from "react";
import { ExternalLink, Monitor, Smartphone } from "lucide-react";

/** Səhifəni mobil və ya desktop enində göstərən çərçivə. */
export const PreviewFrame: React.FC<{ src: string; title: string }> = ({ src, title }) => {
  const [mobile, setMobile] = useState(true);
  const btn = (active: boolean) =>
    `min-h-10 px-4 rounded-full text-sm font-bold inline-flex items-center gap-2 cursor-pointer transition-colors ${
      active ? "bg-white text-gray-900 shadow-sm" : "text-gray-600"
    }`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div role="group" aria-label="Ekran" className="inline-flex bg-gray-100 p-1 rounded-full">
          <button onClick={() => setMobile(true)} aria-pressed={mobile} className={btn(mobile)}>
            <Smartphone size={15} /> Mobil
          </button>
          <button onClick={() => setMobile(false)} aria-pressed={!mobile} className={btn(!mobile)}>
            <Monitor size={15} /> Desktop
          </button>
        </div>
        <a
          href={src}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1a7a4a] hover:underline"
        >
          Ayrıca aç <ExternalLink size={14} />
        </a>
      </div>
      <div className="rounded-3xl border border-gray-200 bg-gray-100 p-2 sm:p-4 flex justify-center">
        <iframe
          key={src}
          src={src}
          title={title}
          className={`h-[760px] max-w-full rounded-2xl bg-white border border-gray-200 ${mobile ? "w-[390px]" : "w-full"}`}
        />
      </div>
    </div>
  );
};

export default PreviewFrame;
