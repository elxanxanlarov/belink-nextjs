import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { prisma } from "@/lib/prisma";
import { PROMO_CODE_PATTERN, normalizePromoCode } from "@/lib/promo";
import { checkRateLimit } from "@/lib/rateLimit";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/**
 * Müştəri promo kodu hesabına tətbiq edir (hər hesaba bir kod). Güzəştlər istifadəçiyə köçürülür:
 * kod sonradan söndürülsə və ya silinsə də onu almış müştəri güzəştini itirmir.
 */
export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("Əvvəlcə daxil olun.", 401);
    const userId = session.user.id;

    if (!checkRateLimit(`promo_${userId}`, 1000).allowed) {
      return bad("Çox tez-tez sorğu göndərirsiniz. 1 saniyə gözləyin.", 429);
    }

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    const code = normalizePromoCode(body?.code);
    if (!PROMO_CODE_PATTERN.test(code)) return bad("Belə promo kod yoxdur.", 404);

    const user = await prisma.user.findUnique({ where: { id: userId }, select: PLAN_USER_SELECT });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);
    if (user.promoCode === code) {
      const plan = resolvePlan(user);
      return NextResponse.json({ promo: plan.promo, plan });
    }
    if (user.promoCode) return bad("Hesabınızda artıq promo kod var.", 409);

    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.active) return bad("Belə promo kod yoxdur.", 404);
    if (promo.expiresAt && promo.expiresAt <= new Date()) return bad("Bu promo kodun vaxtı bitib.", 409);

    // Yer əvvəlcə tutulur ki, eyni anda gələn sorğular istifadə limitini keçməsin.
    const { count: reserved } = await prisma.promoCode.updateMany({
      where: { id: promo.id, active: true, ...(promo.maxUses === null ? {} : { usedCount: { lt: promo.maxUses } }) },
      data: { usedCount: { increment: 1 } },
    });
    if (reserved === 0) return bad("Bu promo kodun istifadə sayı bitib.", 409);

    const { count: applied } = await prisma.user.updateMany({
      where: { id: userId, OR: [{ promoCode: null }, { promoCode: { isSet: false } }] },
      data: {
        promoCode: promo.code,
        promoStandardProducts: promo.standardProducts,
        promoDiscountPercent: promo.discountPercent,
        promoAppliedAt: new Date(),
      },
    });
    if (applied === 0) {
      await prisma.promoCode.updateMany({ where: { id: promo.id }, data: { usedCount: { decrement: 1 } } });
      return bad("Hesabınızda artıq promo kod var.", 409);
    }

    await logActivity("plan_change", userId, { action: "promo", code: promo.code });
    const updated = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PLAN_USER_SELECT });
    const plan = resolvePlan(updated);
    return NextResponse.json({ promo: plan.promo, plan });
  } catch (error) {
    console.error("Promo code apply error:", error);
    return bad("Promo kod tətbiq olunmadı. Yenidən cəhd edin.", 500);
  }
}
