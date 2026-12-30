// Deletes many items, a few at a time, and reports which ones failed.
export async function bulkDelete<T>(
  ids: T[],
  deleteOne: (id: T) => Promise<unknown>
) {
  const failed: T[] = [];
  const size = 3; // three at a time, so we don't flood the server

  for (let i = 0; i < ids.length; i += size) {
    const chunk = ids.slice(i, i + size);
    const results = await Promise.allSettled(chunk.map((id) => deleteOne(id)));
    results.forEach((r, j) => {
      if (r.status === "rejected") failed.push(chunk[j]);
    });
  }

  const deleted = ids.filter((id) => !failed.includes(id));
  return { deleted, failed };
}