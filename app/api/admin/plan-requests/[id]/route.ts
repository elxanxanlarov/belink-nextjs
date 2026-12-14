import { NextRequest, NextResponse, after } from "next/server";
import { NOTIFY_USER_SELECT, notifyPaymentApproved, notifyPaymentRejected } from "@/lib/planNotifications";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { logActivity } from "@/lib/activity";
import { activatePaidPlan } from "@/lib/planActivation";
import { isPaidPlanId, isPlanMonths } from "@/data/shopPlans";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const MAX_NOTE = 300;

interface RouteProps {
  params: Promise<{ id: string }>;
}

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** action: approve (paket aktiv olur) | reject (müştəriyə səbəb göstərilir). */
export async function PATCH(req: NextRequest, { params }: RouteProps) {
  try {
    const session = await getAdminSession();
    if (!session) return bad("İcazə verilmədi.", 401);

    const { id } = await params;
    if (!OBJECT_ID.test(id)) return bad("Yanlış sorğu identifikatoru.");

    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return bad("Yanlış sorğu.");

    const request = await prisma.planRequest.findUnique({ where: { id } });
    if (!request) return bad("Sorğu tapılmadı.", 404);
    if (request.status !== "pending") return bad("Bu sorğuya artıq baxılıb.", 409);

    if (body.action === "approve") {
      const { plan, months, amount, userId } = request;
      if (!isPaidPlanId(plan) || !isPlanMonths(months)) return bad("Sorğudakı paket yanlışdır.");

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { isPremium: true, ...NOTIFY_USER_SELECT },
      });
      if (!user) return bad("Müştəri tapılmadı.", 404);
      if (user.isPremium) return bad("Bu mağaza müddətsiz premiumdur; paketi müştəri kartından dəyişin.", 409);

      // Eyni sorğunu iki admin eyni anda təsdiqləməsin: əvvəlcə "pending"-dən götürürük.
      const { count } = await prisma.planRequest.updateMany({
        where: { id, status: "pending" },
        data: { status: "processing" },
      });
      if (count === 0) return bad("Bu sorğuya artıq baxılıb.", 409);

      let endsAt: Date;
      try {
        ({ endsAt } = await activatePaidPlan({ userId, plan, months, amount, staffEmail: session.email, requestId: id }));
      } catch (error) {
        await prisma.planRequest.update({ where: { id }, data: { status: "pending" } });
        throw error;
      }

      await logActivity("plan_change", userId, { action: "activate", plan, months, amount, staff: session.email });
      after(() => notifyPaymentApproved(user, { plan, months, amount, endsAt, staff: session.email }));
      return NextResponse.json({ success: true, status: "approved" });
    }

    if (body.action === "reject") {
      const note = typeof body.note === "string" ? body.note.trim().slice(0, MAX_NOTE) : "";
      const { count } = await prisma.planRequest.updateMany({
        where: { id, status: "pending" },
        data: { status: "rejected", note: note || null, staffEmail: session.email, reviewedAt: new Date() },
      });
      if (count === 0) return bad("Bu sorğuya artıq baxılıb.", 409);

      await logActivity("plan_change", request.userId, { action: "reject", plan: request.plan, staff: session.email });
      const customer = await prisma.user.findUnique({ where: { id: request.userId }, select: NOTIFY_USER_SELECT });
      if (customer) {
        after(() => notifyPaymentRejected(customer, { plan: request.plan, note: note || null, staff: session.email }));
      }
      return NextResponse.json({ success: true, status: "rejected" });
    }

    return bad("Yanlış əməliyyat.");
  } catch (error) {
    console.error("Admin plan request update error:", error);
    return bad("Dəyişiklik yadda saxlanmadı.", 500);
  }
}
