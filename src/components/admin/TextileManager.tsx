import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTextiles } from "@/hooks/useStoreContent";
import type { Textile } from "@/types";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ImageIcon, Layers, Loader2, Pencil, Plus, Trash2, Upload, X } from "lucide-react";

type FormState = { id: string | null; name: string; image_url: string; colors: string };

const inputClass = "field";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

/** Fabrics customers can pick on the Customize page. */
export function TextileManager() {
  const queryClient = useQueryClient();
  const { textiles, isLoading } = useTextiles();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["textiles"] });

  const [form, setForm] = useState<FormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const upload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !form) return;
    setUploading(true);
    const fileName = `textile-${Date.now()}.${file.name.split(".").pop()}`;
    const { error } = await supabase.storage.from("products").upload(fileName, file);
    if (error) toast.error("Upload failed: " + error.message);
    else {
      const { data } = supabase.storage.from("products").getPublicUrl(fileName);
      setForm((f) => (f ? { ...f, image_url: data.publicUrl } : f));
    }
    setUploading(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const name = form.name.trim();
    if (!name) return toast.error("Enter a fabric name");
    const colors = form.colors.split(",").map((c) => c.trim()).filter(Boolean);
    const row = { name, image_url: form.image_url.trim() || null, colors };

    setSaving(true);
    const { error } = form.id
      ? await supabase.from("textiles").update(row).eq("id", form.id)
      : await supabase.from("textiles").insert([row]);
    setSaving(false);
    if (error) return toast.error("Could not save fabric: " + error.message);
    toast.success(form.id ? "Fabric updated" : "Fabric added");
    setForm(null);
    refresh();
  };

  const remove = async (tx: Textile) => {
    if (!confirm(`Delete the fabric "${tx.name}"? Existing orders keep their saved fabric name.`)) return;
    const { error } = await supabase.from("textiles").delete().eq("id", tx.id);
    if (error) return toast.error("Could not delete fabric: " + error.message);
    toast.success("Fabric deleted");
    refresh();
  };

  return (
    <div className="card !rounded-3xl p-5 sm:p-7">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-accent">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">Fabrics</h2>
            <p className="text-sm text-slate-500">Fabrics and colours customers can choose when customizing.</p>
          </div>
        </div>
        <button
          onClick={() => setForm({ id: null, name: "", image_url: "", colors: "" })}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> Add Fabric
        </button>
      </div>

      {isLoading ? (
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" />
      ) : textiles.length === 0 ? (
        <p className="rounded-xl border-2 border-dashed border-line py-10 text-center text-sm text-slate-500">
          No fabrics yet. Customers can still order; they'll just describe the fabric in words.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {textiles.map((tx) => (
            <div key={tx.id} className="flex gap-3 rounded-xl border border-line p-3">
              {tx.image_url ? (
                <img src={tx.image_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-sand-strong text-slate-400">
                  <ImageIcon className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900">{tx.name}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{(tx.colors || []).join(", ") || "No colours"}</p>
              </div>
              <div className="flex flex-col gap-1">
                <button
                  onClick={() => setForm({ id: tx.id, name: tx.name, image_url: tx.image_url || "", colors: (tx.colors || []).join(", ") })}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-sand-strong hover:text-slate-900"
                  aria-label={`Edit ${tx.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => remove(tx)} className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${tx.name}`}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm" onClick={() => !saving && setForm(null)}>
          <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="w-full max-w-md space-y-4 rounded-2xl bg-card p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">{form.id ? "Edit Fabric" : "New Fabric"}</h3>
              <button type="button" onClick={() => setForm(null)} className="rounded-lg p-1.5 text-slate-500 hover:bg-sand-strong" aria-label="Close">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className={labelClass}>Name</label>
              <input autoFocus required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="e.g. Cotton" />
            </div>
            <div>
              <label className={labelClass}>Colours (separate with commas)</label>
              <input value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className={inputClass} placeholder="Red, Black, Blue" />
            </div>
            <div>
              <label className={labelClass}>Photo</label>
              <div className="flex items-center gap-3">
                {form.image_url ? (
                  <img src={form.image_url} alt="" className="h-14 w-14 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-sand-strong text-slate-400">
                    <ImageIcon className="h-5 w-5" />
                  </div>
                )}
                <label className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-sand px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-sand-strong ${uploading ? "pointer-events-none opacity-60" : ""}`}>
                  <input type="file" accept="image/*" className="sr-only" onChange={upload} disabled={uploading} />
                  {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                  {uploading ? "Uploading..." : "Upload"}
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setForm(null)} className="flex-1 rounded-xl border border-line py-2.5 text-sm font-semibold text-slate-700 hover:bg-sand">
                Cancel
              </button>
              <button type="submit" disabled={saving || uploading} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {saving && <Loader2 className="h-4 w-4 animate-spin" />} Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
