import { OnboardingFlow } from "@/features/onboarding/OnboardingFlow";
import { useOnboarding } from "@/state/onboarding";

export default function OnboardingScreen() {
  const { finishOnboarding } = useOnboarding();

  return (
    <OnboardingFlow onComplete={finishOnboarding} />
  );
}