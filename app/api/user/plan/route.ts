import { NextResponse, after } from "next/server";
import { auth } from "@/lib/auth";
import { NOTIFY_USER_SELECT, notifyReceiptSubmitted } from "@/lib/planNotifications";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { checkRateLimit } from "@/lib/rateLimit";
import { isPaidPlanId, isPlanMonths, planPrice } from "@/data/shopPlans";

const HISTORY_LIMIT = 24;
const REQUEST_LIMIT = 10;

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Çek yalnız öz Cloudinary hesabımıza yüklənmiş şəkil ola bilər. */
function isReceiptUrl(value: unknown): value is string {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME;
  return (
    typeof value === "string" &&
    value.length <= 500 &&
    value.startsWith(cloud ? `https://res.cloudinary.com/${cloud}/image/` : "https://res.cloudinary.com/")
  );
}

/** Müştərinin ödəniş tarixçəsi və çek sorğuları (ən yenisi birinci). */
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("İcazə verilmədi.", 401);
    const userId = session.user.id;

    const [payments, requests] = await Promise.all([
      prisma.planPayment.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: HISTORY_LIMIT,
        select: { id: true, plan: true, months: true, amount: true, startsAt: true, endsAt: true, createdAt: true },
      }),
      prisma.planRequest.findMany({
        where: { userId, status: { not: "cancelled" } },
        orderBy: { createdAt: "desc" },
        take: REQUEST_LIMIT,
        select: { id: true, plan: true, months: true, amount: true, status: true, note: true, createdAt: true, reviewedAt: true },
      }),
    ]);

    return NextResponse.json({ payments, requests });
  } catch (error) {
    console.error("Plan history error:", error);
    return bad("Tarixçə yüklənmədi.", 500);
  }
}

/**
 * Müştəri kartla ödəyib çeki yükləyir: sorğu admin panelində "gözləyir" kimi görünür.
 * Qiymət serverdə hesablanır; paket yalnız admin təsdiqləyəndə aktiv olur.
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("İcazə verilmədi.", 401);
    const userId = session.user.id;

    if (!checkRateLimit(`plan_request_${userId}`, 5000).allowed) {
      return bad("Çox tez-tez sorğu göndərirsiniz.", 429);
    }

    const { plan, months, receiptUrl } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (!isPaidPlanId(plan) || !isPlanMonths(months)) return bad("Paket və ya müddət yanlışdır.");
    if (!isReceiptUrl(receiptUrl)) return bad("Ödəniş çekini yükləyin.");

    const pending = await prisma.planRequest.findFirst({ where: { userId, status: "pending" }, select: { id: true } });
    if (pending) return bad("Əvvəlki ödənişiniz hələ yoxlanılır. Təsdiqlənəndən sonra yenisini göndərə bilərsiniz.", 409);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isPremium: true, promoDiscountPercent: true, ...NOTIFY_USER_SELECT },
    });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);
    if (user.isPremium) return bad("Mağazanız müddətsiz premiumdur, paket almağa ehtiyac yoxdur.");

    const amount = planPrice(plan, months, user.promoDiscountPercent ?? 0);
    const request = await prisma.planRequest.create({
      data: { userId, plan, months, amount, receiptUrl },
      select: { id: true, plan: true, months: true, amount: true, status: true, note: true, createdAt: true, reviewedAt: true },
    });
    await logActivity("plan_request", userId, { plan, months, amount });
    // Telegram cavabı gözlətməsin: göndərmə cavabdan sonra gedir.
    after(() => notifyReceiptSubmitted(user, { plan, months, amount, receiptUrl }));

    return NextResponse.json({ request }, { status: 201 });
  } catch (error) {
    console.error("Plan request error:", error);
    return bad("Sorğu göndərilmədi.", 500);
  }
}

/** Müştəri gözləyən sorğusunu ləğv edir (məs. səhv çek yükləyib). */
export async function DELETE() {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("İcazə verilmədi.", 401);

    const { count } = await prisma.planRequest.updateMany({
      where: { userId: session.user.id, status: "pending" },
      data: { status: "cancelled", reviewedAt: new Date() },
    });
    if (count === 0) return bad("Gözləyən sorğu yoxdur.", 404);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Plan request cancel error:", error);
    return bad("Sorğu ləğv edilmədi.", 500);
  }
}
