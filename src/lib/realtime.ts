import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

/**
 * Which cached queries depend on which database table.
 * When a row changes in Supabase, every query listed for that table is refetched,
 * so all open pages update without a browser refresh.
 */
export const TABLE_QUERY_KEYS: Record<string, string[][]> = {
  products: [["products"], ["orders"]],
  categories: [["categories"], ["products"]],
  gallery: [["gallery"]],
  store_settings: [["store_settings"]],
  textiles: [["textiles"]],
  orders: [["orders"]],
  order_items: [["orders"]],
  custom_orders: [["custom_orders"]],
  notifications: [["notifications"]],
};

export const PUBLIC_TABLES = ["products", "categories", "gallery", "store_settings", "textiles"];
export const ADMIN_TABLES = Object.keys(TABLE_QUERY_KEYS);

/** Subscribe to database changes on `tables` and keep React Query's cache fresh. */
export function useRealtimeSync(tables: string[], channelName: string) {
  const queryClient = useQueryClient();
  const tableList = tables.join(",");

  useEffect(() => {
    const pending = new Map<string, string[]>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    // Batch bursts of changes (e.g. an order + its items) into one refetch.
    const flush = () => {
      pending.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      pending.clear();
    };

    const channel = supabase.channel(channelName);
    for (const table of tableList.split(",")) {
      channel.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        for (const key of TABLE_QUERY_KEYS[table] || []) pending.set(key.join("/"), key);
        clearTimeout(timer);
        timer = setTimeout(flush, 150);
      });
    }

    let connectedBefore = false;
    channel.subscribe((status) => {
      if (status !== "SUBSCRIBED") return;
      // After a dropped connection comes back, catch up on anything we missed.
      if (!connectedBefore) connectedBefore = true;
      else {
        for (const table of tableList.split(",")) {
          for (const key of TABLE_QUERY_KEYS[table] || []) queryClient.invalidateQueries({ queryKey: key });
        }
      }
    });

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [queryClient, tableList, channelName]);
}
