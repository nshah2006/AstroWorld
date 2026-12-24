import { PRIVACY } from "@/features/legal/documents";
import { LegalScreen } from "@/features/legal/LegalScreen";

export default function PrivacyRoute() {
  return <LegalScreen document={PRIVACY} />;
}
