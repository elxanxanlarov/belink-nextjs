import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT, addMonths, nextPlanPeriod } from "@/lib/shopPlan";
import { EARLY_GIFT, GIFT_STAFF, type PaidPlanId, type PlanMonths } from "@/data/shopPlans";

/**
 * İlk müştəri hədiyyəsi: Standart paket EARLY_GIFT.months ay ödənişsiz. Aktiv Standart varsa onun sonuna əlavə olunur.
 * Yalnız bir dəfə: `giftClaimedAt` boş olanda yazılır (eyni anda iki basış ikinci hədiyyə vermir).
 * Hədiyyə artıq alınıbsa `null` qaytarır.
 * `staffEmail` — hədiyyəni paneldən verən admin; `repeat` — admin eyni müştəriyə bilərəkdən yenidən verir.
 */
export async function activateEarlyGift(
  userId: string,
  { staffEmail, repeat = false }: { staffEmail?: string; repeat?: boolean } = {}
): Promise<{ startsAt: Date; endsAt: Date } | null> {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PLAN_USER_SELECT });
  const now = new Date();
  const current = user.plan === EARLY_GIFT.plan && user.planExpiresAt && user.planExpiresAt > now ? user.planExpiresAt : now;
  const startsAt = current;
  const endsAt = addMonths(startsAt, EARLY_GIFT.months);

  const { count } = await prisma.user.updateMany({
    where: repeat
      ? { id: userId }
      : { id: userId, OR: [{ giftClaimedAt: null }, { giftClaimedAt: { isSet: false } }] },
    data: { giftClaimedAt: now, plan: EARLY_GIFT.plan, planExpiresAt: endsAt },
  });
  if (count === 0) return null;

  await prisma.planPayment.create({
    data: {
      userId,
      plan: EARLY_GIFT.plan,
      months: EARLY_GIFT.months,
      amount: 0,
      startsAt,
      endsAt,
      staffEmail: staffEmail ? `${GIFT_STAFF} · ${staffEmail}` : GIFT_STAFF,
    },
  });
  return { startsAt, endsAt };
}

/**
 * Ödənişli paketi aktiv edir və ödəniş tarixçəsinə yazır. Eyni paket vaxtından əvvəl uzadılırsa qalan günlər itmir.
 * `requestId` verilsə, müştərinin çek sorğusu da eyni əməliyyatda "approved" olur.
 */
export async function activatePaidPlan(options: {
  userId: string;
  plan: PaidPlanId;
  months: PlanMonths;
  amount: number;
  staffEmail: string | null;
  requestId?: string;
}) {
  const { userId, plan, months, amount, staffEmail, requestId } = options;
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: PLAN_USER_SELECT });
  const { startsAt, endsAt } = nextPlanPeriod(user, plan, months);

  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { plan, planExpiresAt: endsAt, isPremium: false } }),
    prisma.planPayment.create({ data: { userId, plan, months, amount, startsAt, endsAt, staffEmail } }),
    ...(requestId
      ? [
          prisma.planRequest.update({
            where: { id: requestId },
            data: { status: "approved", staffEmail, reviewedAt: new Date() },
          }),
        ]
      : []),
  ]);

  return { startsAt, endsAt };
}
