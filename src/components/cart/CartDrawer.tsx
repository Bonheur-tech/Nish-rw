import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatPrice } from "@/lib/utils";
import { useProducts } from "@/hooks/useProducts";
import { LOW_STOCK, colorStock, sortSizes, stockOf, variantsOf } from "@/lib/variants";

const selectClass =
  "rounded-lg border border-line bg-card px-2 py-1 text-xs text-slate-700 outline-none transition-colors hover:border-slate-300 focus:border-accent";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, totalPrice, totalItems, updateItemVariant } = useCartStore();
  const { t } = useLanguage();
  const { products } = useProducts();

  // Escape closes; lock page scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeCart();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[80]">
      <div className="overlay" onClick={closeCart} aria-hidden="true" />
      <aside
        role="dialog"
        aria-label={t("cart")}
        className="absolute right-0 top-0 flex h-full w-full max-w-md animate-slide-in-right flex-col bg-background shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line bg-card px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg leading-tight">{t("cart")}</h2>
              <p className="text-xs text-slate-500">
                {totalItems()} {totalItems() === 1 ? "item" : "items"}
              </p>
            </div>
          </div>
          <button onClick={closeCart} className="icon-btn" aria-label="Close cart">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-card text-slate-400 shadow-sm ring-1 ring-line">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <p className="font-medium text-slate-800">{t("emptyCart")}</p>
              <p className="mt-1 text-sm text-slate-500">{t("emptyCartSub")}</p>
              <Link to="/shop" onClick={closeCart} className="btn-primary mt-6 rounded-full px-6">
                {t("continueShopping")}
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={`${item.id}-${item.selectedSize}-${item.selectedColor}`} className="card flex gap-3 p-3">
                <Link to={`/product/${item.id}`} onClick={closeCart} className="shrink-0">
                  <img src={item.images[0]} alt={item.name} loading="lazy" className="h-24 w-20 rounded-xl object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900">{item.name}</p>
                    <button
                      onClick={() => removeItem(item.id, item.selectedSize, item.selectedColor)}
                      className="-mr-1 -mt-1 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {(() => {
                    // Use live stock (it can change while the item sits in the cart).
                    const live = { ...item, ...(products.find((p) => p.id === item.id) || {}) };
                    const variants = variantsOf(live);
                    const current = variants.find((v) => v.color === item.selectedColor);
                    const sizeList = current ? sortSizes(current.sizes.map((x) => x.size)) : [];
                    const left = stockOf(live, item.selectedColor, item.selectedSize);
                    const changeColor = (c: string) => {
                      const v = variants.find((x) => x.color === c);
                      const keep = stockOf(live, c, item.selectedSize) > 0;
                      const next = keep ? item.selectedSize : (v?.sizes.find((x) => x.stock > 0)?.size ?? item.selectedSize);
                      updateItemVariant(item.id, item.selectedSize, item.selectedColor, next, c);
                    };
                    return (
                      <>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {sizeList.length > 0 && sizeList[0] !== "" && (
                            <select
                              value={item.selectedSize}
                              onChange={(e) => updateItemVariant(item.id, item.selectedSize, item.selectedColor, e.target.value, item.selectedColor)}
                              className={selectClass}
                              aria-label="Size"
                            >
                              {sizeList.map((x) => {
                                const out = stockOf(live, item.selectedColor, x) === 0;
                                return (
                                  <option key={x} value={x} disabled={out && x !== item.selectedSize}>
                                    {x}
                                    {out ? ` (${t("soldOutShort")})` : ""}
                                  </option>
                                );
                              })}
                            </select>
                          )}
                          {variants.length > 0 && variants[0].color !== "" && (
                            <select value={item.selectedColor} onChange={(e) => changeColor(e.target.value)} className={selectClass} aria-label="Color">
                              {variants.map((v) => {
                                const out = colorStock(v) === 0;
                                return (
                                  <option key={v.color} value={v.color} disabled={out && v.color !== item.selectedColor}>
                                    {v.color}
                                    {out ? ` (${t("soldOutShort")})` : ""}
                                  </option>
                                );
                              })}
                            </select>
                          )}
                        </div>
                        {left === 0 ? (
                          <p className="mt-1 text-[11px] font-semibold text-red-600">{t("soldOutShort")}: {t("chooseOptions").toLowerCase()}</p>
                        ) : left <= LOW_STOCK ? (
                          <p className="mt-1 text-[11px] font-semibold text-amber-700">{t("left").replace("{n}", String(left))}</p>
                        ) : null}
                      </>
                    );
                  })()}

                  <div className="mt-auto flex items-center justify-between pt-2">
                    <div className="flex items-center rounded-full border border-line bg-card">
                      <button
                        onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity - 1)}
                        className="rounded-l-full p-1.5 text-slate-500 transition-colors hover:bg-sand-strong hover:text-slate-900"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity + 1)}
                        className="rounded-r-full p-1.5 text-slate-500 transition-colors hover:bg-sand-strong hover:text-slate-900"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-sm font-bold text-slate-900">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="space-y-3 border-t border-line bg-card p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-slate-500">{t("subtotal")}</span>
              <span className="text-xl font-bold tracking-tight text-slate-900">{formatPrice(totalPrice())}</span>
            </div>
            <p className="flex items-center gap-2 text-xs text-slate-500">
              <Truck className="h-4 w-4 shrink-0 text-accent" /> {t("deliveryNote")}
            </p>
            <Link to="/checkout" onClick={closeCart} className="btn-primary w-full rounded-full py-3.5 text-base">
              {t("checkout")}
            </Link>
            <button onClick={closeCart} className="w-full text-center text-sm font-medium text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline">
              {t("continueShopping")}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
