import { EARLY_GIFT } from "@/data/shopPlans";
import { resolvePlan, type PlanUser } from "@/lib/shopPlan";

/**
 * /hediyye səhifəsindəki vəziyyət:
 * offer — aktiv edə bilər; claimed — artıq aktiv edib; notEligible — hesab hədiyyə tarixindən sonra açılıb;
 * expired — son aktivləşdirmə tarixi keçib; hasPremium — artıq Pro və ya müddətsiz premium var.
 */
export type GiftState = "offer" | "claimed" | "notEligible" | "expired" | "hasPremium";

export interface GiftUser extends PlanUser {
  giftClaimedAt?: Date | string | null;
}

export function earlyGiftState(user: GiftUser, now: Date = new Date()): GiftState {
  if (user.giftClaimedAt) return "claimed";
  if (new Date(user.createdAt) >= new Date(EARLY_GIFT.registeredBefore)) return "notEligible";
  if (EARLY_GIFT.claimUntil && now >= new Date(EARLY_GIFT.claimUntil)) return "expired";
  const plan = resolvePlan(user, now);
  if (plan.status === "lifetime" || (plan.plan === "pro" && (plan.status === "active" || plan.status === "grace"))) {
    return "hasPremium";
  }
  return "offer";
}
