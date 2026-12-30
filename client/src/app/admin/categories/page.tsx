"use client";

import { useEffect, useState } from "react";
import { Category } from "../../types/category";
import {
  PREVIEW,
  adminGetCategories,
  adminAddCategory,
  adminUpdateCategory,
  adminDeleteCategory,
} from "../../lib/admin";
import { bulkDelete } from "../../lib/bulkDelete";
import Field from "../Field";
import { useSelection } from "../useSelection";
import BulkDeleteBar from "../BulkDeleteBar";

const inputClass =
  "w-full border border-line bg-white px-4 py-3 text-sm outline-none focus:border-black";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sel = useSelection<string>();

  useEffect(() => {
    adminGetCategories()
      .then(setCategories)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Could not load.")
      );
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const name = newName.trim();
    if (!name) return;

    if (categories?.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setError("That category already exists.");
      return;
    }

    try {
      const created = await adminAddCategory(name);
      setCategories((current) => [...(current ?? []), created]);
      setNewName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add.");
    }
  }

  async function toggleHome(category: Category) {
    setError("");
    const next = !category.showOnHome;

    // Change the screen right away...
    setCategories((current) =>
      current!.map((c) =>
        c.id === category.id ? { ...c, showOnHome: next } : c
      )
    );

    // ...then save. If saving fails, put it back.
    try {
      await adminUpdateCategory(category.id, { showOnHome: next });
    } catch (err) {
      setCategories((current) =>
        current!.map((c) =>
          c.id === category.id ? { ...c, showOnHome: !next } : c
        )
      );
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await adminDeleteCategory(id);
      setCategories((current) => current?.filter((c) => c.id !== id) ?? null);
      sel.setSelected((cur) => cur.filter((x) => x !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setConfirmId(null);
    }
  }

  const allIds = categories?.map((c) => c.id) ?? [];
  const ticked = allIds.filter((id) => sel.isSelected(id));

  function toggleAll() {
    sel.setSelected(
      allIds.length > 0 && ticked.length === allIds.length ? [] : allIds
    );
  }

  async function deleteSelected() {
    setError("");
    const { deleted, failed } = await bulkDelete(ticked, adminDeleteCategory);
    setCategories((current) => current?.filter((c) => !deleted.includes(c.id)) ?? null);
    sel.setSelected((cur) => cur.filter((id) => !deleted.includes(id)));
    if (failed.length > 0) {
      throw new Error(`${failed.length} could not be deleted. Please try again.`);
    }
  }

  return (
    <div>
      <h1 className="text-3xl">Categories</h1>
      <p className="mt-2 text-sm text-muted">
        Add categories, and choose which ones appear as tabs on the homepage.
      </p>

      {PREVIEW && (
        <p className="mt-4 bg-yellow-50 px-4 py-3 text-sm text-yellow-800">
          Preview mode: changes are not saved and will disappear when you
          refresh.
        </p>
      )}

      <form onSubmit={handleAdd} className="mt-8 flex max-w-xl items-end gap-3">
        <div className="flex-1">
          <Field label="New category name">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Ankara"
              className={inputClass}
            />
          </Field>
        </div>
        <button
          type="submit"
          className="bg-lemon px-6 py-3 text-sm font-semibold"
        >
          Add
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      {!categories && !error && (
        <p className="mt-6 text-sm text-muted">Loading...</p>
      )}
      {categories && categories.length === 0 && (
        <p className="mt-6 text-sm text-muted">No categories yet.</p>
      )}

      <div className="mt-8 max-w-xl">
        <BulkDeleteBar
          noun="categories"
          total={allIds.length}
          count={ticked.length}
          onToggleAll={toggleAll}
          onDelete={deleteSelected}
        />

        <ul className="divide-y divide-line border border-line bg-white">
          {categories?.map((c) => (
            <li key={c.id} className="flex items-center gap-4 p-4">
              <input
                type="checkbox"
                checked={sel.isSelected(c.id)}
                onChange={() => sel.toggle(c.id)}
                aria-label={`Select ${c.name}`}
                className="h-5 w-5 shrink-0"
              />

              <p className="flex-1 font-semibold">{c.name}</p>

              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={c.showOnHome}
                  onChange={() => toggleHome(c)}
                />
                Show on homepage
              </label>

              <div className="w-24 text-right text-sm">
                {confirmId === c.id ? (
                  <span>
                    Sure?{" "}
                    <button
                      onClick={() => handleDelete(c.id)}
                      className="text-red-500 underline"
                    >
                      Yes
                    </button>{" "}
                    <button
                      onClick={() => setConfirmId(null)}
                      className="underline"
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmId(c.id)}
                    className="text-red-500 underline"
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}