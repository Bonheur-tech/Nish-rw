import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/contexts/LanguageContext";

import type { Category } from "@/types";

export type { Category };

export const CATEGORIES_QUERY_KEY = ["categories"];

export function useCategories() {
  const { data, isLoading, error } = useQuery({
    queryKey: CATEGORIES_QUERY_KEY,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("position", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as Category[];
    },
  });

  return { categories: data || [], isLoading, error };
}

/** Call after changing categories so every page shows the new list. */
export function useRefreshCategories() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: CATEGORIES_QUERY_KEY });
    queryClient.invalidateQueries({ queryKey: ["products"] });
  };
}

/** Translated label for built-in category names; custom names are shown as typed. */
export function useCategoryLabel() {
  const { t } = useLanguage();
  return (name: string) => {
    switch (name) {
      case "Men": return t("filterMen");
      case "Women": return t("filterWomen");
      case "Kids": return t("filterKids");
      case "Accessories": return t("filterAcc");
      case "Shoes": return t("filterShoes");
      case "Toys": return t("filterToys");
      case "Bags": return t("filterBags");
      case "Baby care": return t("filterBaby");
      default: return name;
    }
  };
}
