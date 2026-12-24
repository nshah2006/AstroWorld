// Self-check, run from the repo root: node supabase/functions/delete-account/emptyFolder.check.ts
import assert from "node:assert/strict";

import { type Bucket, emptyFolder } from "./emptyFolder.ts";

function fakeBucket(paths: string[], failRemoveAt = Infinity) {
  const files = new Set(paths);
  let removes = 0;
  const bucket: Bucket = {
    list: async (folder, { limit }) => {
      const names = new Map<string, string | null>();
      for (const path of files) {
        if (!path.startsWith(`${folder}/`)) continue;
        const [name, ...rest] = path.slice(folder.length + 1).split("/");
        names.set(name, rest.length > 0 ? null : path);
      }
      return { data: [...names].slice(0, limit).map(([name, id]) => ({ name, id })), error: null };
    },
    remove: async (batch) => {
      assert.ok(batch.length <= 1000);
      if (++removes === failRemoveAt) return { data: null, error: { message: "storage down" } };
      return { data: batch.filter((path) => files.delete(path)), error: null };
    },
  };
  return { files, bucket };
}

const mine = [
  ...Array.from({ length: 2500 }, (_, i) => `me/${i}.jpg`),
  ...Array.from({ length: 1200 }, (_, i) => `me/post${i}/0.jpg`),
  "me/a/b/c.jpg",
];
const others = ["me2/0.jpg", "you/me/0.jpg"];

// More than a page of files and of folders, nested; nobody else's files.
const full = fakeBucket([...mine, ...others]);
assert.equal(await emptyFolder(full.bucket, "me"), mine.length);
assert.deepEqual([...full.files], others);
assert.equal(await emptyFolder(full.bucket, "me"), 0);

// A failure midway throws, and running it again finishes the job.
const flaky = fakeBucket([...mine, ...others], 2);
await assert.rejects(emptyFolder(flaky.bucket, "me"), /storage down/);
await emptyFolder(flaky.bucket, "me");
assert.deepEqual([...flaky.files], others);

// Storage that says yes but removes nothing must not loop forever or count as done.
const stuck: Bucket = { ...full.bucket, list: async () => ({ data: [{ id: "1", name: "x" }], error: null }) };
await assert.rejects(emptyFolder(stuck, "me"), /nothing was removed/);

console.info("emptyFolder: ok");
