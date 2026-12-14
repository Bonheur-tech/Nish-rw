import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { AppNotification, CustomOrder, Order, OrderItem } from "@/types";

export type OrderItemWithProduct = OrderItem & { product_name: string; product_image: string };
export type OrderWithItems = Order & { items: OrderItemWithProduct[] };

/** Every order with its items and product names/images. */
export function useOrders() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["orders"],
    queryFn: async () => {
      const [orders, items, products] = await Promise.all([
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("order_items").select("*"),
        supabase.from("products").select("id, name, images"),
      ]);
      if (orders.error) throw orders.error;
      const productById = new Map((products.data || []).map((p) => [p.id, p]));
      return ((orders.data || []) as Order[]).map((order) => ({
        ...order,
        items: ((items.data || []) as OrderItem[])
          .filter((i) => i.order_id === order.id)
          .map((i) => {
            const p = productById.get(i.product_id);
            return { ...i, product_name: p?.name || "Deleted product", product_image: p?.images?.[0] || "" };
          }),
      })) as OrderWithItems[];
    },
  });
  return { orders: data, isLoading };
}

export function useCustomOrders() {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ["custom_orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("custom_orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as CustomOrder[];
    },
  });
  return { orders: data, isLoading, error };
}

/** All notifications (orders, custom orders and contact messages), newest first. */
export function useNotificationsQuery() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => {
      const { data, error } = await supabase.from("notifications").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as AppNotification[];
    },
  });
  return { notifications: data, isLoading };
}
