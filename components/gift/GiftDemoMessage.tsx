import React from "react";
import Link from "next/link";
import { earlyGiftMessage } from "@/data/shopPlans";

/** Müştəriyə göndərilən mesajın söhbətdəki görünüşü; link növbəti addımı açır. */
export default function GiftDemoMessage({ href }: { href: string }) {
  const [before, rest] = earlyGiftMessage().split("belink.az/hediyye");
  const [middle, after] = rest.split("belink.az/paketler?hediyye=1");
  return (
    <main className="min-h-dvh bg-[#efeae2] flex flex-col">
      <header className="bg-[#1a7a4a] text-white px-4 py-3 flex items-center gap-3">
        <span className="w-9 h-9 rounded-full bg-white text-[#1a7a4a] font-black flex items-center justify-center">b</span>
        <span className="font-bold">Belink</span>
      </header>
      <div className="p-4">
        <p className="max-w-[92%] bg-white rounded-2xl rounded-tl-sm shadow-sm px-4 py-3 text-[15px] leading-relaxed text-gray-900 whitespace-pre-wrap">
          {before}
          <Link href={href} className="font-semibold text-sky-700 underline">
            belink.az/hediyye
          </Link>
          {middle}
          <a href="/paketler?hediyye=1" target="_blank" rel="noopener noreferrer" className="font-semibold text-sky-700 underline">
            belink.az/paketler?hediyye=1
          </a>
          {after}
        </p>
      </div>
    </main>
  );
}
