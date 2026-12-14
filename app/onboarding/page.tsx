import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";

export const metadata: Metadata = {
  title: "Mağazanı qur | Belink",
  robots: { index: false },
};

/** Qeydiyyatdan sonrakı addım-addım quraşdırma: ad → şablon → logo → əlaqə → ilk məhsul. */
export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/");
  return <OnboardingWizard />;
}
