import { NextResponse, after } from "next/server";
import { auth } from "@/lib/auth";
import { EARLY_GIFT } from "@/data/shopPlans";
import { logActivity } from "@/lib/activity";
import { earlyGiftState } from "@/lib/earlyGift";
import { activateEarlyGift } from "@/lib/planActivation";
import { NOTIFY_USER_SELECT, notifyGiftClaimed } from "@/lib/planNotifications";
import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT } from "@/lib/shopPlan";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

const REFUSALS = {
  claimed: "Hədiyyəni artıq aktiv etmisiniz.",
  notEligible: "Bu hədiyyə yalnız ilk müştərilərimiz üçündür.",
  expired: "Hədiyyəni aktiv etmə müddəti bitib.",
  hasPremium: "Sizdə artıq Pro paket var.",
} as const;

/** İlk müştərilərə Standart paketin EARLY_GIFT.months aylıq hədiyyəsini aktiv edir (bir dəfə). */
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("Əvvəlcə daxil olun.", 401);
    const userId = session.user.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { ...PLAN_USER_SELECT, giftClaimedAt: true },
    });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);

    const state = earlyGiftState(user);
    if (state !== "offer") return bad(REFUSALS[state], 409);

    const period = await activateEarlyGift(userId);
    if (!period) return bad(REFUSALS.claimed, 409);

    await logActivity("plan_change", userId, { action: "gift", plan: EARLY_GIFT.plan, months: EARLY_GIFT.months, amount: 0 });

    const notifyUser = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: NOTIFY_USER_SELECT });
    after(() => notifyGiftClaimed(notifyUser, { months: EARLY_GIFT.months, endsAt: period.endsAt }));

    return NextResponse.json({ endsAt: period.endsAt.toISOString() });
  } catch (error) {
    console.error("Gift claim error:", error);
    return bad("Hədiyyə aktiv edilmədi. Yenidən cəhd edin.", 500);
  }
}
