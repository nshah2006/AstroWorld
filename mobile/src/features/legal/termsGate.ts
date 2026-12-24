// Pure sign-up gate. No React Native or "@/" imports, so termsGate.check.ts can run it in plain Node.

/** `loading`: the local profile has not been read yet, so nobody should be asked again or let in. */
export type TermsStatus = "loading" | "needed" | "accepted";
/** The person's local profile row, or null when it has not synced to this device. */
export type ProfileTerms = { terms_accepted_at: string | null } | null;

/** When the account metadata says the terms were accepted. Metadata is free-form, so anything but an ISO date is ignored. */
export function metadataAcceptance(metadata: Record<string, unknown> | undefined): string | null {
  const value = metadata?.terms_accepted_at;
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT/.test(value) && !Number.isNaN(Date.parse(value)) ? value : null;
}

/** Either record counts: metadata covers a profile that has not synced yet, the profile covers accepting offline. */
export function termsStatus(metadataAt: string | null, profile: ProfileTerms, profileLoading: boolean): TermsStatus {
  if (metadataAt || profile?.terms_accepted_at) return "accepted";
  return profileLoading ? "loading" : "needed";
}

/** The acceptance to copy to the profile, once the profile has synced and still lacks it. */
export function acceptanceToCopy(metadataAt: string | null, profile: ProfileTerms): string | null {
  return profile && !profile.terms_accepted_at ? metadataAt : null;
}

export function mayEnterApp(signedIn: boolean, onboarded: boolean, terms: TermsStatus): boolean {
  return signedIn && onboarded && terms === "accepted";
}
