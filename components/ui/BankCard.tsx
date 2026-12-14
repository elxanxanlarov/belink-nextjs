import React from "react";
import { CreditCard } from "lucide-react";
import { formatCardNumber } from "@/lib/paymentCard";

interface BankCardProps {
  number: string;
  holder: string;
  bank: string;
  muted?: boolean;
  /** Sağ aşağı küncdəki düymə (məs. "Kopyala"). */
  action?: React.ReactNode;
}

/** Ödəniş kartının görünüşü: müştərinin ödəniş pəncərəsində və admin panelində eynidir. */
export const BankCard: React.FC<BankCardProps> = ({ number, holder, bank, muted = false, action }) => (
  <div
    className={`rounded-2xl text-white p-5 flex flex-col gap-4 bg-gradient-to-br ${
      muted ? "from-gray-500 to-gray-700" : "from-[#0f5c37] via-[#1a7a4a] to-[#0b2a20]"
    }`}
  >
    <div className="flex items-center justify-between gap-3 text-sm text-white/75">
      <span className="font-semibold truncate">{bank}</span>
      <CreditCard size={20} className="shrink-0" />
    </div>
    <p className="text-lg sm:text-xl font-black tracking-[0.08em] tabular-nums whitespace-nowrap">{formatCardNumber(number)}</p>
    <div className="flex items-end justify-between gap-3 min-h-10">
      <span className="text-sm font-semibold uppercase tracking-wide text-white/85 min-w-0 break-words">{holder}</span>
      {action}
    </div>
  </div>
);

export default BankCard;
