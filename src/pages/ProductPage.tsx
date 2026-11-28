import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { Minus, Plus, Truck, ShieldCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ProductCard } from "@/components/shop/ProductCard";
import { useLanguage } from "@/contexts/LanguageContext";

const FALLBACK = "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400";

export function ProductPage() {
  const { t } = useLanguage();
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState<any>(null);
  const [related, setRelated] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    async function fetchProduct() {
      if (!id) return;
      setLoading(true);
      setSize(null);
      setColor(null);
      setQty(1);
      setActiveImage(0);
      const { data } = await supabase.from("products").select("*").eq("id", id).single();
      if (data) {
        setProduct({ ...data, images: data.images && data.images.length > 0 ? data.images : [FALLBACK] });
        const { data: relatedData } = await supabase
          .from("products")
          .select("*")
          .eq("category", data.category)
          .neq("id", id)
          .limit(4);
        if (relatedData) setRelated(relatedData);
      } else {
        setProduct(null);
      }
      setLoading(false);
    }
    fetchProduct();
  }, [id]);

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center pt-24">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );

  if (!product)
    return (
      <div className="mx-auto max-w-7xl px-4 py-32 pt-32 text-center">
        <h1 className="mb-4 font-serif text-2xl">{t("productNotFound")}</h1>
        <Link to="/shop" className="text-accent underline">
          {t("backToShop")}
        </Link>
      </div>
    );

  const soldOut = product.stock === 0;

  const validate = () => {
    if (!size || !color) {
      toast.error(t("selectSizeColor"));
      return false;
    }
    return true;
  };

  const handleAdd = () => {
    if (!validate()) return;
    addItem(product, size!, color!, qty);
    toast.success(`${product.name} ${t("addedToCart")}`);
    openCart();
  };

  const handleOrderNow = () => {
    if (!validate()) return;
    addItem(product, size!, color!, qty);
    navigate("/checkout");
  };

  const optionBtn = (active: boolean) =>
    `rounded-xl border px-5 py-2.5 text-sm font-medium transition-all ${
      active
        ? "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-900/15"
        : "border-[#E4DED5] bg-[#FAF8F5] text-slate-700 hover:border-slate-900"
    }`;

  return (
    <div className="bg-background pb-16 pt-24">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <nav className="mb-8 flex items-center gap-2 text-sm text-slate-500">
          <Link to="/" className="transition-colors hover:text-slate-900">{t("welcome")}</Link>
          <span>/</span>
          <Link to="/shop" className="transition-colors hover:text-slate-900">{t("shop")}</Link>
          <span>/</span>
          <span className="truncate font-medium text-slate-900">{product.name}</span>
        </nav>

        <div className="grid gap-10 md:grid-cols-2 lg:gap-16">
          {/* Gallery */}
          <div>
            <div className="group relative aspect-[4/5] overflow-hidden rounded-3xl bg-[#E9E4DC]">
              <img
                src={product.images[activeImage]}
                alt={product.name}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {soldOut && (
                <span className="absolute left-4 top-4 rounded-full bg-slate-900/90 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-white">
                  Sold out
                </span>
              )}
            </div>
            {product.images.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {product.images.map((img: string, i: number) => (
                  <button
                    key={i}
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1}`}
                    className={`h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      activeImage === i ? "border-slate-900" : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col justify-center">
            {product.category && (
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-400">{product.category}</p>
            )}
            <h1 className="mb-2 font-serif text-3xl text-slate-900 md:text-4xl">{product.name}</h1>
            <p className="mb-6 text-2xl font-semibold text-slate-900">{formatPrice(product.price)}</p>
            {product.description && <p className="mb-8 leading-relaxed text-slate-600">{product.description}</p>}

            <div className="mb-6">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-bold uppercase tracking-wider text-slate-900">{t("size")}</span>
                <button className="text-xs text-slate-500 underline underline-offset-4 hover:text-slate-900">
                  {t("sizeGuide")}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes?.map((s: string) => (
                  <button key={s} onClick={() => setSize(s)} className={optionBtn(size === s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6">
              <span className="mb-3 block text-sm font-bold uppercase tracking-wider text-slate-900">{t("color")}</span>
              <div className="flex flex-wrap gap-2">
                {product.colors?.map((c: string) => (
                  <button key={c} onClick={() => setColor(c)} className={optionBtn(color === c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-8">
              <span className="mb-3 block text-sm font-bold uppercase tracking-wider text-slate-900">{t("quantity")}</span>
              <div className="flex items-center gap-4">
                <div className="flex items-center rounded-full border border-[#E4DED5] bg-[#FAF8F5]">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    aria-label="Decrease quantity"
                    className="rounded-l-full p-3 text-slate-500 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-8 text-center font-medium">{qty}</span>
                  <button
                    onClick={() => setQty(product.stock > 0 ? Math.min(product.stock, qty + 1) : qty + 1)}
                    aria-label="Increase quantity"
                    className="rounded-r-full p-3 text-slate-500 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    soldOut ? "bg-red-50 text-red-600" : "bg-emerald-50 text-emerald-700"
                  }`}
                >
                  {soldOut ? t("outOfStock") : `${t("inStock")} (${product.stock})`}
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
                className="flex-1 rounded-xl border-2 border-slate-900 py-4 font-bold uppercase tracking-wider text-slate-900 transition-colors hover:bg-[#F4F1EC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ORDER NOW
              </button>
            </div>

            <div className="grid gap-3 rounded-2xl bg-[#F4F1EC] p-4 text-sm text-slate-600 sm:grid-cols-2">
              <div className="flex items-center gap-2.5">
                <Truck className="h-5 w-5 shrink-0 text-slate-400" /> Free delivery in Kigali over 50,000 RWF
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-slate-400" /> Pay on delivery
              </div>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-24 border-t border-[#E4DED5] pt-12">
            <h2 className="mb-8 text-center font-serif text-3xl">{t("youMayLike")}</h2>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}