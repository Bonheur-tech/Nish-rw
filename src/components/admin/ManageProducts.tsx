import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Package, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";
import { DELETE_BLOCKED_HELP, supabase } from "@/lib/supabase";
import type { Product } from "@/types";
import { ProductForm } from "@/components/admin/ProductForm";
import { audienceLabel, soldOutOptions, totalStock } from "@/lib/variants";

const LOW = 5;

type Form = { product: Product | null; category: string };

/** Pick a category, see its products, and add, edit or delete them without leaving the dashboard. */
export function ManageProducts() {
  const queryClient = useQueryClient();
  const { products, loading } = useProducts();
  const { categories, isLoading: categoriesLoading } = useCategories();
  // ?category=Shoes opens straight on that category (used by the Status pop-up).
  const [picked, setPicked] = useState<string | null>(() => new URLSearchParams(window.location.search).get("category"));
  // Default to the first category until one is picked (or if the picked one was deleted).
  const category = picked && categories.some((c) => c.name === picked) ? picked : (categories[0]?.name ?? null);
  const setCategory = setPicked;
  const [search, setSearch] = useState("");
  // ?new=1 (from the dashboard's Add Product button) opens the add form straight away.
  const [form, setForm] = useState<Form | null>(() => {
    const q = new URLSearchParams(window.location.search);
    return q.get("new") ? { product: null, category: q.get("category") || "" } : null;
  });


  const counts = useMemo(() => {
    const c: Record<string, { n: number; out: number; low: number }> = {};
    products.forEach((p) => {
      const x = (c[p.category] ||= { n: 0, out: 0, low: 0 });
      x.n++;
      const st = totalStock(p);
      if (st <= 0) x.out++;
      else if (st <= LOW) x.low++;
    });
    return c;
  }, [products]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => p.category === category)
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .sort((a, b) => totalStock(a) - totalStock(b));
  }, [products, category, search]);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const startAdd = () => setForm({ product: null, category: category || categories[0]?.name || "" });

  const onSaved = (savedCategory: string) => {
    if (savedCategory !== category) setCategory(savedCategory);
    setForm(null);
    refresh();
  };

  const remove = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    const { data, error } = await supabase.from("products").delete().eq("id", p.id).select("id");
    if (error) return toast.error(error.message);
    if (!data?.length) return toast.error(DELETE_BLOCKED_HELP, { duration: 12000 });
    toast.success("Product deleted");
    if (form?.product?.id === p.id) setForm(null);
    refresh();
  };

  return (
    <div className="card !rounded-3xl !p-0">
      <div className={`grid min-h-[70dvh] ${form ? "" : "md:grid-cols-[260px_minmax(0,1fr)]"}`}>
        {/* Categories */}
        <aside className={`rounded-t-3xl border-b border-line-soft bg-sand/50 p-3 md:rounded-l-3xl md:rounded-tr-none md:border-b-0 md:border-r ${form ? "hidden" : ""}`}>
          <div className="md:sticky md:top-24">
          <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">Categories</p>
          <ul className="no-scrollbar flex gap-2 overflow-x-auto md:flex-col md:gap-1 md:overflow-visible">
            {categories.map((c) => {
              const x = counts[c.name] || { n: 0, out: 0, low: 0 };
              const active = c.name === category;
              return (
                <li key={c.id} className="shrink-0">
                  <button
                    onClick={() => {
                      setCategory(c.name);
                      setForm(null);
                      setSearch("");
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-2xl px-2.5 py-2 text-left transition-colors ${active ? "bg-navy text-white shadow-md" : "hover:bg-card"}`}
                  >
                    {c.image_url ? (
                      <img src={c.image_url} alt="" className="h-8 w-8 rounded-xl object-cover" />
                    ) : (
                      <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${active ? "bg-white/10" : "bg-sand-strong"}`}>
                        <Package className="h-4 w-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{c.name}</span>
                      <span className={`block text-[11px] ${active ? "text-slate-300" : "text-slate-500"}`}>
                        {x.n} {x.n === 1 ? "product" : "products"}
                        {x.out > 0 && <span className={active ? "text-red-300" : "text-red-600"}> · {x.out} out</span>}
                        {x.low > 0 && <span className={active ? "text-amber-300" : "text-amber-600"}> · {x.low} low</span>}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {categoriesLoading &&
              [0, 1, 2, 3].map((i) => (
                <li key={i} className="skeleton h-12 w-36 shrink-0 !rounded-2xl md:w-auto" />
              ))}
            {!categoriesLoading && categories.length === 0 && <li className="px-2 text-sm text-slate-400">No categories yet. Add them in Settings.</li>}
          </ul>
          </div>
        </aside>

        {/* Products or form */}
        <div className={`min-w-0 p-4 sm:p-5 ${form ? "bg-sand/40 sm:p-6 rounded-3xl" : ""}`}>
          {form ? (
            <ProductForm key={form.product?.id ?? "new"} product={form.product} defaultCategory={form.category} onCancel={() => setForm(null)} onSaved={onSaved} />
          ) : (
            <>
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <h3 className="font-sans text-lg font-bold text-slate-900">{category ?? "Products"}</h3>
                  <p className="text-xs text-slate-500">{shown.length} products · lowest stock first</p>
                </div>
                <label className="flex items-center rounded-full border border-line bg-card px-3 py-2 focus-within:border-accent sm:w-52">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full bg-transparent px-2 text-sm outline-none" />
                </label>
                <button onClick={startAdd} disabled={!categories.length} className="btn-primary">
                  <Plus className="h-4 w-4" /> Add product
                </button>
              </div>

              {loading ? (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="skeleton h-24 !rounded-2xl" />
                  ))}
                </div>
              ) : shown.length === 0 ? (
                <div className="flex flex-col items-center rounded-3xl border border-dashed border-line py-14 text-center">
                  <Package className="h-8 w-8 text-slate-300" />
                  <p className="mt-3 text-sm font-semibold text-slate-700">{search ? "No products match" : "No products in this category yet"}</p>
                  <button onClick={startAdd} className="btn-accent mt-4 !rounded-full">
                    <Plus className="h-4 w-4" /> Add the first one
                  </button>
                </div>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map((p) => {
                    const st = totalStock(p);
                    const partly = st > 0 ? soldOutOptions(p).length : 0;
                    const who = audienceLabel(p.audience);
                    const badge = st <= 0 ? "bg-red-50 text-red-700 ring-red-600/20" : st <= LOW ? "bg-amber-50 text-amber-700 ring-amber-600/20" : "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
                    return (
                      <li
                        key={p.id}
                        onClick={() => setForm({ product: p, category: p.category })}
                        className="card flex cursor-pointer gap-3 !rounded-2xl p-2.5 transition-all hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
                      >
                        <img src={p.images?.[0]} alt="" className="h-20 w-16 shrink-0 rounded-xl bg-sand-strong object-cover" />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
                          <p className="text-sm font-bold text-slate-900">{Number(p.price).toLocaleString()} RWF</p>
                          <div className="mt-1 flex flex-wrap gap-1">
                            <span className={`badge w-fit ${badge}`}>{st <= 0 ? "Sold out" : `${st} in stock`}</span>
                            {partly > 0 && <span className="badge w-fit bg-amber-50 text-amber-700 ring-amber-600/20" title={soldOutOptions(p).join(", ")}>{partly} options out</span>}
                            {who && <span className="badge w-fit bg-sand-strong text-slate-600 ring-line">{who}</span>}
                          </div>
                          <div className="mt-auto flex justify-end gap-1">
                            <button onClick={(e) => {
                              e.stopPropagation();
                              setForm({ product: p, category: p.category });
                            }} className="icon-btn !h-8 !w-8" aria-label={`Edit ${p.name}`} title="Edit">
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button onClick={(e) => {
                              e.stopPropagation();
                              remove(p);
                            }} className="icon-btn !h-8 !w-8 hover:!bg-red-50 hover:!text-red-600" aria-label={`Delete ${p.name}`} title="Delete">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
