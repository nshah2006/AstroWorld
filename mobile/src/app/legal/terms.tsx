import { TERMS } from "@/features/legal/documents";
import { LegalScreen } from "@/features/legal/LegalScreen";

export default function TermsRoute() {
  return <LegalScreen document={TERMS} />;
}
