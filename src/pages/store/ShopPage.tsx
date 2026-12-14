import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { SlidersHorizontal, X } from "lucide-react";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCategories, useCategoryLabel } from "@/hooks/useCategories";
import { allSizes, matchesAudience, sizeStock, sortSizes } from "@/lib/variants";
import type { Audience } from "@/types";


export function ShopPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category") || "All";

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [audience, setAudience] = useState<Audience | "all">("all");
  const [sort, setSort] = useState("newest");
  const { products: dbProducts, loading } = useProducts();
  const { categories } = useCategories();
  const CATEGORIES = categories.map((c) => c.name);

  const products = (dbProducts || []).map((p: any) => ({ ...p, bestSeller: p.best_seller }));

  const filtered = useMemo(() => {
    let result = [...products];
    if (categoryParam !== "All") result = result.filter((p) => p.category === categoryParam);
    if (audience !== "all") result = result.filter((p) => matchesAudience(p, audience));
    // Only products that still have this size in at least one colour.
    if (selectedSize) result = result.filter((p) => sizeStock(p, selectedSize) > 0);
    if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
    return result;
  }, [categoryParam, selectedSize, audience, sort, products]);

  // Sizes offered in the current category, so the filter never shows sizes nobody sells.
  const SIZES = useMemo(() => {
    const set = new Set<string>();
    products.filter((p) => categoryParam === "All" || p.category === categoryParam).forEach((p) => allSizes(p).forEach((x) => x && set.add(x)));
    return sortSizes([...set]).slice(0, 12);
  }, [products, categoryParam]);
  const hasAudiences = products.some((p) => p.audience);

  const getCategoryName = useCategoryLabel();

  const pill = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-all ${
      active
        ? "border-navy bg-navy text-white shadow-md shadow-slate-900/15"
        : "border-line bg-card text-slate-600 hover:border-slate-300 hover:bg-sand"
    }`;

  const hasFilters = selectedSize !== null || categoryParam !== "All" || audience !== "all";

  return (
    <div className="min-h-screen bg-background pb-16 pt-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mb-8 text-center md:text-left">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">{t("theCollection")}</p>
          <h1 className="mb-2 mt-1.5 font-sans text-3xl font-black tracking-tight text-slate-900 md:text-4xl lg:text-5xl">
            {categoryParam === "All" ? t("shopCollection") : getCategoryName(categoryParam)}
          </h1>
          <p className="text-slate-500">{t("shopSub")}</p>
        </div>

        <div className="sticky top-[65px] z-30 -mx-4 mb-6 flex flex-col items-start justify-between gap-3 border-y border-line/70 bg-background/80 px-4 py-3 backdrop-blur-xl md:-mx-8 md:px-8 xl:flex-row xl:items-center">
          <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto xl:w-auto">
            <button onClick={() => setSearchParams({})} className={pill(categoryParam === "All")}>
              {t("filterAll")}
            </button>
            {CATEGORIES.map((cat) => (
              <button key={cat} onClick={() => setSearchParams({ category: cat })} className={pill(categoryParam === cat)}>
                {getCategoryName(cat)}
              </button>
            ))}
          </div>

          <div className="no-scrollbar flex w-full items-center gap-3 overflow-x-auto xl:w-auto">
            {hasAudiences && (
              <div className="flex shrink-0 rounded-full border border-line bg-card p-0.5" role="group" aria-label="Girls or boys">
                {([
                  ["all", t("everyone")],
                  ["girls", t("girls")],
                  ["boys", t("boys")],
                ] as const).map(([v, label]) => (
                  <button
                    key={v}
                    onClick={() => setAudience(v)}
                    aria-pressed={audience === v}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      audience === v ? (v === "girls" ? "bg-rose-500 text-white" : v === "boys" ? "bg-sky-600 text-white" : "bg-navy text-white") : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex shrink-0 items-center gap-1.5">
              <SlidersHorizontal className="mr-1 h-4 w-4 text-slate-400" />
              {SIZES.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(selectedSize === size ? null : size)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    selectedSize === size
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-line bg-card text-slate-600 hover:border-slate-900"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="shrink-0 cursor-pointer rounded-lg border border-line bg-card px-3 py-1.5 text-sm outline-none transition-colors focus:border-accent"
            >
              <option value="newest">{t("newest")}</option>
              <option value="price-asc">{t("priceAsc")}</option>
              <option value="price-desc">{t("priceDesc")}</option>
            </select>
          </div>
        </div>

        <div className="mb-8 flex items-center justify-between">
          <p className="text-sm font-medium text-slate-500">
            {filtered.length} {t("items")}
          </p>
          {hasFilters && (
            <button
              onClick={() => {
                setSearchParams({});
                setSelectedSize(null);
                setAudience("all");
              }}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>

        {loading ? (
          <ProductGrid products={[]} loading />
        ) : filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-sans text-xl font-bold text-slate-800">No products match your filters</p>
            <p className="mt-1 text-sm text-slate-500">Try another category or size.</p>
          </div>
        ) : (
          <ProductGrid products={filtered} />
        )}
      </div>
    </div>
  );
}