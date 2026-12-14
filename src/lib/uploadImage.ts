import { supabase } from "@/lib/supabase";

/** Uploads one photo to the "products" storage bucket and returns its public URL. */
export async function uploadImage(file: File): Promise<{ url: string | null; error: string | null }> {
  if (!file.type.startsWith("image/")) return { url: null, error: `${file.name} is not a photo` };
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const name = `product-${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const { error } = await supabase.storage.from("products").upload(name, file);
  if (error) return { url: null, error: `Could not upload ${file.name}: ${error.message}` };
  return { url: supabase.storage.from("products").getPublicUrl(name).data.publicUrl, error: null };
}
