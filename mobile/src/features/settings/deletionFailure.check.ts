// Self-check, run from mobile/: node src/features/settings/deletionFailure.check.ts
// @ts-expect-error Node types are left out so their globals do not leak into the app's typecheck.
import assert from "node:assert/strict";

// @ts-expect-error Node needs the .ts extension; tsc only allows it with an extra compiler flag.
import { deletionFailure } from "./deletionFailure.ts";

// Gone is gone, however the request itself ended.
for (const status of [null, 401, 500]) assert.equal(deletionFailure(status, "user_not_found"), null);
// Not deployed.
assert.match(deletionFailure(404, "found")!, /isn’t available yet.*still exists/);
// Failed midway.
assert.match(deletionFailure(500, "found")!, /still exists.*Try again/);
// No answer: the function may still be running, so "found" proves nothing.
assert.match(deletionFailure(null, "found")!, /couldn’t confirm/);
assert.match(deletionFailure(500, "unknown")!, /couldn’t confirm/);

console.info("deletionFailure: ok");
