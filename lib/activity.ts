import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { ActivityMeta, ActivityType } from "@/lib/activityShared";

/**
 * Fəaliyyəti jurnala yazır. Heç vaxt xəta atmır: jurnal yazılmasa da əsas əməliyyat (giriş, sifariş, məhsul) işləməlidir.
 */
export async function logActivity(type: ActivityType, userId: string | null | undefined, meta?: ActivityMeta) {
  try {
    await prisma.activityLog.create({
      data: {
        type,
        userId: userId && /^[a-f0-9]{24}$/i.test(userId) ? userId : null,
        meta: meta ? (meta as Prisma.InputJsonValue) : undefined,
      },
    });
  } catch (error) {
    console.error("Activity log error:", error);
  }
}
