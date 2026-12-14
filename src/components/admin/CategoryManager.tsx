import { useMemo, useState } from "react";
import { useProducts } from "@/hooks/useProducts";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  ImageIcon,
  Loader2,
  Pencil,
  Plus,
  Tags,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCategories, useRefreshCategories, type Category } from "@/hooks/useCategories";

const inputClass = "field";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";
const iconBtn =
  "flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-sand-strong hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30";

type FormState = { id: string | null; name: string; image_url: string };
const emptyForm: FormState = { id: null, name: "", image_url: "" };

export function CategoryManager() {
  const { categories, isLoading } = useCategories();
  const refresh = useRefreshCategories();

  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { products } = useProducts();
  const counts = useMemo(() => {
    const next: Record<string, number> = {};
    products.forEach((p) => (next[p.category] = (next[p.category] || 0) + 1));
    return next;
  }, [products]);

  const knownNames = new Set(categories.map((c) => c.name));
  const orphaned = Object.entries(counts).filter(([name]) => name && !knownNames.has(name));

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !form) return;
    setUploading(true);
    const fileName = `category-${Date.now()}-${Math.random().toString(36).slice(2)}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("products").upload(fileName, file);
    if (error) {
      toast.error("Image upload failed: " + error.message);
    } else {
      const { data } = supabase.storage.from("products").getPublicUrl(fileName);
      setForm((f) => (f ? { ...f, image_url: data.publicUrl } : f));
    }
    setUploading(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const name = form.name.trim().replace(/\s+/g, " ");
    if (!name) return toast.error("Please enter a category name");

    const duplicate = categories.find(
      (c) => c.id !== form.id && c.name.toLowerCase() === name.toLowerCase()
    );
    if (duplicate) return toast.error(`A category named "${duplicate.name}" already exists`);

    setSaving(true);
    const image_url = form.image_url.trim() || null;

    if (form.id) {
      const original = categories.find((c) => c.id === form.id);
      const { error } = await supabase.from("categories").update({ name, image_url }).eq("id", form.id);
      if (error) {
        setSaving(false);
        return toast.error("Could not update category: " + error.message);
      }
      // Products store the category by name, so move them to the new name.
      if (original && original.name !== name) {
        const { error: moveError } = await supabase
          .from("products")
          .update({ category: name })
          .eq("category", original.name);
        if (moveError) toast.error("Category renamed, but products were not moved: " + moveError.message);
      }
      toast.success("Category updated");
    } else {
      const maxPosition = categories.reduce((m, c) => Math.max(m, c.position ?? 0), 0);
      const { error } = await supabase
        .from("categories")
        .insert([{ name, image_url, position: maxPosition + 1 }]);
      if (error) {
        setSaving(false);
        return toast.error("Could not add category: " + error.message);
      }
      toast.success(`Category "${name}" added`);
    }

    setSaving(false);
    setForm(null);
    refresh();
  };

  const handleDelete = async (cat: Category) => {
    const used = counts[cat.name] || 0;
    if (used > 0) {
      return toast.error(
        `"${cat.name}" still has ${used} product${used > 1 ? "s" : ""}. Move or delete them first.`
      );
    }
    if (!confirm(`Delete the category "${cat.name}"?`)) return;

    setBusyId(cat.id);
    const { error } = await supabase.from("categories").delete().eq("id", cat.id);
    setBusyId(null);
    if (error) return toast.error("Could not delete category: " + error.message);
    toast.success("Category deleted");
    refresh();
  };

  const move = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;

    const reordered = [...categories];
    [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

    setBusyId(categories[index].id);
    // Rewrite positions 1..n so they stay clean even if some were empty.
    const updates = reordered
      .map((c, i) => ({ id: c.id, position: i + 1, old: c.position }))
      .filter((u) => u.position !== u.old);
    const results = await Promise.all(
      updates.map((u) => supabase.from("categories").update({ position: u.position }).eq("id", u.id))
    );
    setBusyId(null);
    const failed = results.find((r) => r.error);
    if (failed?.error) toast.error("Could not reorder: " + failed.error.message);
    refresh();
  };

  // Move every product from an unknown category name into an existing category.
  const reassignOrphans = async (from: string, to: string) => {
    if (!to) return;
    const { error } = await supabase.from("products").update({ category: to }).eq("category", from);
    if (error) return toast.error("Could not move products: " + error.message);
    toast.success(`Moved products from "${from}" to "${to}"`);
    refresh();
  };

  return (
    <div className="card !rounded-3xl p-5 sm:p-7">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-accent">
            <Tags className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">Categories</h2>
              <span className="rounded-full bg-sand-strong px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                {categories.length}
              </span>
            </div>
            <p className="text-sm text-slate-500">Add, rename, reorder or remove the categories shown in your shop.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setForm({ ...emptyForm })}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {orphaned.length > 0 && (
        <div className="mb-5 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">Some products use a category that isn't in your list, so they won't show under any category filter:</p>
          {orphaned.map(([name, count]) => (
            <div key={name} className="flex flex-wrap items-center gap-2">
              <span>
                <strong>"{name}"</strong>: {count} product{count > 1 ? "s" : ""}. Move them to
              </span>
              <select
                defaultValue=""
                onChange={(e) => reassignOrphans(name, e.target.value)}
                className="rounded-lg border border-amber-300 bg-white px-2 py-1 text-sm"
              >
                <option value="" disabled>
                  choose a category…
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10 text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : categories.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-line bg-sand/50 py-14 text-center">
          <Tags className="mb-3 h-6 w-6 text-slate-400" />
          <p className="text-sm font-medium text-slate-700">No categories yet</p>
          <p className="mt-1 text-xs text-slate-400">Add your first category to organise your products.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line-soft overflow-hidden rounded-xl border border-line">
          {categories.map((cat, i) => {
            const count = counts[cat.name] || 0;
            const busy = busyId === cat.id;
            return (
              <li key={cat.id} className="flex items-center gap-3 bg-card px-3 py-2.5 sm:px-4">
                {cat.image_url ? (
                  <img src={cat.image_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-line" />
                ) : (
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sand-strong text-slate-400">
                    <ImageIcon className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-900">{cat.name}</p>
                  <p className="text-xs text-slate-500">
                    {count} product{count === 1 ? "" : "s"}
                  </p>
                </div>
                {busy && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
                <div className="flex items-center gap-0.5">
                  <button type="button" className={iconBtn} disabled={i === 0 || !!busyId} onClick={() => move(i, -1)} aria-label="Move up" title="Move up">
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button type="button" className={iconBtn} disabled={i === categories.length - 1 || !!busyId} onClick={() => move(i, 1)} aria-label="Move down" title="Move down">
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={iconBtn}
                    onClick={() => setForm({ id: cat.id, name: cat.name, image_url: cat.image_url || "" })}
                    aria-label={`Edit ${cat.name}`}
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    className={`${iconBtn} hover:bg-red-50 hover:text-red-600`}
                    disabled={!!busyId}
                    onClick={() => handleDelete(cat)}
                    aria-label={`Delete ${cat.name}`}
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {form && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => !saving && setForm(null)}>
          <form
            onSubmit={handleSave}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-card p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{form.id ? "Edit Category" : "New Category"}</h3>
              <button type="button" onClick={() => setForm(null)} className={iconBtn} aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>Name</label>
                <input
                  autoFocus
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                  placeholder="e.g. Clothes"
                />
                {form.id && (counts[categories.find((c) => c.id === form.id)?.name || ""] || 0) > 0 && (
                  <p className="mt-1.5 text-xs text-slate-500">Renaming also moves this category's products to the new name.</p>
                )}
              </div>

              <div>
                <label className={labelClass}>Image</label>
                <div className="flex items-center gap-3">
                  {form.image_url ? (
                    <img src={form.image_url} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-1 ring-line" />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-sand-strong text-slate-400">
                      <ImageIcon className="h-5 w-5" />
                    </div>
                  )}
                  <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-sand px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-sand-strong ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                    <input type="file" accept="image/*" className="sr-only" onChange={handleImageUpload} disabled={uploading} />
                    {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                    {uploading ? "Uploading..." : "Upload"}
                  </label>
                  {form.image_url && (
                    <button type="button" onClick={() => setForm({ ...form, image_url: "" })} className="text-xs font-medium text-red-600 hover:underline">
                      Remove
                    </button>
                  )}
                </div>
                <input
                  value={form.image_url}
                  onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                  className={`${inputClass} mt-2`}
                  placeholder="…or paste an image URL"
                />
              </div>
            </div>

            <div className="mt-6 flex gap-3">
              <button type="button" onClick={() => setForm(null)} className="flex-1 rounded-xl border border-line px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-sand">
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {form.id ? "Save Changes" : "Add Category"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
