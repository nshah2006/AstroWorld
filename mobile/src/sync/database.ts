import {
  type Authenticator,
  type CommonPowerSyncDatabase,
  createConsoleLogger,
  type CrudEntry,
  LogLevels,
  PowerSyncDatabase,
} from "@powersync/react-native";

import { supabase } from "@/lib/supabase";
import { schema } from "@/sync/schema";
import { isPermanentRejection, toServerWrite } from "@/sync/uploadRules";

const powerSyncUrl = process.env.EXPO_PUBLIC_POWERSYNC_URL;
if (!powerSyncUrl) throw new Error("Missing EXPO_PUBLIC_POWERSYNC_URL. Copy it from mobile/.env.example to mobile/.env.");

/** The one local database. Opens once, without the network. */
export const db = new PowerSyncDatabase({
  schema,
  database: { dbFilename: "astroworld.db" },
  logger: createConsoleLogger({ minLevel: LogLevels.warn }),
});

/** A UUID for a new local row, from SQLite's uuid(). Get it first when child rows need the parent's id. */
export async function newId(): Promise<string> {
  return (await db.get<{ id: string }>("SELECT uuid() AS id")).id;
}

/** Starts background sync for this user. Resolves after the first attempt, so callers should not wait on it. */
export function connectAs(userId: string): Promise<void> {
  let refresh = false;
  const authenticator: Authenticator = {
    resolveCredentials: async () => {
      // supabase-js caches the token and renews it near expiry; force a new one only when PowerSync rejected it.
      const { data } = refresh ? await supabase.auth.refreshSession() : await supabase.auth.getSession();
      if (data.session?.user.id !== userId) throw new Error("No valid session for sync");
      refresh = false;
      return data.session.access_token;
    },
    invalidateCredentials: () => {
      refresh = true;
    },
  };
  return db.connect({
    powerSyncEndpoint: powerSyncUrl!,
    authenticator,
    upload: ({ database, abort }) => uploadNextTransaction(database, userId, abort),
  });
}

/** Sends the oldest queued transaction. Throwing keeps it queued, and PowerSync retries it. */
async function uploadNextTransaction(database: CommonPowerSyncDatabase, userId: string, abort?: AbortSignal) {
  const transaction = await database.getNextCrudTransaction();
  if (!transaction) return;

  const rejected: { op: CrudEntry; code: string }[] = [];
  // shortcut: one request per row, batch upserts by table if a long offline log is slow to upload.
  for (const op of transaction.crud) {
    const code = await send(op, userId, abort);
    if (code) rejected.push({ op, code });
  }

  if (rejected.length > 0) {
    // Saved before complete() drops the transaction, so a crash in between duplicates a row rather than losing it.
    await database.writeTransaction(async (tx) => {
      for (const { op, code } of rejected) {
        await tx.execute(
          `INSERT INTO rejected_ops (id, op, table_name, row_id, data, code, created_at)
           VALUES (uuid(), ?, ?, ?, ?, ?, ?)`,
          [op.op, op.table, op.id, JSON.stringify(op.opData ?? {}), code, new Date().toISOString()],
        );
      }
    });
    console.warn("Sync: server rejected local changes", rejected.map(({ code }) => code).join(", "));
  }
  await transaction.complete();
}

/** Returns null once the server has the write, or a code if it never will. Throws if it is worth retrying. */
async function send(op: CrudEntry, userId: string, abort = new AbortController().signal): Promise<string | null> {
  // Without a session supabase-js sends the request as anon, and RLS would make a good write look rejected.
  const { data } = await supabase.auth.getSession();
  if (data.session?.user.id !== userId) throw new Error("No valid session for upload");

  let write;
  try {
    write = toServerWrite(op);
  } catch {
    return "invalid_json";
  }
  if (Object.keys(write.row).length === 0) return null;

  const table = supabase.from(op.table);
  const { error, status, data: rows } = write.upsert
    ? await table.upsert(write.row).abortSignal(abort)
    : await table.update(write.row).eq("id", op.id).select("id").abortSignal(abort);

  if (error) {
    if (isPermanentRejection(status, error.code)) return error.code;
    throw new Error(`Upload failed (${error.code || status})`);
  }
  // Postgres reports success for an update that matched nothing, which would drop the edit silently.
  return !write.upsert && (rows as unknown[] | null)?.length === 0 ? "row_not_found" : null;
}
