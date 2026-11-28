import { Link } from "react-router-dom";
import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Minus, Plus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";

export function CartPage() {
  const { items, updateQuantity, removeItem, totalPrice } = useCartStore();

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-24">
      <div className="mb-8 flex items-end justify-between">
        <div>
          <h1 className="font-serif text-2xl md:text-3xl">Your Cart</h1>
          <p className="mt-1 text-sm text-slate-500">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        <Link
          to="/shop"
          className="group inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Continue shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-[#E4DED5] bg-[#F4F1EC]/50 py-20 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#FAF8F5] text-slate-400 shadow-sm">
            <ShoppingBag className="h-7 w-7" />
          </div>
          <p className="font-medium text-slate-800">Your cart is empty</p>
          <p className="mb-6 mt-1 text-sm text-slate-500">Add something you love to get started.</p>
          <Link to="/shop">
            <Button className="rounded-full bg-slate-900 px-8 text-white hover:bg-slate-800">Start shopping</Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3 md:col-span-2">
            {items.map((item) => (
              <div
                key={`${item.id}-${item.selectedSize}-${item.selectedColor}`}
                className="flex gap-4 rounded-2xl border border-[#ECE7DF] bg-[#FAF8F5] p-4 shadow-sm"
              >
                <img src={item.images[0]} alt={item.name} className="h-32 w-24 shrink-0 rounded-xl object-cover" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900">{item.name}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-[#E9E4DC] px-2 py-0.5 text-xs text-slate-600">
                          Size: {item.selectedSize}
                        </span>
                        <span className="rounded-md bg-[#E9E4DC] px-2 py-0.5 text-xs text-slate-600">
                          {item.selectedColor}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeItem(item.id, item.selectedSize, item.selectedColor)}
                      aria-label="Remove"
                      className="shrink-0 rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="inline-flex items-center rounded-full border border-[#E4DED5]">
                      <button
                        onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity - 1)}
                        aria-label="Decrease"
                        className="rounded-l-full p-2 text-slate-600 transition-colors hover:bg-[#E9E4DC]"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity + 1)}
                        aria-label="Increase"
                        className="rounded-r-full p-2 text-slate-600 transition-colors hover:bg-[#E9E4DC]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="font-semibold text-slate-900">{formatPrice(item.price * item.quantity)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="h-fit rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm md:sticky md:top-28">
            <h2 className="mb-5 font-serif text-lg">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium text-slate-900">{formatPrice(totalPrice())}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span>Calculated at checkout</span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#ECE7DF] pt-4">
              <span className="font-medium">Total</span>
              <span className="text-xl font-bold tracking-tight">{formatPrice(totalPrice())}</span>
            </div>
            <Link to="/checkout" className="block">
              <Button className="mt-5 h-12 w-full rounded-xl bg-accent text-base font-semibold text-white shadow-md hover:opacity-90">
                Checkout
              </Button>
            </Link>
            <p className="mt-3 text-center text-xs text-slate-400">Pay on delivery. No online payment needed.</p>
          </div>
        </div>
      )}
    </div>
  );
}