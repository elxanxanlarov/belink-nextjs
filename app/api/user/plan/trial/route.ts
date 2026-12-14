import { NextResponse, after } from "next/server";
import { auth } from "@/lib/auth";
import { NOTIFY_USER_SELECT, notifyTrialStarted } from "@/lib/planNotifications";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Standart paketin 14 günlük ödənişsiz sınağını başladır. Hər müştəri yalnız bir dəfə istifadə edə bilər. */
export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) return bad("İcazə verilmədi.", 401);
    const userId = session.user.id;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: PLAN_USER_SELECT });
    if (!user) return bad("İstifadəçi tapılmadı.", 404);

    const current = resolvePlan(user);
    if (current.status === "active" || current.status === "grace" || current.status === "lifetime") {
      return bad("Sizdə artıq aktiv paket var.", 409);
    }
    if (!current.trialAvailable) return bad("Ödənişsiz sınaqdan artıq istifadə etmisiniz.", 409);

    // Eyni anda iki basış sınağı iki dəfə başlatmasın: yalnız boş sahə yazılır.
    const { count } = await prisma.user.updateMany({
      where: { id: userId, OR: [{ trialStartedAt: null }, { trialStartedAt: { isSet: false } }] },
      data: { trialStartedAt: new Date() },
    });
    if (count === 0) return bad("Ödənişsiz sınaqdan artıq istifadə etmisiniz.", 409);

    await logActivity("plan_change", userId, { action: "trial", plan: "standard" });

    const updated = await prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { ...PLAN_USER_SELECT, ...NOTIFY_USER_SELECT },
    });
    const plan = resolvePlan(updated);
    after(() => notifyTrialStarted(updated, plan.trialEndsAt));
    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Trial start error:", error);
    return bad("Sınaq başladılmadı.", 500);
  }
}
