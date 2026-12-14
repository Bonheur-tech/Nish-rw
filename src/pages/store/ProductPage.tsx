import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useProduct } from "@/hooks/useProducts";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { Minus, Plus, Truck, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { LOW_STOCK, NO_OPTION, allSizes, audienceLabel, colorStock, isLightSwatch, sortSizes, stockOf, swatchColor, totalStock, variantsOf } from "@/lib/variants";
import { useLanguage } from "@/contexts/LanguageContext";

const FALLBACK = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400";

export function ProductPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const { product: rawProduct, related, loading } = useProduct(id);
  const product = rawProduct
    ? { ...rawProduct, images: rawProduct.images?.length ? rawProduct.images : [FALLBACK] }
    : null;

  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [imageFromColor, setImageFromColor] = useState(false);

  // Reset choices when moving to another product.
  useEffect(() => {
    setSize(null);
    setColor(null);
    setQty(1);
    setActiveImage(0);
    setImageFromColor(false);
  }, [id]);

  if (loading)
    return (
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-24 md:px-8">
        <div className="skeleton mb-8 h-4 w-48" />
        <div className="grid gap-8 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-14">
          <div className="skeleton mx-auto aspect-[4/5] w-full max-w-sm rounded-3xl md:max-w-none" />
          <div className="space-y-4 py-6">
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-9 w-3/4" />
            <div className="skeleton h-7 w-32" />
            <div className="skeleton h-20 w-full" />
            <div className="skeleton h-11 w-2/3" />
            <div className="skeleton h-14 w-full" />
          </div>
        </div>
      </div>
    );

  if (!product)
    return (
      <div className="mx-auto max-w-7xl px-4 py-32 pt-32 text-center">
        <h1 className="mb-4 text-2xl">{t("productNotFound")}</h1>
        <Link to="/shop" className="btn-primary rounded-full px-6">
          {t("backToShop")}
        </Link>
      </div>
    );

  const fill = (text: string, n: number) => text.replace("{n}", String(n));
  const variants = variantsOf(product);
  const showColors = variants.length > 1 || variants[0]?.color !== NO_OPTION;
  const sizes = allSizes(product);
  const showSizes = sizes.length > 1 || sizes[0] !== NO_OPTION;
  const soldOut = totalStock(product) === 0;

  // Like big shops: start on the first colour that is in stock; keep the size only if it exists in that colour.
  const activeColor = color ?? variants.find((v) => colorStock(v) > 0)?.color ?? variants[0]?.color ?? NO_OPTION;
  const activeVariant = variants.find((v) => v.color === activeColor);
  const sizesInColor = activeVariant ? sortSizes(activeVariant.sizes.map((x) => x.size)) : sizes;
  const inStockSizes = sizesInColor.filter((x) => stockOf(product, activeColor, x) > 0);
  const activeSize = size && stockOf(product, activeColor, size) > 0 ? size : !showSizes || inStockSizes.length === 1 ? (inStockSizes[0] ?? null) : null;
  const unitStock = activeSize !== null ? stockOf(product, activeColor, activeSize) : null;
  const sizeLostInColor = size !== null && activeSize !== size; // picked size is sold out in the new colour
  const mainImage = activeVariant?.image && !product.images.includes(activeVariant.image) && imageFromColor ? activeVariant.image : product.images[activeImage] || product.images[0];
  const audience = audienceLabel(product.audience);

  const pickColor = (c: string) => {
    setColor(c);
    const v = variants.find((x) => x.color === c);
    if (v?.image) {
      const i = product.images.indexOf(v.image);
      if (i >= 0) setActiveImage(i);
      setImageFromColor(i < 0);
    }
    setQty(1);
  };

  const validate = () => {
    if (soldOut) return false;
    if (showColors && activeVariant && colorStock(activeVariant) === 0) {
      toast.error(t("colorSoldOut"));
      return false;
    }
    if (activeSize === null) {
      toast.error(t("pickSize"));
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    return true;
  };

  const handleAdd = () => {
    if (!validate()) return;
    addItem(product, activeSize!, activeColor, qty);
    toast.success(`${product.name} ${t("addedToCart")}`);
    openCart();
  };

  const handleOrderNow = () => {
    if (!validate()) return;
    addItem(product, activeSize!, activeColor, qty);
    navigate("/checkout");
  };

  const audienceTone =
    product.audience === "girls" ? "bg-rose-50 text-rose-700 ring-rose-200" : product.audience === "boys" ? "bg-sky-50 text-sky-700 ring-sky-200" : "bg-violet-50 text-violet-700 ring-violet-200";
  return (
    <div className="bg-background pb-28 pt-24 md:pb-16">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <nav className="mb-6 flex min-w-0 items-center gap-2 text-sm text-slate-500 md:mb-8">
          <Link to="/" className="transition-colors hover:text-slate-900">{t("home")}</Link>
          <span>/</span>
          <Link to="/shop" className="transition-colors hover:text-slate-900">{t("shop")}</Link>
          <span>/</span>
          <span className="min-w-0 truncate font-medium text-slate-900">{product.name}</span>
        </nav>

        <div className="grid gap-8 md:grid-cols-[minmax(0,380px)_minmax(0,1fr)] md:gap-10 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)] lg:gap-14">
          {/* Gallery: kept compact, and stays in view while the details scroll */}
          <div className="mx-auto w-full max-w-sm md:sticky md:top-28 md:max-w-none md:self-start">
            <div className="group relative aspect-[4/5] max-h-[70vh] overflow-hidden rounded-3xl bg-sand-strong">
              <img
                src={mainImage}
                alt={product.name}
                fetchPriority="high"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {soldOut && (
                <span className="absolute left-4 top-4 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                  Sold out
                </span>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                {product.images.map((img: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => {
                      setActiveImage(i);
                      setImageFromColor(false);
                    }}
                    aria-label={`View image ${i + 1}`}
                    className={`h-20 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      activeImage === i && !imageFromColor ? "border-slate-900" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col justify-center">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              {product.category && <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">{product.category}</p>}
              {audience && (
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1 ${audienceTone}`}>
                  {product.audience === "girls" ? t("forGirls") : product.audience === "boys" ? t("forBoys") : t("forBoth")}
                </span>
              )}
            </div>
            <h1 className="mb-2 font-sans text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">{product.name}</h1>
            <p className="mb-6 text-2xl font-semibold text-slate-900">{formatPrice(product.price)}</p>
            {product.description && <p className="mb-8 leading-relaxed text-slate-600">{product.description}</p>}

            {/* Colours */}
            {showColors && (
              <div className="mb-6">
                <div className="mb-3 flex items-baseline justify-between gap-3">
                  <p className="text-sm text-slate-500">
                    <span className="font-bold uppercase tracking-wider text-slate-900">{t("color")}:</span>{" "}
                    <span className="font-semibold capitalize text-slate-900">{activeColor}</span>
                    {activeVariant && colorStock(activeVariant) === 0 && <span className="ml-2 text-red-600">{t("soldOutShort")}</span>}
                  </p>
                  <span className="text-xs text-slate-400">{fill(t("colorsCount"), variants.length)}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {variants.map((v) => {
                    const out = colorStock(v) === 0;
                    const active = v.color === activeColor;
                    const sw = swatchColor(v);
                    return (
                      <button
                        key={v.color}
                        onClick={() => !out && pickColor(v.color)}
                        disabled={out}
                        title={out ? `${v.color}: ${t("soldOutShort")}` : v.color}
                        aria-label={`${v.color}${out ? ` (${t("soldOutShort")})` : ""}`}
                        aria-pressed={active}
                        className={`group/sw relative flex flex-col items-center gap-1.5 rounded-2xl p-1 transition-all ${
                          active ? "bg-card shadow-md ring-2 ring-navy" : out ? "cursor-not-allowed" : "hover:bg-card hover:ring-1 hover:ring-line"
                        }`}
                      >
                        <span className={`relative block overflow-hidden ${v.image ? "h-16 w-14 rounded-xl" : "h-11 w-11 rounded-full"} ${out ? "opacity-40 grayscale" : ""}`}>
                          {v.image ? (
                            <img src={v.image} alt="" className="h-full w-full object-cover" loading="lazy" />
                          ) : (
                            <span className={`block h-full w-full rounded-full ${isLightSwatch(sw) ? "ring-1 ring-inset ring-slate-300" : ""}`} style={{ background: sw }} />
                          )}
                          {out && <span className="absolute left-1/2 top-1/2 h-[140%] w-0.5 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-slate-500" />}
                        </span>
                        <span className={`max-w-16 truncate text-[11px] capitalize ${out ? "text-slate-400 line-through" : active ? "font-semibold text-slate-900" : "text-slate-600"}`}>{v.color}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sizes, for the chosen colour */}
            {showSizes && (
              <div id="size-picker" className="mb-6 scroll-mt-28">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm text-slate-500">
                    <span className="font-bold uppercase tracking-wider text-slate-900">{t("size")}:</span>{" "}
                    {activeSize ? <span className="font-semibold text-slate-900">{activeSize}</span> : <span>{t("pickSize")}</span>}
                  </p>
                  <button className="text-xs text-slate-500 underline underline-offset-4 hover:text-slate-900">{t("sizeGuide")}</button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {sizesInColor.map((x) => {
                    const n = stockOf(product, activeColor, x);
                    const out = n === 0;
                    const active = x === activeSize;
                    return (
                      <button
                        key={x}
                        onClick={() => {
                          if (out) return;
                          setSize(x);
                          setQty(1);
                        }}
                        disabled={out}
                        title={out ? `${x} ${t("sizeSoldOutIn")} ${activeColor}` : fill(t("available"), n)}
                        className={`relative min-w-14 rounded-xl border px-4 pb-2 pt-2.5 text-sm font-semibold transition-all ${
                          active
                            ? "border-navy bg-navy text-white shadow-md shadow-navy/20"
                            : out
                              ? "cursor-not-allowed border-dashed border-line bg-sand/60 text-slate-300 line-through"
                              : "border-line bg-card text-slate-800 hover:-translate-y-0.5 hover:border-navy"
                        }`}
                      >
                        {x}
                        {!out && n <= LOW_STOCK && (
                          <span className={`absolute -right-1.5 -top-2 rounded-full px-1.5 py-px text-[9px] font-bold ${active ? "bg-amber-400 text-navy" : "bg-amber-100 text-amber-800"}`}>
                            {fill(t("left"), n)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {sizeLostInColor && (
                  <p className="mt-2 text-xs text-amber-700">
                    {size} {t("sizeSoldOutIn")} <span className="capitalize">{activeColor}</span>. {t("pickSize")}.
                  </p>
                )}
              </div>
            )}

            <div className="mb-8">
              <span className="mb-3 block text-sm font-bold uppercase tracking-wider text-slate-900">{t("quantity")}</span>
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-full border border-line bg-card">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    aria-label="Decrease quantity"
                    className="rounded-l-full p-3 text-slate-500 transition-colors hover:bg-sand-strong hover:text-slate-900"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{qty}</span>
                  <button
                    onClick={() => setQty(unitStock ? Math.min(unitStock, qty + 1) : qty + 1)}
                    aria-label="Increase quantity"
                    className="rounded-r-full p-3 text-slate-500 transition-colors hover:bg-sand-strong hover:text-slate-900"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    soldOut || unitStock === 0
                      ? "bg-red-50 text-red-600"
                      : unitStock === null
                        ? "bg-sand-strong text-slate-600"
                        : unitStock <= LOW_STOCK
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {soldOut
                    ? t("outOfStock")
                    : unitStock === null
                      ? t("pickSize")
                      : unitStock <= LOW_STOCK
                        ? fill(t("onlyLeft"), unitStock)
                        : fill(t("available"), unitStock)}
                </span>
              </div>
            </div>

            <div className="mb-8 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={handleAdd}
                disabled={soldOut}
                className="flex-1 rounded-xl bg-slate-900 py-4 font-bold uppercase tracking-wider text-white shadow-lg shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("addToCart")}
              </button>
              <button
                onClick={handleOrderNow}
                disabled={soldOut}
                className="flex-1 rounded-xl border-2 border-slate-900 py-4 font-bold uppercase tracking-wider text-slate-900 transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-50"
              >
                ORDER NOW
              </button>
            </div>

            <div className="grid gap-3 rounded-2xl bg-sand p-4 text-sm text-slate-600 sm:grid-cols-2">
              <div className="flex items-center gap-2.5">
                <Truck className="h-5 w-5 shrink-0 text-slate-400" /> {t("deliveryKigali")}
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-slate-400" /> {t("payOnDelivery")}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile: keep price and add-to-cart in reach while scrolling */}
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-card/95 px-4 py-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-xl md:hidden">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-slate-500">
              {[showColors ? activeColor : "", activeSize ?? (showSizes ? t("pickSize") : "")].filter(Boolean).join(" · ") || product.name}
            </p>
            <p className="font-bold text-slate-900">{formatPrice(product.price)}</p>
          </div>
          <button onClick={handleAdd} disabled={soldOut} className="btn-primary rounded-full px-6 py-3">
            {soldOut ? t("outOfStock") : t("addToCart")}
          </button>
        </div>

        {related.length > 0 && (
          <section className="mt-16 border-t border-line pt-12 md:mt-24">
            <h2 className="mb-8 text-center font-serif text-3xl">{t("youMayLike")}</h2>
            <ProductGrid products={related} />
          </section>
        )}
      </div>
    </div>
  );
}