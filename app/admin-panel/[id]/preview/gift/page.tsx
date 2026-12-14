import { redirect } from "next/navigation";
import GiftClaimView, { type GiftViewState } from "@/components/gift/GiftClaimView";
import { EARLY_GIFT } from "@/data/shopPlans";
import { validateAdminSecretId } from "@/lib/adminAuth";
import { getAdminSession } from "@/lib/adminSession";
import { addMonths } from "@/lib/shopPlan";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ state?: string }>;
}

const STATES: GiftViewState[] = ["signin", "offer", "claimed", "notEligible", "expired", "hasPremium"];

/** belink.az/hediyye səhifəsinin önbaxışı. Heç nə göndərilmir. */
export default async function GiftPreviewPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  if (!validateAdminSecretId(id) || !(await getAdminSession())) redirect("/");

  const { state: raw } = await searchParams;
  const state = STATES.find((s) => s === raw) ?? "offer";
  return (
    <GiftClaimView
      key={state}
      state={state}
      name="Aysel Məmmədova"
      endsAt={state === "claimed" ? addMonths(new Date(), EARLY_GIFT.months).toISOString() : null}
      preview
    />
  );
}
