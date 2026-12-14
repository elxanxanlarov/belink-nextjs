import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/adminSession";
import { prisma } from "@/lib/prisma";
import { BAKU_OFFSET_MS } from "@/lib/shopPlan";
import {
  ACTIVITY_GROUPS,
  isActivityGroup,
  type ActivityItem,
  type ActivityMeta,
  type ActivityResponse,
  type ActivityType,
} from "@/lib/activityShared";

const PAGE_SIZE = 40;
const OBJECT_ID = /^[a-f0-9]{24}$/i;
/** Günün sifariş məbləği hesablananda oxunan ən çox qeyd. */
const SUMMARY_ORDER_CAP = 2000;

/** Bakı vaxtı ilə bu günün başlanğıcı (UTC). */
function bakuDayStart(now: Date): Date {
  const local = new Date(now.getTime() + BAKU_OFFSET_MS);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) - BAKU_OFFSET_MS);
}

async function summary(now: Date) {
  const since = { gte: bakuDayStart(now) };
  const [logins, signups, orders] = await Promise.all([
    prisma.activityLog.count({ where: { type: "login", createdAt: since } }),
    prisma.activityLog.count({ where: { type: "signup", createdAt: since } }),
    prisma.activityLog.findMany({
      where: { type: "order", createdAt: since },
      select: { meta: true },
      take: SUMMARY_ORDER_CAP,
    }),
  ]);
  const orderTotal = orders.reduce((sum, o) => sum + (Number((o.meta as ActivityMeta | null)?.total) || 0), 0);
  return { logins, signups, orders: orders.length, orderTotal: Math.round(orderTotal * 100) / 100 };
}

/** Admin: fəaliyyət jurnalı. ?group=auth|order|product|shop &q=axtarış &userId= &cursor= */
export async function GET(req: NextRequest) {
  try {
    if (!(await getAdminSession())) {
      return NextResponse.json({ error: "İcazə verilmədi." }, { status: 401 });
    }

    const params = req.nextUrl.searchParams;
    const group = params.get("group");
    const types = isActivityGroup(group) ? ACTIVITY_GROUPS[group].types : null;
    const q = params.get("q")?.trim().slice(0, 60) ?? "";
    const userId = params.get("userId");
    const cursor = params.get("cursor");

    const where: Prisma.ActivityLogWhereInput = {};
    if (types) where.type = { in: [...types] };
    if (userId && OBJECT_ID.test(userId)) {
      where.userId = userId;
    } else if (q) {
      // Mağaza adı, link, ad və ya e-poçt üzrə axtarış.
      const users = await prisma.user.findMany({
        where: {
          OR: [
            { username: { contains: q, mode: "insensitive" } },
            { shopName: { contains: q, mode: "insensitive" } },
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        },
        select: { id: true },
        take: 100,
      });
      where.userId = { in: users.map((u) => u.id) };
    }

    const now = new Date();
    const [rows, summaryData] = await Promise.all([
      prisma.activityLog.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: PAGE_SIZE + 1,
        ...(cursor && OBJECT_ID.test(cursor) ? { cursor: { id: cursor }, skip: 1 } : {}),
      }),
      cursor ? null : summary(now),
    ]);

    const page = rows.slice(0, PAGE_SIZE);
    const userIds = [...new Set(page.map((r) => r.userId).filter((id): id is string => Boolean(id)))];
    const users = userIds.length
      ? await prisma.user.findMany({
          where: { id: { in: userIds } },
          select: { id: true, username: true, shopName: true, name: true, email: true, image: true },
        })
      : [];
    const byId = new Map(users.map((u) => [u.id, u]));

    const items: ActivityItem[] = page.map((r) => ({
      id: r.id,
      type: r.type as ActivityType,
      createdAt: r.createdAt.toISOString(),
      meta: (r.meta as ActivityMeta | null) ?? null,
      user: r.userId ? (byId.get(r.userId) ?? null) : null,
    }));

    const body: ActivityResponse = {
      items,
      nextCursor: rows.length > PAGE_SIZE ? page[page.length - 1].id : null,
      summary: summaryData ?? { logins: 0, signups: 0, orders: 0, orderTotal: 0 },
    };
    return NextResponse.json(body);
  } catch (error) {
    console.error("Admin activity error:", error);
    return NextResponse.json({ error: "Jurnal yüklənərkən xəta baş verdi." }, { status: 500 });
  }
}
