import type { Metadata } from "next";
import GiftDemo from "@/components/gift/GiftDemo";

export const metadata: Metadata = {
  title: "Hədiyyə linki: müştəri gözü ilə | Belink",
  robots: { index: false, follow: false },
};

/** Hədiyyə linkinin sınağı: düymələr işləyir, amma heç bir hesab dəyişmir. */
export default function GiftDemoPage() {
  return <GiftDemo />;
}
