import { NextResponse } from "next/server";
import { sendBackup } from "@/lib/backup";

export const maxDuration = 60;

/** Vercel hər gecə 03:00-da (Bakı) çağırır: bazanın zip nüsxəsi Telegram-a gedir. CRON_SECRET tələb olunur. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    return NextResponse.json(await sendBackup());
  } catch (error) {
    console.error("Backup failed:", error);
    return NextResponse.json({ error: "Backup göndərilmədi." }, { status: 500 });
  }
}
