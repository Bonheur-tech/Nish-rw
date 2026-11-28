import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function useStoreSettings() {
  const { data } = useQuery({
    queryKey: ["store_settings"],
    queryFn: async () => {
      const { data } = await supabase.from("store_settings").select("*").limit(1).single();
      return data;
    },
  });

  return { 
    email: data?.email || "hello@nishrw.com", 
    location: data?.location || "Nyamirambo, Kigali",
    phone: data?.phone || "+250 788 123 456" 
  };
}