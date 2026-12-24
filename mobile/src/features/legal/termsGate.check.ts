// Self-check, run from mobile/: node src/features/legal/termsGate.check.ts
// @ts-expect-error Node types are left out so their globals do not leak into the app's typecheck.
import assert from "node:assert/strict";

// @ts-expect-error Node needs the .ts extension; tsc only allows it with an extra compiler flag.
import { acceptanceToCopy, mayEnterApp, metadataAcceptance, termsStatus } from "./termsGate.ts";

const at = "2026-12-23T10:00:00.000Z";
const blank = { terms_accepted_at: null };
const signed = { terms_accepted_at: at };

// Only a real ISO date counts as acceptance.
assert.equal(metadataAcceptance({ terms_accepted_at: at }), at);
for (const value of [undefined, null, true, "", "yes", "2026", "2026-99-99Tnope", 1]) {
  assert.equal(metadataAcceptance({ terms_accepted_at: value }), null, String(value));
}
assert.equal(metadataAcceptance(undefined), null);

// Email sign-up, first sign-in after confirming: metadata alone is enough, before the profile has synced.
assert.equal(termsStatus(at, null, true), "accepted");
// Google, or an account older than the terms: asked, whether or not the profile is here yet.
assert.equal(termsStatus(null, null, false), "needed");
assert.equal(termsStatus(null, blank, false), "needed");
// Accepted offline, or on another device: the profile alone is enough.
assert.equal(termsStatus(null, signed, false), "accepted");
// Not read yet is never taken for a yes.
assert.equal(termsStatus(null, null, true), "loading");

// Copied once, only onto a synced profile, and never over an earlier date.
assert.equal(acceptanceToCopy(at, blank), at);
assert.equal(acceptanceToCopy(at, null), null);
assert.equal(acceptanceToCopy("2027-01-01T00:00:00Z", signed), null);
assert.equal(acceptanceToCopy(null, blank), null);

// Every condition is required.
assert.equal(mayEnterApp(true, true, "accepted"), true);
for (const [signedIn, onboarded, terms] of [
  [false, true, "accepted"],
  [true, false, "accepted"],
  [true, true, "needed"],
  [true, true, "loading"],
] as const) {
  assert.equal(mayEnterApp(signedIn, onboarded, terms), false, `${signedIn} ${onboarded} ${terms}`);
}

console.info("termsGate: ok");
