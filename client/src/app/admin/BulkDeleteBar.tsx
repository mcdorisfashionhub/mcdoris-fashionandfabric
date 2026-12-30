"use client";

import { useEffect, useState } from "react";

type Props = {
  noun: string; // e.g. "products"
  total: number; // how many are on screen
  count: number; // how many are ticked
  onToggleAll: () => void;
  onDelete: () => Promise<void>;
};

export default function BulkDeleteBar({
  noun,
  total,
  count,
  onToggleAll,
  onDelete,
}: Props) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // If the ticks change, cancel any "Are you sure?"
  useEffect(() => {
    setConfirming(false);
  }, [count]);

  if (total === 0) return null;

  async function run() {
    setBusy(true);
    setError("");
    try {
      await onDelete();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  return (
    <div className="mb-3 rounded-lg border border-line bg-gray-50 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={count === total}
            onChange={onToggleAll}
            className="h-5 w-5"
          />
          Select all ({total})
        </label>

        {count > 0 && !confirming && (
          <>
            <span className="text-sm text-muted">{count} selected</span>
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="rounded-lg border border-red-300 px-4 py-2 text-sm text-red-600"
            >
              Delete selected
            </button>
          </>
        )}

        {count > 0 && confirming && (
          <>
            <span className="text-sm font-semibold">
              Delete {count} {noun}? This cannot be undone.
            </span>
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busy ? "Deleting..." : "Yes, delete"}
            </button>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              disabled={busy}
              className="rounded-lg border border-line px-4 py-2 text-sm"
            >
              Cancel
            </button>
          </>
        )}
      </div>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}