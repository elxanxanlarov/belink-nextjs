import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import GiftClaimView from "@/components/gift/GiftClaimView";
import { earlyGiftState } from "@/lib/earlyGift";
import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";

export const metadata: Metadata = {
  title: "Hədiyyəniz: 2 ay Standart paket | Belink",
  robots: { index: false },
};

/** İlk müştərilərə göndərilən hədiyyə linki. */
export default async function GiftPage() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return <GiftClaimView state="signin" />;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ...PLAN_USER_SELECT, giftClaimedAt: true, name: true, shopName: true },
  });
  if (!user) return <GiftClaimView state="signin" />;

  const state = earlyGiftState(user);
  return (
    <GiftClaimView
      state={state}
      endsAt={state === "claimed" && user.planExpiresAt ? user.planExpiresAt.toISOString() : null}
      name={user.name || user.shopName}
      promo={resolvePlan(user).promo}
    />
  );
}
