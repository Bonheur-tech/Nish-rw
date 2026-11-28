import { X, MapPin, Navigation, Copy } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { supabase } from "@/lib/supabase";

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const DEFAULT_POSITION: [number, number] = [-1.9706, 30.05];

export function LocationModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { location: storeLocation } = useStoreSettings();
  const [position, setPosition] = useState<[number, number]>(DEFAULT_POSITION);

  // Load the pin saved from the admin Settings page
  useEffect(() => {
    if (!isOpen) return;
    supabase
      .from("store_settings")
      .select("latitude, longitude")
      .limit(1)
      .single()
      .then(({ data }) => {
        if (data?.latitude != null && data?.longitude != null) {
          setPosition([Number(data.latitude), Number(data.longitude)]);
        }
      });
  }, [isOpen]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "unset";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${position[0]},${position[1]}`;

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(storeLocation || "");
      toast.success("Address copied!");
    } catch {
      toast.error("Could not copy the address");
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[#E4DED5] bg-[#FAF8F5] shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-6 pb-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1c2733] text-white">
              <MapPin className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-2xl font-bold tracking-tight text-[#1c2733]">{t("ourLocation")}</h2>
              <p className="mt-1 text-sm leading-snug text-slate-500">{storeLocation}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 rounded-full bg-[#F4F1EC] p-2 text-slate-500 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Map */}
        <div className="px-6">
          <div className="relative z-0 h-[280px] w-full overflow-hidden rounded-2xl border border-[#E4DED5] shadow-inner">
            <MapContainer
              key={position.join(",")}
              center={position}
              zoom={15}
              scrollWheelZoom={false}
              style={{ height: "100%", width: "100%", zIndex: 0 }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={position}>
                <Popup>
                  <strong>Nish Rw</strong> <br /> {storeLocation}
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3 p-6 sm:flex-row">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1c2733] py-3 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:bg-slate-800"
          >
            <Navigation className="h-4 w-4" /> Get directions
          </a>
          <button
            onClick={copyAddress}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E4DED5] bg-[#F4F1EC] py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-[#E9E4DC]"
          >
            <Copy className="h-4 w-4" /> Copy address
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}