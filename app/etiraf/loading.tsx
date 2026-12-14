import Image from "next/image";

/** Etiraf səhifələri yüklənərkən — belink yox, Etiraf loqosu ilə. */
export default function EtirafLoading() {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-[radial-gradient(ellipse_at_center,#fffaf5_0%,#f6e3d8_100%)]">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-4 border-rose-100 border-t-[#8b1424] animate-spin" />
          <div className="w-20 h-20 rounded-full bg-white shadow-md flex items-center justify-center p-2 overflow-hidden">
            <Image src="/etiraf/icon.png" alt="Etiraf" width={64} height={64} className="w-full h-full object-contain" priority />
          </div>
        </div>
        <span className="text-2xl font-black italic text-[#8b1424] tracking-tight">Etiraf</span>
        <span className="text-[11px] font-extrabold text-[#8b1424]/60 tracking-widest uppercase animate-pulse">
          Yüklənir...
        </span>
      </div>
    </div>
  );
}
