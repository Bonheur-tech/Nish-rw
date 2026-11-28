import { useCartStore } from "@/store/cart-store";
import { formatPrice } from "@/lib/utils";
import { X, Minus, Plus, Trash2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, totalPrice, updateItemVariant } = useCartStore();
  
  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50" onClick={closeCart} aria-hidden="true" />
      <aside className="fixed right-0 top-0 h-full w-full max-w-md bg-background z-50 flex flex-col shadow-xl">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="font-serif text-lg">Cart ({items.length})</h2>
          <button onClick={closeCart} aria-label="Close cart"><X className="w-5 h-5" /></button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {items.length === 0 ? (
            <p className="text-center text-muted-foreground mt-10">Your cart is empty.</p>
          ) : items.map((item) => (
            <div key={`${item.id}-${item.selectedSize}-${item.selectedColor}`} className="flex gap-3 border-b border-[#ECE7DF] pb-4">
              <img src={item.images[0]} alt={item.name} className="w-20 h-24 object-cover rounded" loading="lazy" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{item.name}</p>
                
                {/* Editable Variants */}
                <div className="flex gap-2 mt-1">
                  <select 
                    value={item.selectedSize} 
                    onChange={(e) => updateItemVariant(item.id, item.selectedSize, item.selectedColor, e.target.value, item.selectedColor)}
                    className="text-xs border rounded p-1 bg-[#FAF8F5] outline-none"
                  >
                    {item.sizes.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <select 
                    value={item.selectedColor} 
                    onChange={(e) => updateItemVariant(item.id, item.selectedSize, item.selectedColor, item.selectedSize, e.target.value)}
                    className="text-xs border rounded p-1 bg-[#FAF8F5] outline-none"
                  >
                    {item.colors.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <p className="text-sm mt-2 font-medium">{formatPrice(item.price)}</p>
                <div className="flex items-center gap-2 mt-2">
                  <button onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity - 1)} className="p-0.5 border rounded" aria-label="Decrease quantity"><Minus className="w-3 h-3" /></button>
                  <span className="text-sm w-6 text-center">{item.quantity}</span>
                  <button onClick={() => updateQuantity(item.id, item.selectedSize, item.selectedColor, item.quantity + 1)} className="p-0.5 border rounded" aria-label="Increase quantity"><Plus className="w-3 h-3" /></button>
                  <button onClick={() => removeItem(item.id, item.selectedSize, item.selectedColor)} className="ml-auto text-muted-foreground hover:text-red-500" aria-label="Remove item"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {items.length > 0 && (
          <div className="border-t p-4 space-y-3">
            <div className="flex justify-between font-medium"><span>Subtotal</span><span>{formatPrice(totalPrice())}</span></div>
            <p className="text-xs text-muted-foreground">Free delivery in Kigali over 50,000 RWF</p>
            <Link to="/checkout" onClick={closeCart}><Button className="w-full bg-accent hover:opacity-90 text-white">Checkout</Button></Link>
          </div>
        )}
      </aside>
    </>
  );
}