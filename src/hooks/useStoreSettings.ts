import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type { StoreSettings } from "@/types";
import { resolveWhatsAppNumber } from "@/lib/whatsapp";

export function useStoreSettings() {
  const { data, isFetched } = useQuery({
    queryKey: ["store_settings"],
    queryFn: async () => {
      const { data } = await supabase.from("store_settings").select("*").limit(1).maybeSingle();
      return data as StoreSettings | null;
    },
  });

  return {
    settings: data,
    email: data?.email || "",
    location: data?.location || "Kigali, Rwanda",
    /** The admin phone saved in the database (Admin → Settings). Empty until loaded. */
    phone: data?.phone || "",
    /** Digits-only WhatsApp number for wa.me links (see src/lib/whatsapp.ts). */
    whatsapp: resolveWhatsAppNumber(data?.phone),
    /** False until the admin phone has been read from the database (or the read failed). */
    whatsappReady: isFetched,
    latitude: data?.latitude ?? null,
    longitude: data?.longitude ?? null,
    /** How customers pay after ordering (Admin → Settings → Payment). Empty fields are not set. */
    payment: {
      phone: data?.payment_phone?.trim() || "",
      phoneName: data?.payment_phone_name?.trim() || "",
      code: data?.payment_code?.trim() || "",
      codeName: data?.payment_code_name?.trim() || "",
    },
    /** False until the settings have been read from the database. */
    loaded: isFetched,
  };
}
