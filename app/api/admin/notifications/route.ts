import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { escapeHtml, isTelegramConfigured, notificationsEnabled, sendTelegram } from "@/lib/telegram";
import { sendDailyReminders } from "@/lib/planNotifications";
import { sendBackup } from "@/lib/backup";

export const maxDuration = 60;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Telegram bildirişlərinin vəziyyəti. */
export async function GET() {
  if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);
  return NextResponse.json({ configured: isTelegramConfigured(), enabled: notificationsEnabled() });
}

/** action: test (yoxlama mesajı) | reminders (bu günün xatırlatmalarını indi göndər) | backup (bazanın zip nüsxəsi). */
export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) return bad("İcazə verilmədi.", 401);
  if (!isTelegramConfigured()) return bad("TELEGRAM_BOT_TOKEN və TELEGRAM_CHAT_ID .env-də yazılmayıb.", 409);
  if (!checkRateLimit(`admin_notify_${session.email}`, 10_000).allowed) return bad("Bir az gözləyin.", 429);

  const body = (await req.json().catch(() => null)) as { action?: string } | null;

  if (body?.action === "test") {
    const ok = await sendTelegram(
      { text: `✅ <b>Belink bildirişləri işləyir</b>\n\nTest mesajını göndərən: ${escapeHtml(session.email)}` },
      { force: true }
    );
    return ok ? NextResponse.json({ success: true }) : bad("Telegram mesajı getmədi. Token və chat id-ni yoxlayın.", 502);
  }

  if (body?.action === "reminders") {
    if (!notificationsEnabled()) return bad("Bildirişlər söndürülüb (TELEGRAM_NOTIFICATIONS=off).", 409);
    const result = await sendDailyReminders();
    return NextResponse.json({ success: true, ...result });
  }

  if (body?.action === "backup") {
    try {
      await sendBackup();
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("Backup failed:", error);
      return bad("Backup göndərilmədi.", 502);
    }
  }

  return bad("Yanlış əməliyyat.");
}
