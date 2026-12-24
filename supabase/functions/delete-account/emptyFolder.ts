type Failure = { message: string } | null;
/** The part of a Supabase storage bucket this needs. */
export type Bucket = {
  list(folder: string, options: { limit: number }): Promise<{ data: { id: string | null; name: string }[] | null; error: Failure }>;
  remove(paths: string[]): Promise<{ data: unknown[] | null; error: Failure }>;
};

/** The most that remove() accepts in one call. */
const PAGE = 1000;

/** Removes every file under a folder and returns how many. Throws if storage fails or refuses, so nothing is skipped. */
export async function emptyFolder(bucket: Bucket, folder: string): Promise<number> {
  let total = 0;
  for (;;) {
    // Always the first page: what was listed before is gone by now, so an offset would skip files.
    const { data, error } = await bucket.list(folder, { limit: PAGE });
    if (error) throw new Error(`list: ${error.message}`);

    let removed = 0;
    const files = (data ?? []).filter((entry) => entry.id !== null).map((entry) => `${folder}/${entry.name}`);
    if (files.length > 0) {
      const result = await bucket.remove(files);
      if (result.error) throw new Error(`remove: ${result.error.message}`);
      removed = result.data?.length ?? 0;
      if (removed === 0) throw new Error("remove: nothing was removed");
    }
    // list() is one level deep; a null id marks a folder.
    for (const entry of data ?? []) if (entry.id === null) removed += await emptyFolder(bucket, `${folder}/${entry.name}`);

    if (removed === 0) return total;
    total += removed;
  }
}
