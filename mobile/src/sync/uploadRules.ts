// Pure upload rules. No React Native or "@/" imports, so uploadRules.check.ts can run them in plain Node.

type LocalOp = { op: string; table: string; id: string; opData?: Record<string, unknown> };
type ServerWrite = { upsert: boolean; row: Record<string, unknown> };

/** Turns a queued local write into what Postgres accepts. Throws if `conditions` is not valid JSON. */
export function toServerWrite({ op, table, id, opData }: LocalOp): ServerWrite {
  // Syncable rows are only ever soft-deleted.
  if (op === "DELETE") return { upsert: false, row: { deleted: true } };

  const row = { ...opData };
  // Last write wins on the server's clock; a trigger sets this.
  delete row.updated_at;
  // Deletion wins: only ever send deleted=true, so a stale or retried write cannot undelete a row.
  if (row.deleted) row.deleted = true;
  else delete row.deleted;
  if (table === "sessions" && typeof row.conditions === "string") row.conditions = JSON.parse(row.conditions);

  // The server creates the profile at sign-up and RLS allows no insert, so a local insert is sent as an update.
  const upsert = op === "PUT" && table !== "profiles";
  if (upsert) row.id = id;
  return { upsert, row };
}

/** True when retrying can never succeed: bad data, broken constraint, RLS denial or unknown column. */
export function isPermanentRejection(status: number, code: string): boolean {
  // An RLS denial with 401 means the request went out signed out, so it is worth retrying once signed in.
  if (status === 401) return false;
  return /^2[23]...$/.test(code) || code === "42501" || code === "PGRST204";
}
