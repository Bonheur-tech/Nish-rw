import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export interface DBProduct {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  images: string[];
  sizes: string[];
  colors: string[];
  stock: number;
  featured: boolean;
  best_seller: boolean;
}

export function useProducts() {
  const { data: products = [], isLoading: loading, error } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data as DBProduct[];
    },
  });

  return { products, loading, error: error?.message || null };
}