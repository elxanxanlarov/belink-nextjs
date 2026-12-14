import type { Metadata } from "next";
import SignupDemo from "@/components/signup/SignupDemo";

export const metadata: Metadata = {
  title: "Qeydiyyat: müştəri gözü ilə | Belink",
  robots: { index: false, follow: false },
};

/** İlk müştərinin qeydiyyatı: düymələr işləyir, amma hesab yaranmır. */
export default function SignupDemoPage() {
  return <SignupDemo />;
}
