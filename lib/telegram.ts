// Admin bildirişləri üçün Telegram botu. Token və chat id .env-dədir; yoxdursa heç nə göndərilmir.

export interface TelegramButton {
  text: string;
  url: string;
}

interface TelegramMessage {
  /** HTML formatında mətn (escapeHtml ilə təmizlənmiş). */
  text: string;
  /** Hər sətirdə bir düymə. */
  buttons?: TelegramButton[];
  /** Verilsə şəkil göndərilir, mətn onun altında yazılır (ən çox 1024 simvol). */
  photoUrl?: string;
}

const API = "https://api.telegram.org";
const CAPTION_LIMIT = 1024;
const TEXT_LIMIT = 4096;

export function isTelegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID);
}

/** Bildirişlər söndürülübsə (TELEGRAM_NOTIFICATIONS=off) və ya açar yoxdursa göndərilmir. */
export function notificationsEnabled(): boolean {
  return isTelegramConfigured() && process.env.TELEGRAM_NOTIFICATIONS !== "off";
}

export function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

/**
 * Mesaj göndərir. Heç vaxt xəta atmır: bildiriş getməsə də əsas əməliyyat (ödəniş, təsdiq) işləməlidir.
 * `force` — söndürülmüş olsa belə göndərir (admin test mesajı üçün).
 */
export async function sendTelegram(message: TelegramMessage, options: { force?: boolean } = {}): Promise<boolean> {
  if (!(options.force ? isTelegramConfigured() : notificationsEnabled())) return false;

  const token = process.env.TELEGRAM_BOT_TOKEN!;
  const chatId = process.env.TELEGRAM_CHAT_ID!;
  const reply_markup = message.buttons?.length
    ? { inline_keyboard: message.buttons.map((b) => [{ text: b.text, url: b.url }]) }
    : undefined;

  const send = (method: string, body: Record<string, unknown>) =>
    fetch(`${API}/bot${token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, parse_mode: "HTML", reply_markup, ...body }),
    });

  try {
    if (message.photoUrl && message.text.length <= CAPTION_LIMIT) {
      const res = await send("sendPhoto", { photo: message.photoUrl, caption: message.text });
      if (res.ok) return true;
      console.error("Telegram sendPhoto failed:", res.status, await res.text().catch(() => ""));
      // Şəkil getmədisə heç olmasa mətn getsin.
    }
    const res = await send("sendMessage", {
      text: message.text.slice(0, TEXT_LIMIT),
      link_preview_options: { is_disabled: true },
    });
    if (!res.ok) console.error("Telegram sendMessage failed:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (error) {
    console.error("Telegram error:", error);
    return false;
  }
}

interface TelegramDocument {
  fileName: string;
  data: Buffer;
  contentType: string;
  /** HTML formatında mətn (ən çox 1024 simvol). */
  caption?: string;
}

/**
 * Fayl göndərir (səssiz bildirişlə). Xəta atmır, alınmasa false qaytarır.
 * Bildirişlər söndürülsə də işləyir: backup onlardan asılı deyil.
 */
export async function sendTelegramDocument(doc: TelegramDocument): Promise<boolean> {
  if (!isTelegramConfigured()) return false;
  const form = new FormData();
  form.set("chat_id", process.env.TELEGRAM_CHAT_ID!);
  form.set("parse_mode", "HTML");
  form.set("disable_notification", "true");
  if (doc.caption) form.set("caption", doc.caption.slice(0, CAPTION_LIMIT));
  form.set("document", new Blob([new Uint8Array(doc.data)], { type: doc.contentType }), doc.fileName);
  try {
    const res = await fetch(`${API}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendDocument`, { method: "POST", body: form });
    if (!res.ok) console.error("Telegram sendDocument failed:", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (error) {
    console.error("Telegram error:", error);
    return false;
  }
}
