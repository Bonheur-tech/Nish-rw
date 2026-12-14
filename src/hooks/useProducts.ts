import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Product } from "@/types";

export type DBProduct = Product;

/** All products, newest first. Shared cache: the shop, product pages and admin all reuse it. */
const EMPTY: Product[] = [];

export function useProducts() {
  const { data: products = EMPTY, isLoading: loading, error } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data || []) as Product[];
    },
  });

  return { products, loading, error: error?.message || null };
}

/** One product plus a few related ones from the same category, read from the shared cache. */
export function useProduct(id: string | undefined) {
  const { products, loading, error } = useProducts();
  const product = products.find((p) => p.id === id) || null;
  const related = product
    ? products.filter((p) => p.category === product.category && p.id !== product.id).slice(0, 4)
    : [];
  return { product, related, loading, error };
}
