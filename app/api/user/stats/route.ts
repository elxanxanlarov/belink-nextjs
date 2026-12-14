import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";
import { getShopStats } from "@/lib/shopStats";

const ALLOWED_DAYS = [7, 30, 90, 365];

export async function GET(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: PLAN_USER_SELECT });
    if (!user) {
      return NextResponse.json({ error: "İstifadəçi tapılmadı." }, { status: 404 });
    }

    // Dərinlik və müddət klientdən deyil, paketdən asılıdır.
    const plan = resolvePlan(user);
    const requested = Number(new URL(req.url).searchParams.get("days"));
    const days = Math.min(ALLOWED_DAYS.includes(requested) ? requested : plan.statsDays, plan.statsDays);

    return NextResponse.json({ stats: await getShopStats(session.user.id, plan.statsLevel, days) });
  } catch (error) {
    console.error("Shop stats error:", error);
    return NextResponse.json({ error: "Statistika yüklənərkən xəta baş verdi." }, { status: 500 });
  }
}
