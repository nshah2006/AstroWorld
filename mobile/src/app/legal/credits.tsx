import { CREDITS } from "@/features/legal/credits";
import { LegalScreen } from "@/features/legal/LegalScreen";

export default function CreditsRoute() {
  return <LegalScreen document={CREDITS} />;
}
