// Self-check, run from mobile/: node src/sync/uploadRules.check.ts
// @ts-expect-error Node types are left out so their globals do not leak into the app's typecheck.
import assert from "node:assert/strict";

// @ts-expect-error Node needs the .ts extension; tsc only allows it with an extra compiler flag.
import { isPermanentRejection, toServerWrite } from "./uploadRules.ts";

const put = { op: "PUT", table: "sessions", id: "s1" };
const patch = { ...put, op: "PATCH" };

// Inserts: id added, updated_at dropped, JSON text parsed, input left alone.
const opData = { notes: "M42", conditions: '{"seeing":4}', updated_at: "2099-01-01", deleted: 0 };
assert.deepEqual(toServerWrite({ ...put, opData }), {
  upsert: true,
  row: { id: "s1", notes: "M42", conditions: { seeing: 4 } },
});
assert.equal(opData.updated_at, "2099-01-01");

// Deletion wins: deleted=1 goes out as true, and nothing ever sends deleted=false.
assert.deepEqual(toServerWrite({ ...patch, opData: { deleted: 1 } }), { upsert: false, row: { deleted: true } });
assert.deepEqual(toServerWrite({ ...patch, opData: { deleted: 0, notes: "x" } }).row, { notes: "x" });
assert.deepEqual(toServerWrite({ ...put, op: "DELETE" }), { upsert: false, row: { deleted: true } });

// Clearing a field survives; a patch with nothing to send is empty.
assert.deepEqual(toServerWrite({ ...patch, opData: { site_id: null } }).row, { site_id: null });
assert.deepEqual(toServerWrite({ ...patch, opData: { updated_at: "x" } }).row, {});

// Profiles are never inserted.
assert.deepEqual(toServerWrite({ op: "PUT", table: "profiles", id: "u1", opData: { bio: "hi" } }), {
  upsert: false,
  row: { bio: "hi" },
});

assert.throws(() => toServerWrite({ ...patch, opData: { conditions: "{oops" } }), SyntaxError);

for (const [status, code] of [[400, "22P02"], [409, "23505"], [409, "23503"], [403, "42501"], [400, "PGRST204"]] as const) {
  assert.equal(isPermanentRejection(status, code), true, code);
}
// Offline, server down, expired token, signed out, timeouts.
for (const [status, code] of [[0, ""], [503, ""], [401, "PGRST303"], [401, "42501"], [500, "57014"]] as const) {
  assert.equal(isPermanentRejection(status, code), false, `${status} ${code}`);
}

console.info("uploadRules: ok");
