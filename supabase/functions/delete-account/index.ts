// Deletes the caller's own account. Deploy with the default verify_jwt = true.
import { createClient } from "npm:@supabase/supabase-js@2";

import { emptyFolder } from "./emptyFolder.ts";

const BUCKETS = ["avatars", "post-media", "listing-photos", "session-photos"];

// Bypasses RLS. Stays in this process: never put it, or an error that could carry it, in a response.
const admin = createClient(Deno.env.get("SUPABASE_URL")!, JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return Response.json({ error: "method_not_allowed" }, { status: 405 });

  // The token is the only input. The auth server checks it, so whose account this is cannot be chosen by the caller.
  const token = req.headers.get("Authorization")?.replace(/^Bearer /i, "");
  if (!token) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const userId = data.user.id;

  try {
    // Files first: the database cascade does not reach them, and Supabase refuses to delete a user who owns any.
    // If this stops halfway the user can still sign in, so calling again carries on from here.
    // shortcut: a file uploaded from another device during the last step can be left behind, add a cleanup job if it matters.
    for (const bucket of BUCKETS) await emptyFolder(admin.storage.from(bucket), userId);

    // Last, in one database transaction: every table hangs off auth.users or profiles with ON DELETE CASCADE.
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) throw deleteError;
  } catch (cause) {
    console.error("delete-account failed", cause instanceof Error ? cause.message : "unknown");
    return Response.json({ error: "deletion_failed" }, { status: 500 });
  }
  return Response.json({ deleted: true });
});
