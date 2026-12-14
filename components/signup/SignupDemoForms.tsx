"use client";

import React, { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import CustomerPreviewClient from "@/components/admin/CustomerPreviewClient";
import AuthModal from "@/components/modals/AuthModal";
import SetUsernameModal from "@/components/modals/SetUsernameModal";
import TermsModal from "@/components/modals/TermsModal";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { postDemoStep } from "@/lib/demo";
import { SIGNUP_ONBOARDING, signupDemoScreen, type SignupDemoStepId } from "@/lib/signupDemo";
import type { DashboardProduct, UserProfileData } from "@/types";

// 2-ci addımda yazılan ad sonrakı ekranlarda da görünsün (yalnız bu brauzer pəncərəsində).
const NAME_KEY = "belink:demo-username";
const noopSubscribe = () => () => {};
const readName = () => {
  try {
    return sessionStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
};
const saveName = (name: string) => {
  try {
    sessionStorage.setItem(NAME_KEY, name);
  } catch {
    // Gizli rejimdə nümunə adı qalır.
  }
};

interface SignupDemoFormsProps {
  step: SignupDemoStepId;
  promo: boolean;
  profile: UserProfileData;
  products: DashboardProduct[];
}

/** Qeydiyyatın real pəncərələri nümunə rejimində: düymələr növbəti addıma aparır, heç nə göndərilmir. */
export default function SignupDemoForms({ step, promo, profile: sample, products }: SignupDemoFormsProps) {
  const router = useRouter();
  const [termsOpen, setTermsOpen] = useState(false);
  const username = useSyncExternalStore(noopSubscribe, readName, () => "") || (sample.username ?? "");
  const profile = { ...sample, username, shopName: username };

  if (step === "giris" || step === "ad") {
    return (
      <div className="min-h-dvh bg-gradient-to-br from-emerald-50/60 via-white to-amber-50/40">
        {step === "giris" ? (
          <>
            <AuthModal
              isOpen
              onClose={() => {}}
              onOpenTerms={() => setTermsOpen(true)}
              onPreviewSignIn={() => router.push(signupDemoScreen("ad"))}
            />
            <TermsModal isOpen={termsOpen} onClose={() => setTermsOpen(false)} />
          </>
        ) : (
          <SetUsernameModal
            preview
            onPreviewDone={(withPromo, name) => {
              saveName(name);
              router.push(signupDemoScreen("magaza", withPromo));
            }}
          />
        )}
      </div>
    );
  }

  if (step === "panel" || step === "paket") {
    return (
      <CustomerPreviewClient
        key={username}
        profile={profile}
        products={products}
        initialTab={step === "paket" ? "plans" : "products"}
        notice={null}
        plans={{ requests: [] }}
      />
    );
  }

  return (
    <OnboardingWizard
      key={username}
      preview={{
        profile,
        step: step === "hazir" ? SIGNUP_ONBOARDING.length - 1 : SIGNUP_ONBOARDING.indexOf(step),
        done: step === "hazir",
        onStep: (next) => postDemoStep(next === "done" ? "hazir" : SIGNUP_ONBOARDING[next], promo),
        onFinish: (target) => router.push(signupDemoScreen(target === "plans" ? "paket" : "panel", promo)),
      }}
    />
  );
}
