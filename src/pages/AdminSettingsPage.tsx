import { useState, useEffect } from "react";
import { Sidebar } from "@/components/admin/Sidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { KeyRound, Mail, MapPin, Phone, Save, Search, Loader2, Store, LocateFixed } from "lucide-react";

const DEFAULT_POSITION: [number, number] = [-1.9706, 30.05]; // Kigali

const inputClass =
  "w-full rounded-xl border border-[#E4DED5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10";
const labelClass = "mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700";
const primaryBtn =
  "flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60";

export function AdminSettingsPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingStore, setSavingStore] = useState(false);

  const [storeEmail, setStoreEmail] = useState("");
  const [storeLocation, setStoreLocation] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [settingsId, setSettingsId] = useState("");
  const [position, setPosition] = useState<[number, number]>(DEFAULT_POSITION);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    async function fetchSettings() {
      const { data } = await supabase.from("store_settings").select("*").limit(1).single();
      if (data) {
        setStoreEmail(data.email);
        setStoreLocation(data.location);
        setStorePhone(data.phone || "+250 788 123 456");
        setSettingsId(data.id);
        if (data.latitude != null && data.longitude != null) {
          setPosition([Number(data.latitude), Number(data.longitude)]);
        }
      }
    }
    fetchSettings();
  }, []);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) return toast.error("Passwords do not match");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");

    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) toast.error(error.message);
    else {
      toast.success("Password updated successfully!");
      setPassword("");
      setConfirmPassword("");
    }
    setSavingPassword(false);
  };

  const handleUpdateStoreInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingStore(true);
    const { error } = await supabase
      .from("store_settings")
      .update({
        email: storeEmail,
        location: storeLocation,
        phone: storePhone,
        latitude: position[0],
        longitude: position[1],
      })
      .eq("id", settingsId);

    if (error) toast.error(error.message);
    else toast.success("Store info updated!");
    setSavingStore(false);
  };

  const searchLocation = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`
      );
      const data = await res.json();
      setSearchResults(data.slice(0, 5));
    } catch (err) {
      toast.error("Failed to search location");
    }
    setIsSearching(false);
  };

  // Pin moved on the map: update position and look up the address
  const handlePick = async (lat: number, lng: number) => {
    setPosition([lat, lng]);
    setResolving(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      if (data?.display_name) setStoreLocation(data.display_name);
    } catch {
      // keep the current address text if lookup fails
    }
    setResolving(false);
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) return toast.error("Your browser does not support location");
    navigator.geolocation.getCurrentPosition(
      (pos) => handlePick(pos.coords.latitude, pos.coords.longitude),
      () => toast.error("Could not get your location")
    );
  };

  return (
    <div className="min-h-screen bg-[#F0ECE6]">
      <AdminHeader />
      <div className="flex pt-20">
        <Sidebar />
        <main className="h-[calc(100vh-5rem)] w-full flex-1 overflow-y-auto p-4 lg:ml-64 lg:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Settings</h1>
            <p className="mt-1 text-sm text-slate-500">Manage your account, store details and homepage gallery.</p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Password */}
            <div className="h-fit rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm lg:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold tracking-tight text-slate-900">Change Password</h2>
                  <p className="text-sm text-slate-500">Update your login password.</p>
                </div>
              </div>
              <form onSubmit={handleUpdatePassword} className="space-y-4">
                <div>
                  <label className={labelClass}>New Password</label>
                  <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} placeholder="At least 6 characters" />
                </div>
                <div>
                  <label className={labelClass}>Confirm New Password</label>
                  <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className={inputClass} placeholder="Repeat the password" />
                </div>
                <button type="submit" disabled={savingPassword} className={primaryBtn}>
                  {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                  {savingPassword ? "Updating..." : "Update Password"}
                </button>
              </form>
            </div>

            {/* Store info */}
            <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm lg:p-8">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <Store className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-semibold tracking-tight text-slate-900">Store Information</h2>
                  <p className="text-sm text-slate-500">Update your public contact info.</p>
                </div>
              </div>
              <form onSubmit={handleUpdateStoreInfo} className="space-y-4">
                <div>
                  <label className={labelClass}>
                    <Mail className="h-4 w-4 text-slate-400" /> Email
                  </label>
                  <input type="email" required value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>
                    <Phone className="h-4 w-4 text-slate-400" /> Phone Number
                  </label>
                  <input type="tel" required value={storePhone} onChange={(e) => setStorePhone(e.target.value)} className={inputClass} />
                </div>

                <div>
                  <label className={labelClass}>
                    <MapPin className="h-4 w-4 text-slate-400" /> Location
                  </label>

                  <div className="mb-2 flex gap-2">
                    <input
                      type="text"
                      placeholder="Search a place or address..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className={`${inputClass} flex-1`}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchLocation())}
                    />
                    <button
                      type="button"
                      onClick={searchLocation}
                      aria-label="Search location"
                      className="flex w-11 shrink-0 items-center justify-center rounded-xl border border-[#E4DED5] bg-[#F4F1EC] text-slate-600 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
                    >
                      {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                    </button>
                  </div>

                  {searchResults.length > 0 && (
                    <div className="mb-3 max-h-44 overflow-y-auto rounded-xl border border-[#E4DED5] bg-[#FAF8F5] shadow-sm">
                      {searchResults.map((res: any) => (
                        <button
                          key={res.place_id}
                          type="button"
                          onClick={() => {
                            setStoreLocation(res.display_name);
                            setPosition([Number(res.lat), Number(res.lon)]);
                            setSearchResults([]);
                            setSearchQuery("");
                          }}
                          className="flex w-full items-start gap-2 border-b border-[#ECE7DF] px-4 py-3 text-left text-sm text-slate-700 transition-colors last:border-0 hover:bg-[#F4F1EC]"
                        >
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          {res.display_name}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Map picker */}
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs text-slate-500">Click the map or drag the pin to set your store location.</p>
                    <button
                      type="button"
                      onClick={useMyLocation}
                      className="inline-flex items-center gap-1 rounded-full border border-[#E4DED5] bg-[#F4F1EC] px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
                    >
                      <LocateFixed className="h-3.5 w-3.5" /> Use my location
                    </button>
                  </div>
                  <LocationPicker position={position} onChange={handlePick} />

                  <div className="relative mt-3">
                    <input
                      type="text"
                      required
                      value={storeLocation}
                      onChange={(e) => setStoreLocation(e.target.value)}
                      className={`${inputClass} bg-[#F4F1EC] pr-10`}
                      placeholder="Selected address"
                    />
                    {resolving && (
                      <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Pin: {position[0].toFixed(5)}, {position[1].toFixed(5)}
                  </p>
                </div>

                <button type="submit" disabled={savingStore} className={primaryBtn}>
                  {savingStore ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  {savingStore ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>
          </div>

          <div className="mt-6">
            <GalleryManager />
          </div>
        </main>
      </div>
    </div>
  );
}