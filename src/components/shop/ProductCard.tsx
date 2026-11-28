import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatPrice } from "@/lib/utils";

const FALLBACK = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400";

export function ProductCard({ product }: { product: any }) {
  const addItem = useCartStore((s) => s.addItem);
  const [idx, setIdx] = useState(0);
  const { t } = useLanguage();

  const images: string[] = product.images && product.images.length > 0 ? product.images : [FALLBACK];
  const stock = Number(product.stock);
  const soldOut = stock === 0;
  const lowStock = stock > 0 && stock <= 5;
  const sizes: string[] = product.sizes || [];
  const colors: string[] = product.colors || [];

  const go = (e: React.MouseEvent, dir: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((p) => (p + dir + images.length) % images.length);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut) return;
    addItem(product, sizes[0] ?? "One Size", colors[0] ?? "Default");
    toast.success(`${product.name} ${t("addedToCart")}`);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col rounded-3xl border border-[#E4DED5] bg-[#FAF8F5] p-2 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10"
    >
      {/* Image */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#EFEBE4]">
        <img
          src={images[idx]}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover mix-blend-multiply transition-transform duration-700 group-hover:scale-105"
        />

        {/* Status badge */}
        {soldOut && (
          <span className="absolute left-3 top-3 rounded-full bg-slate-900 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
            Sold out
          </span>
        )}
        {lowStock && (
          <span className="absolute left-3 top-3 rounded-full bg-amber-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-800">
            Only {stock} left
          </span>
        )}

        {/* Image arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={(e) => go(e, -1)}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow-md transition-all hover:bg-white group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => go(e, 1)}
              aria-label="Next image"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-slate-800 opacity-0 shadow-md transition-all hover:bg-white group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/20 px-2 py-1 backdrop-blur-sm">
              {images.slice(0, 5).map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full bg-white transition-all ${i === idx ? "w-4" : "w-1.5 opacity-60"}`}
                />
              ))}
            </div>
          </>
        )}

        {/* Quick add (round button) */}
        {!soldOut && (
          <button
            onClick={handleAdd}
            aria-label={t("addToCart")}
            className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-900 text-white shadow-lg transition-all hover:scale-110 active:scale-95 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
          >
            <ShoppingBag className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-3.5">
        {product.category && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">{product.category}</p>
        )}
        <h3 className="mt-1 truncate text-[15px] font-semibold text-slate-900">{product.name}</h3>

        <div className="mt-3 flex items-end justify-between gap-2">
          <p className="text-base font-bold tracking-tight text-slate-900">{formatPrice(product.price)}</p>
          <p className="truncate text-[11px] text-slate-400">
            {sizes.length > 0 ? sizes.slice(0, 4).join(" · ") : ""}
            {colors.length > 1 ? `${sizes.length > 0 ? "  |  " : ""}${colors.length} colors` : ""}
          </p>
        </div>
      </div>
    </Link>
  );
}