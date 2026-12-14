import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem, Product } from "@/types";
import { stockOf } from "@/lib/variants";

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  addItem: (product: Product, size: string, color: string, quantity?: number) => void;
  removeItem: (id: string, size: string, color: string) => void;
  updateQuantity: (id: string, size: string, color: string, quantity: number) => void;
  updateItemVariant: (id: string, oldSize: string, oldColor: string, newSize: string, newColor: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  totalItems: () => number;
  totalPrice: () => number;
}

// Never let a quantity go above the stock of that exact colour + size (when it is known).
const cap = (qty: number, item: Product, size: string, color: string) => {
  const stock = stockOf(item, color, size);
  return stock > 0 ? Math.min(qty, stock) : qty;
};

const same = (i: CartItem, id: string, size: string, color: string) =>
  i.id === id && i.selectedSize === size && i.selectedColor === color;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product, size, color, quantity = 1) => {
        set((state) => {
          const existing = state.items.find((i) => same(i, product.id, size, color));
          if (existing) {
            return {
              items: state.items.map((i) =>
                i === existing ? { ...i, quantity: cap(i.quantity + quantity, i, size, color) } : i
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { ...product, quantity: cap(quantity, product, size, color), selectedSize: size, selectedColor: color },
            ],
          };
        });
      },

      removeItem: (id, size, color) =>
        set((state) => ({ items: state.items.filter((i) => !same(i, id, size, color)) })),

      updateQuantity: (id, size, color, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id, size, color);
          return;
        }
        set((state) => ({
          items: state.items.map((i) => (same(i, id, size, color) ? { ...i, quantity: cap(quantity, i, size, color) } : i)),
        }));
      },

      updateItemVariant: (id, oldSize, oldColor, newSize, newColor) => {
        set((state) => {
          const current = state.items.find((i) => same(i, id, oldSize, oldColor));
          if (!current) return state;

          const target = state.items.find((i) => same(i, id, newSize, newColor));

          // New variant already in the cart: merge quantities into it
          if (target && target !== current) {
            return {
              items: state.items
                .filter((i) => i !== current)
                .map((i) => (i === target ? { ...i, quantity: cap(i.quantity + current.quantity, i, newSize, newColor) } : i)),
            };
          }

          // Otherwise just swap the variant
          return {
            items: state.items.map((i) =>
              i === current ? { ...i, selectedSize: newSize, selectedColor: newColor, quantity: cap(i.quantity, i, newSize, newColor) } : i
            ),
          };
        });
      },

      clearCart: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
      totalPrice: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }),
    {
      name: "nish-rw-cart",
      version: 1,
      // Only save the items. The drawer should not reopen after a refresh.
      partialize: (state) => ({ items: state.items }),
    }
  )
);