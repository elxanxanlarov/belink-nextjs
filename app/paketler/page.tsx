import type { Metadata } from "next";
import PricingPage from "@/components/landing/PricingPage";
import { EARLY_GIFT, FREE_TRIAL_DAYS, type PlanOffer, type PlanPromo } from "@/data/shopPlans";
import { auth } from "@/lib/auth";
import { earlyGiftState } from "@/lib/earlyGift";
import { prisma } from "@/lib/prisma";
import { PLAN_USER_SELECT, resolvePlan } from "@/lib/shopPlan";

interface PageProps {
  /** `?hediyye=1`: ilk müştərilərə göndərilən mesajdakı link. */
  searchParams: Promise<{ hediyye?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { hediyye } = await searchParams;
  const offer = hediyye
    ? `Standart paket ${EARLY_GIFT.months} ay sizə özəl hədiyyə.`
    : `Standart paketi ${FREE_TRIAL_DAYS} gün ödənişsiz sına.`;
  return {
    title: "Paketlər və qiymətlər | Belink",
    description: `Ödənişsiz, Standart və Pro paketləri müqayisə et. ${offer}`,
  };
}

interface Offer {
  offer: PlanOffer | null;
  promo: PlanPromo | null;
}

/** Standartın yanındakı təklif və promo kod: hesab məlumdursa ona uyğun, yoxsa linkə görə. */
async function resolveOffer(giftLink: boolean): Promise<Offer> {
  const guest: Offer = { offer: giftLink ? "gift" : "trial", promo: null };
  const session = await auth();
  if (!session?.user?.id) return guest;
  const user = await prisma.user.findUnique({ where: { id: session.user.id }, select: PLAN_USER_SELECT });
  if (!user) return guest;

  const plan = resolvePlan(user);
  const { promo } = plan;
  const gift = earlyGiftState(user);
  if (gift === "offer") return { offer: "gift", promo };
  if (gift === "claimed" && plan.status === "active") return { offer: "giftClaimed", promo };
  return { offer: plan.trialAvailable ? "trial" : null, promo };
}

export default async function PaketlerPage({ searchParams }: PageProps) {
  const { hediyye } = await searchParams;
  return <PricingPage {...await resolveOffer(Boolean(hediyye))} />;
}
