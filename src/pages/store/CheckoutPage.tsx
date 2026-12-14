import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Banknote, ShoppingBag, User, Phone, MapPin, CheckCircle2, Copy, Hash, Smartphone, Wallet } from "lucide-react";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import { stockOf } from "@/lib/variants";
import type { CartItem, Product } from "@/types";

const inputClass = "field py-3";
const labelClass = "mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700";

export function CheckoutPage() {
  const { items, totalPrice, clearCart, updateQuantity } = useCartStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const { payment } = useStoreSettings();
  const canPayNow = !!(payment.phone || payment.code);
  /** Set once the order is saved: the form is replaced by the payment details. */
  const [placed, setPlaced] = useState<{ ref: string; total: number; items: CartItem[] } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Your cart is empty");

    setLoading(true);

    try {
      // 0. Check the latest stock of each exact colour + size, so nobody buys something that just sold out.
      const ids = [...new Set(items.filter((i) => i.id.length > 10).map((i) => i.id))];
      if (ids.length) {
        const { data: fresh } = await supabase.from("products").select("*").in("id", ids);
        if (fresh) {
          for (const item of items) {
            const p = (fresh as Product[]).find((x) => x.id === item.id);
            if (!p) continue;
            const left = stockOf(p, item.selectedColor, item.selectedSize);
            if (left < item.quantity) {
              const what = [item.name, item.selectedColor, item.selectedSize].filter(Boolean).join(" · ");
              if (left > 0) updateQuantity(item.id, item.selectedSize, item.selectedColor, left);
              toast.error(left === 0 ? `${what} just sold out. Please remove it or choose another colour/size.` : `Only ${left} left of ${what}. We updated your cart, please check and order again.`, { duration: 8000 });
              setLoading(false);
              return;
            }
          }
        }
      }

      // 1. Create the order. The id is made here so we never need to read the order back:
      //    shoppers are allowed to create orders but not to read them (customer privacy).
      const orderId = crypto.randomUUID();
      const { error: orderError } = await supabase.from("orders").insert([
        {
          id: orderId,
          customer_name: form.name,
          phone: form.phone,
          address: form.address,
          payment_method: canPayNow ? "Mobile Money" : "Pay on Delivery",
          total_amount: totalPrice(),
          status: "pending",
        },
      ]);

      if (orderError) throw orderError;

      // 2. Create Order Items (skip old mock items with short ids)
      const orderItems = items
        .filter((item) => item.id.length > 10)
        .map((item) => ({
          order_id: orderId,
          product_id: item.id,
          quantity: item.quantity,
          price: item.price,
          size: item.selectedSize,
          color: item.selectedColor,
        }));

      if (orderItems.length > 0) {
        const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
        if (itemsError) throw itemsError;
      }

      // 3. Notify admin
      await supabase.from("notifications").insert([
        {
          title: "New Order Received",
          message: `${form.name} placed an order for ${totalPrice().toLocaleString()} RWF.`,
          type: "order",
        },
      ]);

      toast.success("Order placed successfully!");
      if (canPayNow) {
        // Keep what was ordered on screen while the customer pays.
        setPlaced({ ref: orderId.slice(0, 8).toUpperCase(), total: totalPrice(), items: [...items] });
        clearCart();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        clearCart();
        navigate("/");
      }
    } catch (err: any) {
      toast.error("Failed to place order: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const summaryItems = placed?.items ?? items;
  const summaryTotal = placed?.total ?? totalPrice();

  if (items.length === 0 && !placed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-muted/20 px-4 pt-24 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-card text-slate-400 shadow-sm">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <p className="font-medium text-slate-800">Your cart is empty</p>
        <Link to="/shop" className="mt-2 text-sm font-semibold text-slate-900 underline underline-offset-4">
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20 px-4 pb-12 pt-24 md:px-8">
      <div className="mx-auto max-w-5xl">
        <h1 className="mb-8 font-serif text-3xl">Checkout</h1>

        <div className="grid gap-8 md:grid-cols-5">
          {placed ? (
            <PaymentCard placed={placed} payment={payment} customerPhone={form.phone} onDone={() => navigate("/")} />
          ) : (
          /* Form */
          <div className="rounded-2xl border border-line/80 bg-card p-6 shadow-sm md:col-span-3 md:p-8">
            <h2 className="mb-1 font-semibold tracking-tight text-slate-900">Delivery details</h2>
            <p className="mb-6 text-sm text-slate-500">Tell us where to bring your order.</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass}>
                  <User className="h-4 w-4 text-slate-400" /> Full Name
                </label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={inputClass}
                  placeholder="Your full name"
                />
              </div>
              <div>
                <label className={labelClass}>
                  <Phone className="h-4 w-4 text-slate-400" /> Phone Number
                </label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className={inputClass}
                  placeholder="+250 7XX XXX XXX"
                />
              </div>
              <div>
                <label className={labelClass}>
                  <MapPin className="h-4 w-4 text-slate-400" /> Delivery Address
                </label>
                <textarea
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className={inputClass}
                  rows={3}
                  placeholder="Neighbourhood, street, landmark..."
                />
              </div>

              <div className="flex gap-3 rounded-xl bg-accent/10 p-4 text-sm text-slate-800 ring-1 ring-accent/25">
                {canPayNow ? <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-accent-dark" /> : <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-accent-dark" />}
                {canPayNow ? (
                  <p>
                    <strong>Pay with Mobile Money.</strong> After you place your order, we'll show you the number and code to pay.
                  </p>
                ) : (
                  <p>
                    <strong>Pay on delivery.</strong> No online payment is needed. You pay when your order arrives.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? "Placing Order..." : `Place Order · ${formatPrice(totalPrice())}`}
              </button>
            </form>
          </div>
          )}

          {/* Summary */}
          <div className="h-fit rounded-2xl border border-line/80 bg-card p-6 shadow-sm md:sticky md:top-28 md:col-span-2">
            <h2 className="mb-4 font-semibold tracking-tight text-slate-900">Order Summary</h2>
            <div className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
              {summaryItems.map((item) => (
                <div key={`${item.id}-${item.selectedSize}-${item.selectedColor}`} className="flex gap-3">
                  <div className="relative shrink-0">
                    <img src={item.images[0]} alt={item.name} className="h-20 w-16 rounded-lg object-cover" />
                    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="truncate font-medium text-slate-900">{item.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.selectedSize} / {item.selectedColor}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{formatPrice(item.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="mt-5 space-y-2 border-t border-line-soft pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPrice(summaryTotal)}</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-medium">Total</span>
                <span className="text-xl font-bold tracking-tight">{formatPrice(summaryTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

type Payment = ReturnType<typeof useStoreSettings>["payment"];

/** Shown in place of the delivery form once the order is placed: how to pay for it. */
function PaymentCard({
  placed,
  payment,
  customerPhone,
  onDone,
}: {
  placed: { ref: string; total: number };
  payment: Payment;
  customerPhone: string;
  onDone: () => void;
}) {
  const amount = Math.round(placed.total);
  const digits = payment.phone.replace(/\D/g, "");
  const copy = (text: string, what: string) => navigator.clipboard.writeText(text).then(() => toast.success(`${what} copied`));

  return (
    <div className="animate-pop-in rounded-2xl border border-line/80 bg-card p-6 shadow-sm md:col-span-3 md:p-8">
      <div className="mb-6 flex items-start gap-3">
        <CheckCircle2 className="h-9 w-9 shrink-0 text-emerald-500" />
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">Order placed! Now complete your payment</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Order <span className="font-semibold text-slate-800">#{placed.ref}</span>
          </p>
        </div>
      </div>

      <div className="mb-5 flex items-center justify-between rounded-2xl bg-navy px-5 py-4 text-white">
        <span className="text-sm text-slate-300">Amount to pay</span>
        <span className="text-2xl font-bold tracking-tight text-accent">{formatPrice(placed.total)}</span>
      </div>

      <div className="space-y-3">
        {payment.phone && (
          <PayOption
            icon={Smartphone}
            title="Send to this phone number"
            value={payment.phone}
            name={payment.phoneName}
            onCopy={() => copy(payment.phone, "Number")}
            dial={digits ? `*182*1*1*${digits}*${amount}#` : null}
          />
        )}
        {payment.phone && payment.code && <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-400">or</p>}
        {payment.code && (
          <PayOption
            icon={Hash}
            title="Pay with this code"
            value={payment.code}
            name={payment.codeName}
            onCopy={() => copy(payment.code, "Code")}
            dial={`*182*8*1*${payment.code.replace(/\s/g, "")}*${amount}#`}
          />
        )}
      </div>

      <p className="mt-5 rounded-xl bg-sand p-4 text-sm leading-relaxed text-slate-600">
        Pay exactly <strong>{formatPrice(placed.total)}</strong> and check that the name shown matches before you confirm. If asked for a reference, use <strong>#{placed.ref}</strong>. We'll call you on{" "}
        <strong>{customerPhone}</strong> once your payment is received.
      </p>

      <button type="button" onClick={onDone} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:bg-slate-800">
        I've paid · Back to the shop
      </button>
    </div>
  );
}

function PayOption({
  icon: Icon,
  title,
  value,
  name,
  onCopy,
  dial,
}: {
  icon: React.ElementType;
  title: string;
  value: string;
  name: string;
  onCopy: () => void;
  dial: string | null;
}) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
        <Icon className="h-4 w-4 text-accent-dark" /> {title}
      </p>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="break-all font-mono text-2xl font-bold tracking-wide text-slate-900">{value}</p>
          {name && (
            <p className="mt-0.5 text-sm text-slate-600">
              Name: <span className="font-semibold text-slate-900">{name}</span>
            </p>
          )}
        </div>
        <button type="button" onClick={onCopy} className="btn-secondary shrink-0 !px-3" aria-label={`Copy ${title}`}>
          <Copy className="h-4 w-4" /> Copy
        </button>
      </div>
      {dial && (
        <a href={`tel:${encodeURIComponent(dial)}`} className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-accent/10 px-3 py-2 text-sm font-semibold text-accent-dark ring-1 ring-accent/25 transition-colors hover:bg-accent/20 md:hidden">
          <span>Tap to dial</span>
          <span className="font-mono">{dial}</span>
        </a>
      )}
    </div>
  );
}
