import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/cart-store";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatPrice } from "@/lib/utils";
import type { Product } from "@/types";
import { LOW_STOCK, allSizes, colorStock, isLightSwatch, stockOf, swatchColor, totalStock, variantsOf } from "@/lib/variants";

const FALLBACK = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400";

export function ProductCard({ product }: { product: Product }) {
  const addItem = useCartStore((s) => s.addItem);
  const [idx, setIdx] = useState(0);
  const { t } = useLanguage();

  const images: string[] = product.images && product.images.length > 0 ? product.images : [FALLBACK];
  const navigate = useNavigate();
  const stock = totalStock(product);
  const soldOut = stock === 0;
  const lowStock = stock > 0 && stock <= LOW_STOCK;
  const variants = variantsOf(product);
  const sizes = allSizes(product).filter(Boolean);
  const named = variants.filter((v) => v.color);
  // Every colour/size that can still be bought.
  const buyable = variants.flatMap((v) => v.sizes.filter((x) => stockOf(product, v.color, x.size) > 0).map((x) => ({ color: v.color, size: x.size })));

  const go = (e: React.MouseEvent, dir: number) => {
    e.preventDefault();
    e.stopPropagation();
    setIdx((p) => (p + dir + images.length) % images.length);
  };

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut) return;
    // Several colours or sizes: let the shopper choose on the product page, like big shops do.
    if (buyable.length !== 1) {
      toast(t("chooseOptions"));
      navigate(`/product/${product.id}`);
      return;
    }
    addItem(product, buyable[0].size, buyable[0].color);
    toast.success(`${product.name} ${t("addedToCart")}`);
  };

  return (
    <Link
      to={`/product/${product.id}`}
      className="group flex flex-col rounded-3xl border border-line bg-card p-1.5 shadow-[var(--shadow-soft)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)] sm:p-2"
    >
      {/* Image */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-sand-strong">
        <img
          src={images[idx]}
          alt={product.name}
          loading="lazy"
          decoding="async"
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
            {t("left").replace("{n}", String(stock))}
          </span>
        )}
        {product.audience && (
          <span
            className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm ${
              product.audience === "girls" ? "bg-rose-50 text-rose-700" : product.audience === "boys" ? "bg-sky-50 text-sky-700" : "bg-violet-50 text-violet-700"
            }`}
          >
            {product.audience === "girls" ? t("girls") : product.audience === "boys" ? t("boys") : t("girls") + " & " + t("boys")}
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
      <div className="flex flex-1 flex-col px-2 pb-2 pt-3 sm:px-2.5 sm:pb-2.5 sm:pt-3.5">
        {product.category && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">{product.category}</p>
        )}
        <h3 className="mt-1 truncate font-sans text-sm font-semibold text-slate-900 sm:text-[15px]">{product.name}</h3>

        {named.length > 0 && (
          <div className="mt-2 flex items-center gap-1.5" aria-label={t("colorsCount").replace("{n}", String(named.length))}>
            {named.slice(0, 5).map((v) => {
              const sw = swatchColor(v);
              const out = colorStock(v) === 0;
              return (
                <span
                  key={v.color}
                  title={`${v.color}${out ? ` · ${t("soldOutShort")}` : ""}`}
                  className={`relative overflow-hidden rounded-full ${v.image ? "h-5 w-5 ring-1 ring-line" : `h-3.5 w-3.5 ${isLightSwatch(sw) ? "ring-1 ring-inset ring-slate-300" : ""}`} ${out ? "opacity-35" : ""}`}
                  style={v.image ? undefined : { background: sw }}
                >
                  {v.image && <img src={v.image} alt={v.color} className="h-full w-full object-cover" loading="lazy" />}
                  {out && <span className="absolute left-1/2 top-1/2 h-6 w-px -translate-x-1/2 -translate-y-1/2 rotate-45 bg-slate-700" />}
                </span>
              );
            })}
            {named.length > 5 && <span className="text-[10px] font-semibold text-slate-400">+{named.length - 5}</span>}
          </div>
        )}

        <div className="mt-3 flex items-end justify-between gap-2">
          <p className="text-sm font-bold tracking-tight text-slate-900 sm:text-base">{formatPrice(product.price)}</p>
          {sizes.length > 0 && <p className="hidden truncate text-[11px] text-slate-400 sm:block">{sizes.slice(0, 4).join(" · ")}{sizes.length > 4 ? " …" : ""}</p>}
        </div>
      </div>
    </Link>
  );
}