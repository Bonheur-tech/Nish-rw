import { supabase } from "@/lib/supabase";
import { VARIANTS_SQL_HELP, isMissingColumnError, toProductColumns } from "@/lib/variants";
import type { Audience, ProductVariant } from "@/types";

type Base = {
  name: string;
  price: number;
  category: string;
  description: string;
  images: string[];
  featured?: boolean;
  best_seller?: boolean;
};

/**
 * Insert or update a product with its colour × size stock.
 * The old columns (sizes, colors, stock) are kept in sync so every older screen still works.
 * If the database does not have the new columns yet, the rest is still saved and `warning` explains what to run.
 */
export async function saveProduct(id: string | null, base: Base, audience: Audience | null, variants: ProductVariant[]) {
  const cols = toProductColumns(variants);
  const full = { ...base, ...cols, audience };
  const write = (row: object) => (id ? supabase.from("products").update(row).eq("id", id) : supabase.from("products").insert([row]));

  const { error } = await write(full);
  if (!error) return { error: null, warning: null };
  if (!isMissingColumnError(error)) return { error, warning: null };

  const { variants: _v, ...legacy } = cols;
  void _v;
  const retry = await write({ ...base, ...legacy });
  return { error: retry.error, warning: retry.error ? null : VARIANTS_SQL_HELP };
}
