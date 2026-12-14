import { useMemo } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useCategories } from "@/hooks/useCategories";

export function CategoryBar({
  activeCategory,
  onSelectCategory,
}: {
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
}) {
  const { categories: dbCategories } = useCategories();
  const categories = [
    { name: "All", image: "" },
    ...dbCategories.map((c) => ({ name: c.name, image: c.image_url || "" })),
  ];
  const { products } = useProducts();
  const counts = useMemo(() => {
    const next: Record<string, number> = { All: products.length };
    products.forEach((p) => (next[p.category] = (next[p.category] || 0) + 1));
    return next;
  }, [products]);

  return (
    <div className="card relative z-10 mb-6 w-full">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-3 py-3 sm:flex-wrap sm:px-4">
        {categories.map((cat) => {
          const active = activeCategory === cat.name;
          return (
            <button
              key={cat.name}
              onClick={() => onSelectCategory(cat.name)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-900/15"
                  : "border-line bg-card text-slate-600 hover:border-slate-300 hover:bg-sand hover:text-slate-900"
              }`}
            >
              {cat.image && (
                <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover ring-1 ring-white/60" />
              )}
              {cat.name}
              <span
                className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-sand-strong text-slate-500"
                }`}
              >
                {counts[cat.name] || 0}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}