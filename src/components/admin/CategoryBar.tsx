import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const categories = [
  { name: "All", image: "" },
  { name: "Men", image: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=100&q=80" },
  { name: "Women", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=100&q=80" },
  { name: "Kids", image: "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=100&q=80" },
  { name: "Accessories", image: "https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=100&q=80" },
  { name: "Shoes", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&q=80" },
  { name: "Toys", image: "https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=100&q=80" },
  { name: "Bags", image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&q=80" },
  { name: "Baby care", image: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=100&q=80" },
];

export function CategoryBar({
  activeCategory,
  onSelectCategory,
}: {
  activeCategory: string;
  onSelectCategory: (cat: string) => void;
}) {
  const [counts, setCounts] = useState<{ [key: string]: number }>({});

  useEffect(() => {
    async function fetchCounts() {
      const { data } = await supabase.from("products").select("category");
      if (data) {
        const newCounts: { [key: string]: number } = { All: data.length };
        data.forEach((p) => {
          newCounts[p.category] = (newCounts[p.category] || 0) + 1;
        });
        setCounts(newCounts);
      }
    }
    fetchCounts();
  }, []);

  return (
    <div className="relative z-10 mb-6 w-full rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] shadow-sm">
      <div className="flex flex-wrap items-center gap-2 px-4 py-3.5">
        {categories.map((cat) => {
          const active = activeCategory === cat.name;
          return (
            <button
              key={cat.name}
              onClick={() => onSelectCategory(cat.name)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-900/15"
                  : "border-[#E4DED5] bg-[#FAF8F5] text-slate-600 hover:border-slate-300 hover:bg-[#F4F1EC] hover:text-slate-900"
              }`}
            >
              {cat.image && (
                <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover ring-1 ring-white/60" />
              )}
              {cat.name}
              <span
                className={`flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                  active ? "bg-white/20 text-white" : "bg-[#E9E4DC] text-slate-500"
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