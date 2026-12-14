/** Müştərinin ödəniş pəncərəsində gördüyü kart. */
export interface PaymentCardInfo {
  id: string;
  number: string;
  holder: string;
  bank: string;
}

/** Admin panelində: gizlədilmiş kartlar da görünür. */
export interface AdminPaymentCard extends PaymentCardInfo {
  active: boolean;
}

export const MAX_PAYMENT_CARDS = 10;
const MAX_TEXT = 60;

export const cardDigits = (value: string) => value.replace(/\D/g, "");

/** "4169738812345678" → "4169 7388 1234 5678" */
export const formatCardNumber = (value: string) =>
  cardDigits(value)
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");

/** Luhn yoxlaması: səhv yığılmış rəqəmi tutur ki, müştəri pulu başqa karta göndərməsin. */
export function isValidCardNumber(digits: string): boolean {
  if (!/^\d{16}$/.test(digits) || /^0+$/.test(digits)) return false;
  const sum = [...digits].reduce((total, char, index) => {
    const doubled = Number(char) * (index % 2 === 0 ? 2 : 1);
    return total + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return sum % 10 === 0;
}

type ParsedCard = { data: { number: string; holder: string; bank: string } } | { error: string };

/** Forma və server eyni qaydalarla yoxlayır; nömrə bazada boşluqsuz saxlanır. */
export function parsePaymentCard(input: Record<string, unknown>): ParsedCard {
  const text = (value: unknown) => (typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "");
  const number = cardDigits(text(input.number));
  const holder = text(input.holder);
  const bank = text(input.bank);

  if (number.length !== 16) return { error: "Kart nömrəsi 16 rəqəm olmalıdır." };
  if (!isValidCardNumber(number)) return { error: "Kart nömrəsi yanlışdır, rəqəmləri yoxlayın." };
  if (!holder || holder.length > MAX_TEXT) return { error: "Kart sahibinin adını yazın." };
  if (!bank || bank.length > MAX_TEXT) return { error: "Bankın adını yazın." };
  return { data: { number, holder, bank } };
}
