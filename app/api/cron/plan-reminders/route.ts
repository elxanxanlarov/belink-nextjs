import { NextResponse } from "next/server";
import { sendDailyReminders } from "@/lib/planNotifications";

export const maxDuration = 60;

/**
 * Gündəlik paket xatırlatmaları (vercel.json → schedules.plan-reminders, hər gün 10:00 Bakı vaxtı).
 * Route açıq internetdədir, ona görə hər sorğuda CRON_SECRET yoxlanılır.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const result = await sendDailyReminders();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Plan reminders cron error:", error);
    return NextResponse.json({ error: "Xatırlatmalar göndərilmədi." }, { status: 500 });
  }
}
