import { Link } from "react-router-dom";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/types";
import { formatPrice } from "@/lib/utils";
import { useCartStore } from "@/store/cart-store";

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  return (
    <div className="group">
      <Link to={`/product/${product.id}`} className="block relative overflow-hidden rounded-lg bg-muted">
        <img src={product.images[0]} alt={product.name} className="w-full aspect-[3/4] object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button className="bg-[#FAF8F5]/90 p-1.5 rounded-full" aria-label="Add to wishlist" onClick={(e) => e.preventDefault()}><Heart className="w-4 h-4" /></button>
        </div>
        <button onClick={(e) => { e.preventDefault(); addItem(product, product.sizes[0], product.colors[0]); }} className="absolute bottom-2 left-2 right-2 bg-foreground text-background py-2 rounded text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
          <ShoppingBag className="w-3 h-3" /> Quick Add
        </button>
      </Link>
      <div className="mt-2">
        <p className="text-sm truncate">{product.name}</p>
        <p className="text-sm text-muted-foreground">{formatPrice(product.price)}</p>
      </div>
    </div>
  );
}