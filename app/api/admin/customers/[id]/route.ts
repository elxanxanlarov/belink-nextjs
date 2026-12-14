import { NextRequest, NextResponse, after } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";
import { activateEarlyGift, activatePaidPlan } from "@/lib/planActivation";
import { NOTIFY_USER_SELECT, notifyGiftClaimed } from "@/lib/planNotifications";
import { EARLY_GIFT, isPaidPlanId, isPlanMonths, planPrice } from "@/data/shopPlans";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const MAX_AMOUNT = 10_000;

interface RouteProps {
  params: Promise<{ id: string }>;
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Mağazanın ödəniş tarixçəsi. */
export async function GET(_req: NextRequest, { params }: RouteProps) {
  try {
    if (!(await getAdminSession())) return bad("İcazə verilmədi.", 401);
    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış istifadəçi identifikatoru.");

    const payments = await prisma.planPayment.findMany({ where: { userId: id }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ payments });
  } catch (error) {
    console.error("Admin payments fetch error:", error);
    return bad("Ödəniş tarixçəsi yüklənmədi.", 500);
  }
}

/**
 * Müştərini və onun bütün məlumatlarını silir: məhsullar, kateqoriyalar, ödəniş tarixçəsi,
 * etiraflar, statistika, giriş sessiyaları. Geri qaytarılmır; təsdiq üçün istifadəçi adı göndərilir.
 */
export async function DELETE(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış istifadəçi identifikatoru.");

    const user = await prisma.user.findUnique({ where: { id }, select: { id: true, username: true, email: true } });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);

    const body = await req.json().catch(() => null);
    const expected = user.username ?? user.email ?? user.id;
    if (body?.confirm !== expected) return bad("Təsdiq yanlışdır.");

    // Statistika istifadəçiyə relation ilə bağlı deyil, ona görə ayrıca silinir;
    // qalanları (məhsul, kateqoriya, ödəniş, etiraf, hesab, sessiya) Cascade ilə gedir.
    await prisma.$transaction([
      prisma.shopDailyStat.deleteMany({ where: { userId: id } }),
      prisma.user.delete({ where: { id } }),
    ]);

    console.info(`Admin ${session.email} deleted customer ${id} (${expected})`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin customer delete error:", error);
    return bad("Müştəri silinərkən xəta baş verdi.", 500);
  }
}

/** action: gift (2 aylıq Standart hədiyyə), activate (paket + ödəniş qeydi), setExpiry (tarix düzəlişi), deactivate, lifetime. */
export async function PATCH(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış istifadəçi identifikatoru.");

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return bad("Yanlış sorğu.");

    const user = await prisma.user.findUnique({ where: { id }, select: PLAN_USER_SELECT });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);

    // Müddətsiz premium təsadüfən itməsin deyə ayrıca təsdiq tələb olunur.
    if (user.isPremium && body.action !== "lifetime" && body.confirmLifetime !== true) {
      return bad("Bu mağaza müddətsiz premiumdur. Dəyişmək üçün təsdiq lazımdır.", 409);
    }

    const discount = user.promoDiscountPercent ?? 0;

    switch (body.action) {
      case "gift": {
        if (user.isPremium) return bad("Bu mağazada müddətsiz premium var, hədiyyəyə ehtiyac yoxdur.", 409);
        if (user.plan === "pro" && user.planExpiresAt && user.planExpiresAt > new Date()) {
          return bad("Bu mağazada aktiv Pro paket var. Hədiyyə onu Standarta endirərdi.", 409);
        }
        const period = await activateEarlyGift(id, { staffEmail: session.email, repeat: body.repeat === true });
        if (!period) return bad("Bu müştəri hədiyyəni artıq alıb. Pəncərəni yenidən açıb baxın.", 409);

        const notifyUser = await prisma.user.findUniqueOrThrow({ where: { id }, select: NOTIFY_USER_SELECT });
        after(() => notifyGiftClaimed(notifyUser, { months: EARLY_GIFT.months, endsAt: period.endsAt }));
        break;
      }
      case "activate": {
        const { plan, months } = body;
        if (!isPaidPlanId(plan) || !isPlanMonths(months)) return bad("Paket və ya müddət yanlışdır.");
        const amount = body.amount === undefined ? planPrice(plan, months, discount) : Number(body.amount);
        if (!Number.isFinite(amount) || amount < 0 || amount > MAX_AMOUNT) return bad("Məbləğ yanlışdır.");

        await activatePaidPlan({ userId: id, plan, months, amount, staffEmail: session.email });
        break;
      }
      case "setExpiry": {
        const expiresAt = new Date(typeof body.expiresAt === "string" ? body.expiresAt : "");
        if (!isPaidPlanId(user.plan)) return bad("Əvvəlcə paket aktiv edilməlidir.");
        if (Number.isNaN(expiresAt.getTime())) return bad("Tarix yanlışdır.");
        await prisma.user.update({ where: { id }, data: { planExpiresAt: expiresAt } });
        break;
      }
      case "deactivate":
        await prisma.user.update({ where: { id }, data: { plan: null, planExpiresAt: null, isPremium: false } });
        break;
      case "lifetime":
        await prisma.user.update({ where: { id }, data: { isPremium: true, plan: null, planExpiresAt: null } });
        break;
      default:
        return bad("Yanlış əməliyyat.");
    }

    await logActivity("plan_change", id, {
      action: body.action,
      plan: body.action === "activate" ? body.plan : body.action === "gift" ? EARLY_GIFT.plan : undefined,
      months: body.action === "activate" ? body.months : body.action === "gift" ? EARLY_GIFT.months : undefined,
      amount: body.action === "activate" ? (body.amount === undefined ? planPrice(body.plan, body.months, discount) : Number(body.amount)) : undefined,
      staff: session.email,
    });

    const updated = await prisma.user.findUniqueOrThrow({ where: { id }, select: PLAN_USER_SELECT });
    return NextResponse.json({ success: true, plan: resolvePlan(updated) });
  } catch (error) {
    console.error("Admin customer update error:", error);
    return bad("Dəyişikliyi yadda saxlayarkən xəta baş verdi.", 500);
  }
}
