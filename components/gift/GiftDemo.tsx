"use client";

import StepDemo from "@/components/demo/StepDemo";
import { GIFT_DEMO_STEPS, giftDemoScreen } from "@/lib/giftDemo";

export default function GiftDemo() {
  return <StepDemo steps={GIFT_DEMO_STEPS} screen={giftDemoScreen} />;
}
