import { ProductCard } from "./ProductCard";
import type { Product } from "@/types";

export function ProductCardSkeleton() {
  return (
    <div className="rounded-3xl border border-line bg-card p-2">
      <div className="skeleton aspect-[4/5] w-full rounded-2xl" />
      <div className="space-y-2 px-2.5 pb-2.5 pt-3.5">
        <div className="skeleton h-2.5 w-16" />
        <div className="skeleton h-4 w-3/4" />
        <div className="skeleton h-4 w-1/3" />
      </div>
    </div>
  );
}

/** Responsive product grid: 2 columns on phones, 3 on tablets, 4 on laptops and wider. */
export function ProductGrid({ products, loading, skeletons = 8 }: { products: Product[]; loading?: boolean; skeletons?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
      {loading
        ? Array.from({ length: skeletons }).map((_, i) => <ProductCardSkeleton key={i} />)
        : products.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
