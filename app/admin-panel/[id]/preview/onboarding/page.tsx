import { redirect } from "next/navigation";
import SetUsernameModal from "@/components/modals/SetUsernameModal";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { validateAdminSecretId } from "@/lib/adminAuth";
import { getAdminSession } from "@/lib/adminSession";
import { previewPlan, sampleShop } from "@/lib/planPreview";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}

/** Yeni müştərinin qeydiyyat addımları: ?step=username | 0..4 | done. Heç nə yazılmır. */
export default async function OnboardingPreviewPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  if (!validateAdminSecretId(id) || !(await getAdminSession())) redirect("/");

  const { step = "0" } = await searchParams;
  if (step === "username") {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-emerald-50/60 via-white to-amber-50/40">
        <SetUsernameModal preview />
      </div>
    );
  }

  const shop = sampleShop(1, 0);
  const profile = { ...shop.profile, plan: previewPlan("newShop", 1, 0) };
  return (
    <OnboardingWizard
      key={step}
      preview={{ profile, step: step === "done" ? 3 : Number(step) || 0, done: step === "done" }}
    />
  );
}
