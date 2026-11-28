import { useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useProducts } from "@/hooks/useProducts";
import { SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/shop/ProductCard";
import { useLanguage } from "@/contexts/LanguageContext";

const CATEGORIES = ["Men", "Women", "Kids", "Accessories", "Shoes", "Toys", "Bags", "Baby care"];
const SIZES = ["XS", "S", "M", "L", "XL", "One Size"];

export function ShopPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryParam = searchParams.get("category") || "All";

  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [sort, setSort] = useState("newest");
  const { products: dbProducts } = useProducts();

  const products = (dbProducts || []).map((p: any) => ({ ...p, bestSeller: p.best_seller }));

  const filtered = useMemo(() => {
    let result = [...products];
    if (categoryParam !== "All") result = result.filter((p) => p.category === categoryParam);
    if (selectedSize) result = result.filter((p) => p.sizes?.includes(selectedSize));
    if (sort === "price-asc") result.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") result.sort((a, b) => b.price - a.price);
    return result;
  }, [categoryParam, selectedSize, sort, products]);

  const getCategoryName = (cat: string) => {
    switch (cat) {
      case "Men": return t("filterMen");
      case "Women": return t("filterWomen");
      case "Kids": return t("filterKids");
      case "Accessories": return t("filterAcc");
      case "Shoes": return t("filterShoes");
      case "Toys": return t("filterToys");
      case "Bags": return t("filterBags");
      case "Baby care": return t("filterBaby");
      default: return cat;
    }
  };

  const pill = (active: boolean) =>
    `whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition-all ${
      active
        ? "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-900/15"
        : "border-[#E4DED5] bg-[#FAF8F5] text-slate-600 hover:border-slate-300 hover:bg-[#F4F1EC]"
    }`;

  const hasFilters = selectedSize !== null || categoryParam !== "All";

  return (
    <div className="min-h-screen bg-background pb-16 pt-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <div className="mb-8 text-center md:text-left">
          <h1 className="mb-2 font-serif text-4xl">{t("shopCollection")}</h1>
          <p className="text-slate-500">{t("shopSub")}</p>
        </div>

        <div className="sticky top-[72px] z-30 mb-6 flex flex-col items-start justify-between gap-4 border-y border-[#E4DED5]/70 bg-background py-4 shadow-sm xl:flex-row xl:items-center">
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
            <div className="flex shrink-0 items-center gap-1.5">
              <SlidersHorizontal className="mr-1 h-4 w-4 text-slate-400" />
              {SIZES.map((size) => (
                <button
                  key={size}
                  onClick={() => setSelectedSize(selectedSize === size ? null : size)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all ${
                    selectedSize === size
                      ? "border-slate-900 bg-slate-900 text-white"
                      : "border-[#E4DED5] bg-[#FAF8F5] text-slate-600 hover:border-slate-900"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="shrink-0 cursor-pointer rounded-lg border border-[#E4DED5] bg-[#FAF8F5] px-3 py-1.5 text-sm outline-none transition-colors focus:border-slate-900"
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
              }}
              className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              <X className="h-4 w-4" /> Clear filters
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="font-serif text-xl text-slate-800">No products match your filters</p>
            <p className="mt-1 text-sm text-slate-500">Try another category or size.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
            {filtered.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}