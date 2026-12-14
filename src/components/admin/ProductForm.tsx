import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { ArrowLeft, Award, Check, Loader2, Pencil, Save, Star, X } from "lucide-react";
import type { Audience, Product } from "@/types";
import { useCategories } from "@/hooks/useCategories";
import { AUDIENCES, audienceLabel } from "@/lib/variants";
import { saveProduct } from "@/lib/saveProduct";
import { ColourStock, ColourStrip, emptyVariantValue, piecesOf, variantProblem, variantValueFromProduct, type VariantValue } from "@/components/admin/VariantEditor";

type FormState = {
  name: string;
  price: string;
  category: string;
  description: string;
  grid: VariantValue;
  featured: boolean;
  best_seller: boolean;
};

/** The shop shows the colour photos: they are the product's photos. */
const colourPhotos = (grid: VariantValue) => [...new Set(grid.variants.map((v) => v.image).filter((x): x is string => !!x))];

const fromProduct = (p: Product): FormState => ({
  name: p.name,
  price: String(p.price ?? ""),
  category: p.category,
  description: p.description || "",
  grid: variantValueFromProduct(p),
  featured: !!p.featured,
  best_seller: !!p.best_seller,
});

const blank = (category: string): FormState => ({
  name: "",
  price: "",
  category,
  description: "",
  grid: emptyVariantValue(),
  featured: false,
  best_seller: false,
});

/**
 * Add or edit a product. A "Details" button opens name, price, gender… in a pop-up.
 * Below it the colours sit as a row of photos; the stock of the selected colour is right under them.
 */
export function ProductForm({
  product,
  defaultCategory = "",
  onCancel,
  onSaved,
}: {
  /** The product to edit, or null to add a new one. */
  product: Product | null;
  defaultCategory?: string;
  onCancel: () => void;
  onSaved?: (category: string) => void;
}) {
  const { categories } = useCategories();
  const initial = useMemo(
    () => (product ? fromProduct(product) : blank(defaultCategory || categories[0]?.name || "")),
    // Only when the product changes: categories loading later must not reset the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [product, defaultCategory],
  );
  const [form, setForm] = useState<FormState>(initial);
  const [saved, setSaved] = useState(() => JSON.stringify(initial));
  const [selected, setSelected] = useState(0);
  // A new product starts with its details.
  const [detailsOpen, setDetailsOpen] = useState(!product);
  const [saving, setSaving] = useState(false);

  const patch = (p: Partial<FormState>) => setForm((f) => ({ ...f, ...p }));
  const setGrid = (grid: VariantValue) => patch({ grid });
  const dirty = JSON.stringify(form) !== saved;
  const category = form.category || categories[0]?.name || "";

  const { variants, oneStyle } = form.grid;
  const sel = Math.min(selected, Math.max(0, variants.length - 1));
  const current = variants[sel];
  const totalPieces = variants.reduce((n, v) => n + piecesOf(v), 0);
  const detailsMissing = !form.name.trim() || form.price.trim() === "";
  // Photos the admin can reuse for a colour: the product's saved photos and the other colours' photos.
  const reusable = [...new Set([...(product?.images || []), ...colourPhotos(form.grid)])];

  const cancel = () => {
    if (dirty && !confirm("Leave without saving your changes?")) return;
    onCancel();
  };

  const save = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const price = Number(form.price);
    if (!form.name.trim() || form.price.trim() === "" || !(price >= 0)) {
      setDetailsOpen(true);
      return toast.error(!form.name.trim() ? "Give the product a name" : "Enter a price");
    }
    const problem = variantProblem(form.grid);
    if (problem) {
      const bad = variants.findIndex((v) => !v.image || (!oneStyle && !v.color.trim()) || v.sizes.length === 0);
      if (bad >= 0) setSelected(bad);
      return toast.error(problem);
    }
    setSaving(true);
    const row = {
      name: form.name.trim(),
      price,
      category,
      description: form.description.trim(),
      images: colourPhotos(form.grid),
      featured: form.featured,
      best_seller: form.best_seller,
    };
    const { error, warning } = await saveProduct(product?.id ?? null, row, form.grid.audience, variants);
    setSaving(false);
    if (error) return toast.error(error.message);
    if (warning) toast.warning(warning, { duration: 12000 });
    else toast.success(product ? "Changes saved" : "Product added to the shop");
    setSaved(JSON.stringify(form));
    onSaved?.(category);
  };

  const gender = audienceLabel(form.grid.audience);

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl">
      {/* Title + Details button */}
      <div className="mb-4 flex items-center gap-3">
        <button type="button" onClick={cancel} className="icon-btn -ml-2" aria-label="Back">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-dark">{product ? "Edit product" : "New product"}</p>
          <h2 className="truncate font-sans text-xl font-bold tracking-tight text-slate-900">{form.name.trim() || "Untitled product"}</h2>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {[form.price && `${Number(form.price).toLocaleString()} RWF`, category, gender].filter(Boolean).join(" · ") || "No details yet"}
          </p>
        </div>
        <button type="button" onClick={() => setDetailsOpen(true)} className="btn-primary relative shrink-0 !rounded-full !px-5">
          <Pencil className="h-4 w-4" /> Edit details
          {detailsMissing && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-amber-500 ring-2 ring-card" aria-label="Needs attention" />}
        </button>
      </div>

      <div className="rounded-3xl border border-line-soft bg-card shadow-[var(--shadow-soft)]">
        {/* Colours as photos */}
        <div className="p-4 sm:p-5">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{oneStyle ? "Photo" : "Colours"}</p>
            <p className="text-xs text-slate-400">
              {oneStyle ? "One style" : `${variants.length} ${variants.length === 1 ? "colour" : "colours"}`} · {totalPieces} in stock
            </p>
          </div>
          <ColourStrip value={form.grid} onChange={setGrid} selected={sel} onSelect={setSelected} />
        </div>

        {/* Stock of the selected colour */}
        <div className="border-t border-line-soft p-4 sm:p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
            Stock{current && !oneStyle ? <span className="normal-case tracking-normal text-slate-900"> · {current.color || `colour ${sel + 1}`}</span> : null}
          </p>
          <ColourStock key={sel} value={form.grid} onChange={setGrid} index={sel} onSelect={setSelected} images={reusable} />
        </div>
      </div>

      {/* Save bar */}
      <div className="sticky bottom-3 z-20 mt-4">
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
          <p className="hidden min-w-0 flex-1 text-xs text-slate-500 sm:block">{dirty ? <span className="font-semibold text-amber-600">You have unsaved changes</span> : "All changes saved"}</p>
          <button type="button" onClick={cancel} className="btn-secondary flex-1 sm:flex-none">
            Cancel
          </button>
          <button type="submit" disabled={saving} className="btn-accent flex-[2] sm:flex-none sm:!px-8">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? "Saving…" : product ? "Save changes" : "Add product"}
          </button>
        </div>
      </div>

      {detailsOpen && (
        <DetailsModal onClose={() => setDetailsOpen(false)}>
          <DetailsFields form={form} patch={patch} category={category} categoryNames={categories.map((c) => c.name)} />
        </DetailsModal>
      )}
    </form>
  );
}

function DetailsModal({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  // Rendered on <body> so it covers the whole window, above the admin header and sidebar.
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label="Product details">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-2xl animate-pop-in flex-col overflow-hidden rounded-t-3xl bg-card shadow-2xl sm:max-h-[calc(100dvh-3rem)] sm:rounded-3xl">
        <div className="flex shrink-0 items-center gap-3 border-b border-line-soft px-5 py-4">
          <div className="flex-1">
            <h3 className="font-sans text-lg font-bold text-slate-900">Product details</h3>
            <p className="text-xs text-slate-500">Changes apply when you press Save changes.</p>
          </div>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        <div className="shrink-0 border-t border-line-soft bg-card p-4">
          <button type="button" onClick={onClose} className="btn-primary w-full !py-3">
            <Check className="h-4 w-4" /> Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function DetailsFields({
  form,
  patch,
  category,
  categoryNames,
}: {
  form: FormState;
  patch: (p: Partial<FormState>) => void;
  category: string;
  categoryNames: string[];
}) {
  const setAudience = (a: Audience | null) => patch({ grid: { ...form.grid, audience: a } });
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <label className="sm:col-span-2">
        <span className="field-label">Product name</span>
        <input className="field !py-3 text-base" value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Kitenge summer dress" maxLength={120} />
      </label>

      <label>
        <span className="field-label">Price</span>
        <div className="flex items-center rounded-xl border border-line bg-card transition-all focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15">
          <input
            className="w-full bg-transparent px-3.5 py-3 text-base font-semibold text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            type="number"
            min={0}
            inputMode="numeric"
            value={form.price}
            onChange={(e) => patch({ price: e.target.value })}
            placeholder="0"
          />
          <span className="pr-3.5 text-sm font-semibold text-slate-400">RWF</span>
        </div>
      </label>

      <div>
        <span className="field-label">Gender</span>
        <div className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-sand/70 p-1">
          {AUDIENCES.map((a) => {
            const on = form.grid.audience === a.value;
            const tone = a.value === "girls" ? "bg-rose-500" : a.value === "boys" ? "bg-sky-600" : "bg-violet-600";
            return (
              <button
                key={a.value}
                type="button"
                onClick={() => setAudience(on ? null : a.value)}
                aria-pressed={on}
                className={`rounded-lg py-2 text-sm font-semibold transition-all ${on ? `${tone} text-white shadow-sm` : "text-slate-500 hover:bg-card hover:text-slate-900"}`}
              >
                {a.short === "Unisex" ? "Both" : a.short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sm:col-span-2">
        <span className="field-label">Category</span>
        <div className="flex flex-wrap gap-1.5">
          {[...(category && !categoryNames.includes(category) ? [category] : []), ...categoryNames].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => patch({ category: c })}
              aria-pressed={c === category}
              className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all ${
                c === category ? "border-navy bg-navy text-white shadow-md" : "border-line bg-card text-slate-600 hover:border-slate-400"
              }`}
            >
              {c === category && <Check className="h-3.5 w-3.5" />}
              {c}
            </button>
          ))}
        </div>
      </div>

      <label className="sm:col-span-2">
        <span className="field-label">
          Description <span className="font-normal text-slate-400">(optional)</span>
        </span>
        <textarea
          className="field resize-none leading-relaxed"
          rows={4}
          value={form.description}
          onChange={(e) => patch({ description: e.target.value })}
          placeholder="Material, fit, care… anything that helps shoppers decide."
        />
      </label>

      <div className="grid gap-2 sm:col-span-2 sm:grid-cols-2">
        <Toggle on={form.featured} onChange={(featured) => patch({ featured })} icon={Star} title="Featured" text="Shown in the featured section" />
        <Toggle on={form.best_seller} onChange={(best_seller) => patch({ best_seller })} icon={Award} title="Best seller" text="Gets a best seller badge" />
      </div>
    </div>
  );
}

function Toggle({ on, onChange, icon: Icon, title, text }: { on: boolean; onChange: (v: boolean) => void; icon: React.ElementType; title: string; text: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${on ? "border-accent bg-accent/10" : "border-line bg-card hover:border-slate-300"}`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${on ? "bg-accent text-white" : "bg-sand-strong text-slate-500"}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{text}</span>
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-slate-300"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </span>
    </button>
  );
}
