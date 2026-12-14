import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CustomerPreviewClient from "@/components/admin/CustomerPreviewClient";
import DemoScreen from "@/components/demo/DemoScreen";
import GiftClaimView, { type GiftViewState } from "@/components/gift/GiftClaimView";
import GiftDemoMessage from "@/components/gift/GiftDemoMessage";
import PublicShopView from "@/components/shop/PublicShopView";
import { EARLY_GIFT } from "@/data/shopPlans";
import { GIFT_DEMO_PANELS, GIFT_DEMO_PATH, giftDemoScreen, isGiftDemoStep, type GiftDemoStepId } from "@/lib/giftDemo";
import { previewPlan, sampleShop } from "@/lib/planPreview";
import { SAMPLE_PROMO } from "@/lib/promo";
import { addMonths } from "@/lib/shopPlan";

export const metadata: Metadata = { robots: { index: false, follow: false } };

const PRODUCTS = 40;
const CATEGORIES = 6;

const GIFT_STATES: Partial<Record<GiftDemoStepId, GiftViewState>> = {
  giris: "signin",
  hediyye: "offer",
  aktiv: "claimed",
  yeni: "notEligible",
};

function Screen({ step, withPromo }: { step: GiftDemoStepId; withPromo: boolean }) {
  const promo = withPromo ? SAMPLE_PROMO : null;
  if (step === "mesaj") return <GiftDemoMessage href={giftDemoScreen("giris")} />;

  const giftState = GIFT_STATES[step];
  if (giftState) {
    return (
      <GiftClaimView
        state={giftState}
        name={giftState === "signin" ? null : "Aysel Məmmədova"}
        endsAt={giftState === "claimed" ? addMonths(new Date(), EARLY_GIFT.months).toISOString() : null}
        promo={promo}
        preview
        previewLinks={{
          signedIn: giftDemoScreen("hediyye"),
          claimed: giftDemoScreen("aktiv"),
          claimedWithPromo: giftDemoScreen("aktiv", true),
          design: giftDemoScreen("dizayn", withPromo),
          panel: giftDemoScreen("panel", withPromo),
        }}
      />
    );
  }

  const shop = sampleShop(PRODUCTS, CATEGORIES);
  const panel = GIFT_DEMO_PANELS[step];
  const profile = { ...shop.profile, plan: previewPlan(panel?.state ?? "giftActive", PRODUCTS, CATEGORIES, new Date(), promo) };
  if (!panel) {
    return (
      <PublicShopView
        user={{ ...profile, products: shop.products.map((p) => ({ ...p, category: p.category ?? null })) }}
        trackId={null}
      />
    );
  }
  return <CustomerPreviewClient profile={profile} products={shop.products} initialTab={panel.tab} notice={null} plans={{ requests: [] }} />;
}

/** /hediyye/numune çərçivəsinin içində açılan tək ekran. */
export default async function GiftDemoScreenPage({ searchParams }: { searchParams: Promise<{ addim?: string; promo?: string }> }) {
  const { addim, promo } = await searchParams;
  if (!isGiftDemoStep(addim)) notFound();
  return (
    <DemoScreen
      key={addim}
      step={addim}
      promo={promo === "1"}
      basePath={GIFT_DEMO_PATH}
      shopScreen={giftDemoScreen("magaza", promo === "1")}
    >
      <Screen step={addim} withPromo={promo === "1"} />
    </DemoScreen>
  );
}
