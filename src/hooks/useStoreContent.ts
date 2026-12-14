import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { Textile } from "@/types";

export type GalleryImage = { id: string; image_url: string; created_at: string };

/** Homepage gallery images, oldest first. */
export function useGallery() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["gallery"],
    queryFn: async () => {
      const { data, error } = await supabase.from("gallery").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as GalleryImage[];
    },
  });
  return { images: data, isLoading };
}

/** Fabrics customers can choose on the Customize page. */
export function useTextiles() {
  const { data = [], isLoading } = useQuery({
    queryKey: ["textiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("textiles").select("*").order("created_at", { ascending: true });
      if (error) throw error;
      return (data || []) as Textile[];
    },
  });
  return { textiles: data, isLoading };
}
