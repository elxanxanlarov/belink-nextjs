import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { PLAN_REQUEST_STATUSES, type PlanRequestStatus } from "@/types/planRequest";

const PAGE_SIZE = 50;

const isStatus = (value: unknown): value is PlanRequestStatus =>
  typeof value === "string" && (PLAN_REQUEST_STATUSES as readonly string[]).includes(value);

/** Çek sorğuları: ?status=pending (standart) | approved | rejected | cancelled. */
export async function GET(req: NextRequest) {
  try {
    if (!(await getAdminSession())) return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });

    const raw = req.nextUrl.searchParams.get("status");
    const status: PlanRequestStatus = isStatus(raw) ? raw : "pending";

    const [requests, pendingCount] = await Promise.all([
      prisma.planRequest.findMany({
        where: { status },
        orderBy: { createdAt: status === "pending" ? "asc" : "desc" },
        take: PAGE_SIZE,
        include: {
          user: { select: { id: true, name: true, email: true, image: true, username: true, shopName: true } },
        },
      }),
      prisma.planRequest.count({ where: { status: "pending" } }),
    ]);

    return NextResponse.json({ requests, pendingCount });
  } catch (error) {
    console.error("Admin plan requests error:", error);
    return NextResponse.json({ error: "Sorğular yüklənmədi." }, { status: 500 });
  }
}
