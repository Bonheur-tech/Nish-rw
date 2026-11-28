import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Banknote, ShoppingBag, User, Phone, MapPin } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { supabase } from "@/lib/supabase";

const inputClass =
  "w-full rounded-xl border border-[#E4DED5] bg-[#FAF8F5] px-3.5 py-3 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-slate-400 focus:ring-4 focus:ring-slate-900/5";
const labelClass = "mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700";

export function CheckoutPage() {
  const { items, totalPrice, clearCart } = useCartStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({ name: "", phone: "", address: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return toast.error("Your cart is empty");

    setLoading(true);

    try {
      // 1. Create Order
      const { data: orderData, error: orderError } = await supabase
        .from("orders")
        .insert([
          {
            customer_name: form.name,
            phone: form.phone,
            address: form.address,
            payment_method: "Pay on Delivery",
            total_amount: totalPrice(),
            status: "pending",
          },
        ])
        .select()
        .single();

      if (orderError) throw orderError;

      // 2. Create Order Items (skip old mock items with short ids)
      const orderItems = items
        .filter((item) => item.id.length > 10)
        .map((item) => ({
          order_id: orderData.id,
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
      clearCart();
      navigate("/");
    } catch (err: any) {
      toast.error("Failed to place order: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-muted/20 px-4 pt-24 text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FAF8F5] text-slate-400 shadow-sm">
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
          {/* Form */}
          <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm md:col-span-3 md:p-8">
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

              <div className="flex gap-3 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
                <Banknote className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                <p>
                  <strong>Pay on delivery.</strong> No online payment is needed. You pay when your order arrives.
                </p>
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

          {/* Summary */}
          <div className="h-fit rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm md:sticky md:top-28 md:col-span-2">
            <h2 className="mb-4 font-semibold tracking-tight text-slate-900">Order Summary</h2>
            <div className="max-h-[320px] space-y-4 overflow-y-auto pr-1">
              {items.map((item) => (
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
            <div className="mt-5 space-y-2 border-t border-[#ECE7DF] pt-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatPrice(totalPrice())}</span>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-medium">Total</span>
                <span className="text-xl font-bold tracking-tight">{formatPrice(totalPrice())}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}