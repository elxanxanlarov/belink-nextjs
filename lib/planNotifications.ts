// Paket bildirişləri: admin Telegram-da görür, düyməyə basıb müştəriyə hazır mətnlə WhatsApp-da yazır.

import { prisma } from "@/lib/prisma";
import { buildWhatsappUrl } from "@/lib/shopOrder";
import { escapeHtml, notificationsEnabled, sendTelegram, type TelegramButton } from "@/lib/telegram";
import { BAKU_OFFSET_MS, PLAN_USER_SELECT, formatAzDate, resolvePlan } from "@/lib/shopPlan";
import {
  EXPIRED_GRACE_DAYS,
  FREE_TRIAL_DAYS,
  PLAN_MONTH_LABELS,
  SHOP_PLANS,
  isPaidPlanId,
  isPlanMonths,
  planLimits,
} from "@/data/shopPlans";

const DAY_MS = 86_400_000;
/** Bitməyə bu qədər gün qalmış xatırlatma. */
const EXPIRY_REMINDER_DAYS = [7, 3, 1];
const TRIAL_REMINDER_DAYS = [3, 1];
/** Bir gündə ən çox bu qədər müştəri mesajı (Telegram limitlərinə düşməmək üçün). */
const MAX_DAILY = 40;

export const NOTIFY_USER_SELECT = {
  id: true,
  name: true,
  shopName: true,
  username: true,
  email: true,
  whatsappPhone: true,
} as const;

export interface NotifyUser {
  id: string;
  name: string | null;
  shopName: string | null;
  username: string | null;
  email: string | null;
  whatsappPhone: string | null;
}

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://belink.az").replace(/\/$/, "");
const plansUrl = () => `${siteUrl()}/dashboard/plans`;

function adminUrl(slug = ""): string | null {
  const id = process.env.ADMIN_SECRET_ID;
  return id ? `${siteUrl()}/admin-panel/${id}${slug ? `/${slug}` : ""}` : null;
}

const greetingName = (u: NotifyUser) => u.name?.split(" ")[0] || u.shopName || "";
const hello = (u: NotifyUser) => (greetingName(u) ? `Salam, ${greetingName(u)}!` : "Salam!");
const planName = (plan: string) => (isPaidPlanId(plan) ? SHOP_PLANS[plan].name : plan);
const monthsLabel = (months: number) => (isPlanMonths(months) ? PLAN_MONTH_LABELS[months] : `${months} ay`);

/** Telegram mesajında müştəri sətri: mağaza adı, linki və telefonu. */
function customerLines(u: NotifyUser): string {
  const title = u.shopName || u.name || u.username || u.email || "Mağaza";
  const lines = [`👤 <b>${escapeHtml(title)}</b>`];
  if (u.username) lines.push(`🔗 ${escapeHtml(`${siteUrl().replace(/^https?:\/\//, "")}/${u.username}`)}`);
  lines.push(u.whatsappPhone ? `📱 ${escapeHtml(u.whatsappPhone)}` : "📱 <i>WhatsApp nömrəsi yazılmayıb</i>");
  return lines.join("\n");
}

/** Müştəriyə yazmaq üçün düymə: mətn hazır doldurulur, nömrə yoxdursa kontakt seçilir. */
function whatsappButton(u: NotifyUser, text: string): TelegramButton {
  return { text: u.whatsappPhone ? "💬 Müştəriyə WhatsApp-da yaz" : "💬 WhatsApp (nömrə yoxdur)", url: buildWhatsappUrl(u.whatsappPhone, text) };
}

function withAdminButton(buttons: TelegramButton[], slug: string, text: string): TelegramButton[] {
  const url = adminUrl(slug);
  return url ? [...buttons, { text, url }] : buttons;
}

const customerPreview = (text: string) => `\n\n<i>Müştəriyə gedəcək mesaj:</i>\n<blockquote>${escapeHtml(text)}</blockquote>`;

// ───────────────────────── Anında bildirişlər ─────────────────────────

/** Müştəri kartla ödəyib çek yükləyib: şəkil ilə birlikdə gəlir. */
export async function notifyReceiptSubmitted(
  u: NotifyUser,
  request: { plan: string; months: number; amount: number; receiptUrl: string }
) {
  const text =
    `🧾 <b>Yeni ödəniş çeki</b>\n\n${customerLines(u)}\n\n` +
    `📦 ${escapeHtml(planName(request.plan))} · ${escapeHtml(monthsLabel(request.months))}\n` +
    `💰 <b>${escapeHtml(request.amount)} AZN</b>\n\nKarta pulun gəldiyini yoxlayıb admin paneldə təsdiqləyin.`;
  await sendTelegram({
    text,
    photoUrl: request.receiptUrl,
    buttons: withAdminButton([{ text: "🖼 Çeki tam ölçüdə aç", url: request.receiptUrl }], "odenisler", "✅ Admin paneldə təsdiqlə"),
  });
}

export async function notifyTrialStarted(u: NotifyUser, trialEndsAt: string | null) {
  const message = `${hello(u)} Belink-də Standart paketin ${FREE_TRIAL_DAYS} günlük ödənişsiz sınağı aktivdir (${formatAzDate(trialEndsAt)} tarixinədək). Bütün şablonları və bannerləri yoxlaya bilərsiniz. Sualınız olsa, buradan yazın 🙂`;
  await sendTelegram({
    text: `🎁 <b>Sınaq başladı</b> (Standart, ${FREE_TRIAL_DAYS} gün)\n\n${customerLines(u)}\n⏳ Bitir: ${escapeHtml(formatAzDate(trialEndsAt))}${customerPreview(message)}`,
    buttons: [whatsappButton(u, message)],
  });
}

/** İlk müştəri /hediyye linkindən Standart hədiyyəni aktiv edib. */
export async function notifyGiftClaimed(u: NotifyUser, data: { months: number; endsAt: Date }) {
  const message = `${hello(u)} ${data.months} aylıq Standart paket hədiyyəniz aktivdir 🎁 (${formatAzDate(data.endsAt)} tarixinədək). Bütün şablonlar, bannerlər və statistika açıqdır. Sualınız olsa, buradan yazın 🙂`;
  await sendTelegram({
    text: `🎁 <b>Hədiyyə aktiv edildi</b> (Standart, ${data.months} ay)\n\n${customerLines(u)}\n⏳ Bitir: ${escapeHtml(formatAzDate(data.endsAt))}${customerPreview(message)}`,
    buttons: [whatsappButton(u, message)],
  });
}

export async function notifyPaymentApproved(
  u: NotifyUser,
  data: { plan: string; months: number; amount: number; endsAt: Date; staff?: string | null }
) {
  const message = `${hello(u)} Ödənişiniz təsdiqləndi ✅ ${planName(data.plan)} paketi ${formatAzDate(data.endsAt)} tarixinədək aktivdir. Bizi seçdiyiniz üçün təşəkkür edirik!`;
  await sendTelegram({
    text:
      `✅ <b>Paket aktiv edildi</b>\n\n${customerLines(u)}\n\n📦 ${escapeHtml(planName(data.plan))} · ${escapeHtml(monthsLabel(data.months))} · ${escapeHtml(data.amount)} AZN\n` +
      `📅 ${escapeHtml(formatAzDate(data.endsAt))} tarixinədək${data.staff ? `\n👮 ${escapeHtml(data.staff)}` : ""}${customerPreview(message)}`,
    buttons: [whatsappButton(u, message)],
  });
}

export async function notifyPaymentRejected(u: NotifyUser, data: { plan: string; note: string | null; staff?: string | null }) {
  const message = `${hello(u)} Göndərdiyiniz ödəniş çekini təsdiqləyə bilmədik${data.note ? `: ${data.note}` : "."} Zəhmət olmasa yoxlayıb yenidən göndərin: ${plansUrl()}`;
  await sendTelegram({
    text: `❌ <b>Çek rədd edildi</b>\n\n${customerLines(u)}\n\n📦 ${escapeHtml(planName(data.plan))}${data.note ? `\n📝 ${escapeHtml(data.note)}` : ""}${customerPreview(message)}`,
    buttons: [whatsappButton(u, message)],
  });
}

// ───────────────────────── Gündəlik xatırlatmalar ─────────────────────────

type ReminderKind = "expiring" | "expired" | "graceEnded" | "trialEnding" | "trialEnded";

interface Reminder {
  kind: ReminderKind;
  user: NotifyUser;
  title: string;
  details: string;
  message: string;
}

/** Bakı təqvimi ilə gün nömrəsi: eyni gündə olan iki an eyni nömrəni alır. */
const bakuDay = (date: Date) => Math.floor((date.getTime() + BAKU_OFFSET_MS) / DAY_MS);
const daysBetween = (now: Date, target: Date) => bakuDay(target) - bakuDay(now);
const plusDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY_MS);

/** Bu gün kimə xatırlatma lazımdır. Gündə bir dəfə çağırılır, ona görə hər hadisə bir dəfə düşür. */
export async function collectReminders(now: Date = new Date()): Promise<Reminder[]> {
  const users = await prisma.user.findMany({
    where: {
      isPremium: { not: true },
      OR: [
        { plan: { in: ["standard", "pro"] }, planExpiresAt: { gte: plusDays(now, -EXPIRED_GRACE_DAYS - 2), lte: plusDays(now, 8) } },
        { trialStartedAt: { gte: plusDays(now, -FREE_TRIAL_DAYS - 2), lte: now } },
      ],
    },
    select: { ...NOTIFY_USER_SELECT, ...PLAN_USER_SELECT },
  });

  const reminders: Reminder[] = [];
  for (const u of users) {
    const expires = u.planExpiresAt;
    const hasPaid = isPaidPlanId(u.plan) && expires !== null;

    if (hasPaid && expires) {
      const name = planName(u.plan!);
      const left = daysBetween(now, expires);
      const graceEnd = plusDays(expires, EXPIRED_GRACE_DAYS);
      if (EXPIRY_REMINDER_DAYS.includes(left)) {
        reminders.push({
          kind: "expiring",
          user: u,
          title: `⏰ Paketin bitməsinə ${left} gün qalıb`,
          details: `📦 ${name} · bitir: ${formatAzDate(expires)}`,
          message: `${hello(u)} Belink-də ${name} paketinizin bitməsinə ${left} gün qalıb (${formatAzDate(expires)}). Mağazanız dayanmadan işləsin deyə paketi uzada bilərsiniz: ${plansUrl()}`,
        });
      } else if (left === 0) {
        reminders.push({
          kind: "expired",
          user: u,
          title: "⚠️ Paketin vaxtı bu gün bitdi",
          details: `📦 ${name} · ${EXPIRED_GRACE_DAYS} günlük möhlət: ${formatAzDate(graceEnd)} tarixinədək`,
          message: `${hello(u)} Belink-də ${name} paketinizin vaxtı bu gün bitdi. ${formatAzDate(graceEnd)} tarixinədək hər şey əvvəlki kimi işləyir, sonra mağaza ödənişsiz paketə keçəcək. Uzatmaq üçün: ${plansUrl()}`,
        });
      } else if (daysBetween(now, graceEnd) === 0) {
        reminders.push({
          kind: "graceEnded",
          user: u,
          title: "🔻 Mağaza ödənişsiz paketə keçdi",
          details: `📦 ${name} bitdi, möhlət də başa çatdı`,
          message: `${hello(u)} Belink-də ${name} paketinizin müddəti başa çatdı və mağazanız ödənişsiz paketə keçdi. Məhsullarınız silinməyib: paketi yeniləyən kimi hamısı geri qayıdır. ${plansUrl()}`,
        });
      }
      // Ödənişli paketi olan müştəriyə sınaq xatırlatması göndərilmir.
      if (left >= 0) continue;
    }

    if (u.trialStartedAt) {
      const trialEnd = plusDays(u.trialStartedAt, FREE_TRIAL_DAYS);
      const left = daysBetween(now, trialEnd);
      if (TRIAL_REMINDER_DAYS.includes(left)) {
        reminders.push({
          kind: "trialEnding",
          user: u,
          title: `⏳ Sınağın bitməsinə ${left} gün qalıb`,
          details: `🎁 Standart sınaq · bitir: ${formatAzDate(trialEnd)}`,
          message: `${hello(u)} Belink-də Standart paketin ödənişsiz sınağının bitməsinə ${left} gün qalıb (${formatAzDate(trialEnd)}). Şablon, banner və ${planLimits("standard", resolvePlan(u).promo).products} məhsul imkanını saxlamaq üçün paket seçə bilərsiniz: ${plansUrl()}`,
        });
      } else if (left === 0) {
        reminders.push({
          kind: "trialEnded",
          user: u,
          title: "🔚 Sınaq bu gün bitdi",
          details: "🎁 Standart sınaq başa çatdı, mağaza ödənişsiz paketə keçir",
          message: `${hello(u)} Belink-də ödənişsiz sınağınız bu gün başa çatdı və mağazanız ödənişsiz paketə (Klassik dizayn) keçdi. Məhsullarınız silinməyib, paket alanda hamısı geri qayıdır: ${plansUrl()}`,
        });
      }
    }
  }
  return reminders;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Bu günün xatırlatmalarını Telegram-a göndərir: əvvəl xülasə, sonra hər müştəri ayrıca düymə ilə. */
export async function sendDailyReminders(now: Date = new Date()): Promise<{ total: number; sent: number; enabled: boolean }> {
  if (!notificationsEnabled()) return { total: 0, sent: 0, enabled: false };

  const reminders = await collectReminders(now);
  if (reminders.length === 0) return { total: 0, sent: 0, enabled: true };

  const batch = reminders.slice(0, MAX_DAILY);
  const extra = reminders.length - batch.length;
  await sendTelegram({
    text: `📅 <b>Bu günün paket xatırlatmaları: ${reminders.length}</b>\n\nHər müştəri üçün aşağıda ayrıca mesaj var: düyməyə basın, WhatsApp hazır mətnlə açılacaq.${
      extra > 0 ? `\n\n⚠️ Yalnız ilk ${MAX_DAILY} göndərilir, qalan ${extra} admin paneldə.` : ""
    }`,
    buttons: withAdminButton([], "", "📋 Müştərilər"),
  });

  let sent = 0;
  for (const r of batch) {
    const ok = await sendTelegram({
      text: `${r.title}\n\n${customerLines(r.user)}\n${escapeHtml(r.details)}${customerPreview(r.message)}`,
      buttons: [whatsappButton(r.user, r.message)],
    });
    if (ok) sent++;
    await sleep(120);
  }
  return { total: reminders.length, sent, enabled: true };
}
