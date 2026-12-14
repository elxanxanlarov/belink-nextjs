import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DemoScreen from "@/components/demo/DemoScreen";
import SignupDemoForms from "@/components/signup/SignupDemoForms";
import { previewPlan, sampleShop } from "@/lib/planPreview";
import { SAMPLE_PROMO } from "@/lib/promo";
import { SIGNUP_DEMO_PATH, isSignupDemoStep } from "@/lib/signupDemo";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** /qeydiyyat/numune çərçivəsinin içində açılan tək ekran. */
export default async function SignupDemoScreenPage({ searchParams }: { searchParams: Promise<{ addim?: string; promo?: string }> }) {
  const { addim, promo } = await searchParams;
  if (!isSignupDemoStep(addim)) notFound();

  const withPromo = promo === "1";
  const shop = sampleShop(1, 0);
  const profile = { ...shop.profile, plan: previewPlan("newShop", 1, 0, new Date(), withPromo ? SAMPLE_PROMO : null) };

  return (
    <DemoScreen key={addim} step={addim} promo={withPromo} basePath={SIGNUP_DEMO_PATH}>
      <SignupDemoForms step={addim} promo={withPromo} profile={profile} products={shop.products} />
    </DemoScreen>
  );
}
