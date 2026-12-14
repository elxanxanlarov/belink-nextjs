import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getPlanUsage } from "@/lib/planGuard";
import { PLAN_USER_SELECT, resolvePlan, shouldShowPlanNotice } from "@/lib/shopPlan";

/** Limit xəbərdarlığı müştəriyə göstərildi: 7 günlük sayım bu andan başlayır (yalnız bir dəfə yazılır). */
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }
    const userId = session.user.id;

    const usage = await getPlanUsage(userId);
    if (!usage) {
      return NextResponse.json({ error: "İstifadəçi tapılmadı." }, { status: 404 });
    }

    if (shouldShowPlanNotice(usage.plan, usage.products, usage.categories)) {
      // MongoDB-də yazılmamış sahə üçün "null" ilə yanaşı "sahə yoxdur" da yoxlanır.
      await prisma.user.updateMany({
        where: { id: userId, OR: [{ planNoticeAt: null }, { planNoticeAt: { isSet: false } }] },
        data: { planNoticeAt: new Date() },
      });
    }

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PLAN_USER_SELECT });
    return NextResponse.json({ plan: resolvePlan(user) });
  } catch (error) {
    console.error("Plan notice error:", error);
    return NextResponse.json({ error: "Xəta baş verdi." }, { status: 500 });
  }
}
