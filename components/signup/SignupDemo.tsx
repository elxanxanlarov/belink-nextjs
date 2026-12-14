"use client";

import StepDemo from "@/components/demo/StepDemo";
import { SIGNUP_DEMO_STEPS, signupDemoScreen } from "@/lib/signupDemo";

export default function SignupDemo() {
  return <StepDemo steps={SIGNUP_DEMO_STEPS} screen={signupDemoScreen} />;
}
