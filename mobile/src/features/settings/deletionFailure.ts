// Pure. No React Native or "@/" imports, so deletionFailure.check.ts can run it in plain Node.

/**
 * What to tell someone whose delete request failed, or null if the account turns out to be gone.
 * `status`: the function's HTTP status, or null if no answer arrived.
 * `lookup`: asking the auth server for the user afterwards: "found", or its error code.
 */
export function deletionFailure(status: number | null, lookup: string): string | null {
  // The answer got lost, or an earlier try finished the job.
  if (lookup === "user_not_found") return null;
  if (status === 404) {
    return "Account deletion isn’t available yet. Nothing was deleted and your account still exists.";
  }
  if (status !== null && lookup === "found") {
    return "Your account could not be deleted and still exists. Some photos may already be gone. Try again to finish.";
  }
  return "We couldn’t confirm whether your account was deleted. Treat it as still existing, check your connection, and try again.";
}
