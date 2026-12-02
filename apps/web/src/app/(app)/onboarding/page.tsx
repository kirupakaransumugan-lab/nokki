import type { Metadata } from "next";
import { requireUser } from "@/backend/auth/guards";
import { getOnboardingSteps } from "@/backend/services/onboarding/onboarding";
import OnboardingView from "@/frontend/views/onboarding";

export const metadata: Metadata = { title: "Get started" };

export default async function OnboardingPage() {
  const user = await requireUser();
  return <OnboardingView steps={await getOnboardingSteps(user.id)} />;
}
