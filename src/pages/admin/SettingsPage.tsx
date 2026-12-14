import { useState, useEffect } from "react";
import { GalleryManager } from "@/components/admin/GalleryManager";
import { CategoryManager } from "@/components/admin/CategoryManager";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Eye, EyeOff, Hash, ImageIcon, KeyRound, Mail, MapPin, Phone, Save, Search, Loader2, Settings, ShieldCheck, Smartphone, Store, LocateFixed, Tags, UserRound, Wallet } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageHero, Section } from "@/components/admin/ui";

const NAV = [
  { id: "store", label: "Store details", icon: Store },
  { id: "payment", label: "Payment", icon: Wallet },
  { id: "security", label: "Password", icon: KeyRound },
  { id: "categories", label: "Categories", icon: Tags },
  { id: "gallery", label: "Gallery", icon: ImageIcon },
];

function strength(pw: string) {
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return [
    { label: "Too short", color: "bg-red-400" },
    { label: "Weak", color: "bg-red-400" },
    { label: "Fair", color: "bg-amber-400" },
    { label: "Good", color: "bg-accent" },
    { label: "Strong", color: "bg-emerald-500" },
  ][pw ? score : 0];
}

const DEFAULT_POSITION: [number, number] = [-1.9706, 30.05]; // Kigali

const inputClass = "field";
const labelClass = "field-label";

export function AdminSettingsPage() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [savingStore, setSavingStore] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const [storeEmail, setStoreEmail] = useState("");
  const [storeLocation, setStoreLocation] = useState("");
  const [storePhone, setStorePhone] = useState("");
  const [settingsId, setSettingsId] = useState("");
  const [position, setPosition] = useState<[number, number]>(DEFAULT_POSITION);

  const queryClient = useQueryClient();
  const [pay, setPay] = useState({ phone: "", phoneName: "", code: "", codeName: "" });
  const [savingPay, setSavingPay] = useState(false);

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
        setStorePhone(data.phone || "");
        setSettingsId(data.id);
        setPay({
          phone: data.payment_phone || "",
          phoneName: data.payment_phone_name || "",
          code: data.payment_code || "",
          codeName: data.payment_code_name || "",
        });
        if (data.latitude != null && data.longitude != null) {
          setPosition([Number(data.latitude), Number(data.longitude)]);
        }
      }
      setLoaded(true);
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

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pay.phone.trim() && !pay.phoneName.trim()) return toast.error("Write the name registered on the payment number");
    if (pay.code.trim() && !pay.codeName.trim()) return toast.error("Write the name registered on the payment code");
    if (!settingsId) return toast.error("Save your store details first");
    setSavingPay(true);
    const { error } = await supabase
      .from("store_settings")
      .update({
        payment_phone: pay.phone.trim() || null,
        payment_phone_name: pay.phoneName.trim() || null,
        payment_code: pay.code.trim() || null,
        payment_code_name: pay.codeName.trim() || null,
      })
      .eq("id", settingsId);
    setSavingPay(false);
    if (error) {
      const missing = error.code === "PGRST204" || /payment_/.test(error.message);
      return toast.error(missing ? "Payment isn't set up in the database yet: run supabase/payments.sql once in Supabase → SQL Editor, then save again." : error.message, { duration: 12000 });
    }
    queryClient.invalidateQueries({ queryKey: ["store_settings"] });
    toast.success("Payment details saved");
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

  const pw = strength(password);
  const mismatch = confirmPassword.length > 0 && confirmPassword !== password;

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-10 pt-2 sm:px-6 lg:px-10">
      <PageHero eyebrow="Admin" title="Settings" icon={Settings}>
        Your store's contact details, location, password, categories and homepage gallery, all in one place.
      </PageHero>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Section nav */}
        <nav className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] lg:sticky lg:top-24 lg:mx-0 lg:h-fit lg:flex-col lg:overflow-visible lg:px-0">
          {NAV.map(({ id, label, icon: Icon }) => (
            <a
              key={id}
              href={`#${id}`}
              className="chip lg:w-full lg:justify-start lg:rounded-2xl lg:border-transparent lg:bg-transparent lg:px-3 lg:py-2.5 lg:hover:bg-card"
            >
              <Icon className="h-4 w-4 text-accent-dark" /> {label}
            </a>
          ))}
          <div className="mt-4 hidden rounded-2xl bg-navy p-4 text-white lg:block">
            <ShieldCheck className="h-5 w-5 text-accent" />
            <p className="mt-2 text-sm font-semibold">Changes go live instantly</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">Your store updates as soon as you save. Customers don't need to refresh.</p>
          </div>
        </nav>

        <div className="min-w-0 space-y-6">
          {/* Store details */}
          <Section id="store" icon={Store} title="Store details" description="How customers contact and find you. Shown in the footer and contact window.">
            {!loaded ? (
              <div className="space-y-4">
                <div className="skeleton h-11" />
                <div className="skeleton h-11" />
                <div className="skeleton h-72" />
              </div>
            ) : (
              <form onSubmit={handleUpdateStoreInfo} className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      <Mail className="h-4 w-4 text-slate-400" /> Email
                    </label>
                    <input type="email" required value={storeEmail} onChange={(e) => setStoreEmail(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>
                      <Phone className="h-4 w-4 text-slate-400" /> Phone / WhatsApp
                    </label>
                    <input type="tel" required value={storePhone} onChange={(e) => setStorePhone(e.target.value)} className={inputClass} />
                    <p className="mt-1.5 text-xs text-slate-500">Customers' WhatsApp chat button sends messages to this number.</p>
                  </div>
                </div>

                <div className="rounded-2xl border border-line-soft bg-sand/50 p-4 sm:p-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <MapPin className="h-4 w-4 text-accent-dark" /> Store location
                    </p>
                    <button
                      type="button"
                      onClick={useMyLocation}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-sand-strong hover:text-slate-900"
                    >
                      <LocateFixed className="h-3.5 w-3.5" /> Use my location
                    </button>
                  </div>

                  <div className="relative mb-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Search a place or address…"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`${inputClass} flex-1`}
                        onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), searchLocation())}
                      />
                      <button type="button" onClick={searchLocation} aria-label="Search location" className="btn-primary !px-3.5">
                        {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                      </button>
                    </div>
                    {searchResults.length > 0 && (
                      <div className="absolute inset-x-0 top-full z-[500] mt-1.5 max-h-56 overflow-y-auto rounded-2xl border border-line bg-card shadow-[var(--shadow-lift)]">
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
                            className="flex w-full items-start gap-2 border-b border-line-soft px-4 py-3 text-left text-sm text-slate-700 transition-colors last:border-0 hover:bg-sand"
                          >
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                            {res.display_name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="overflow-hidden rounded-2xl ring-1 ring-line">
                    <LocationPicker position={position} onChange={handlePick} />
                  </div>
                  <p className="mt-2 text-xs text-slate-500">Click the map or drag the pin to set the exact spot.</p>

                  <div className="relative mt-3">
                    <input
                      type="text"
                      required
                      value={storeLocation}
                      onChange={(e) => setStoreLocation(e.target.value)}
                      className={`${inputClass} pr-10`}
                      placeholder="Address shown to customers"
                    />
                    {resolving && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" />}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Pin: {position[0].toFixed(5)}, {position[1].toFixed(5)}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button type="submit" disabled={savingStore} className="btn-accent w-full sm:w-auto sm:!px-6">
                    {savingStore ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {savingStore ? "Saving…" : "Save store details"}
                  </button>
                </div>
              </form>
            )}
          </Section>

          {/* Payment */}
          <Section id="payment" icon={Wallet} title="Payment" description="After placing an order, customers see these details to pay you. Fill the number, the code, or both.">
            {!loaded ? (
              <div className="skeleton h-40" />
            ) : (
              <form onSubmit={handleSavePayment} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl border border-line-soft bg-sand/50 p-4">
                    <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <Smartphone className="h-4 w-4 text-accent-dark" /> Pay to a phone number
                    </p>
                    <label className={labelClass}>
                      <Phone className="h-4 w-4 text-slate-400" /> Phone number
                    </label>
                    <input type="tel" value={pay.phone} onChange={(e) => setPay({ ...pay, phone: e.target.value })} className={inputClass} placeholder="e.g. 0788 123 456" />
                    <label className={`${labelClass} mt-3`}>
                      <UserRound className="h-4 w-4 text-slate-400" /> Name on this number
                    </label>
                    <input value={pay.phoneName} onChange={(e) => setPay({ ...pay, phoneName: e.target.value })} className={inputClass} placeholder="e.g. Nish Uwase" maxLength={80} />
                  </div>
                  <div className="rounded-2xl border border-line-soft bg-sand/50 p-4">
                    <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                      <Hash className="h-4 w-4 text-accent-dark" /> Pay with a code
                    </p>
                    <label className={labelClass}>
                      <Hash className="h-4 w-4 text-slate-400" /> Payment code
                    </label>
                    <input inputMode="numeric" value={pay.code} onChange={(e) => setPay({ ...pay, code: e.target.value })} className={inputClass} placeholder="e.g. 123456" />
                    <label className={`${labelClass} mt-3`}>
                      <UserRound className="h-4 w-4 text-slate-400" /> Name on this code
                    </label>
                    <input value={pay.codeName} onChange={(e) => setPay({ ...pay, codeName: e.target.value })} className={inputClass} placeholder="e.g. Nish RW Ltd" maxLength={80} />
                  </div>
                </div>
                <p className="text-xs text-slate-500">Leave both empty to keep "Pay on delivery". Customers see the names so they know they are paying the right account.</p>
                <div className="flex justify-end">
                  <button type="submit" disabled={savingPay} className="btn-accent w-full sm:w-auto sm:!px-6">
                    {savingPay ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {savingPay ? "Saving…" : "Save payment details"}
                  </button>
                </div>
              </form>
            )}
          </Section>

          {/* Password */}
          <Section id="security" icon={KeyRound} title="Password" description="Change the password you use to log in to this dashboard.">
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>New password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${inputClass} pr-11`}
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-700"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <span key={i} className={`h-1.5 flex-1 rounded-full ${i <= ["Too short", "Weak", "Fair", "Good", "Strong"].indexOf(pw.label) ? pw.color : "bg-sand-strong"}`} />
                        ))}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{pw.label}</p>
                    </div>
                  )}
                </div>
                <div>
                  <label className={labelClass}>Confirm new password</label>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`${inputClass} ${mismatch ? "!border-red-300 focus:!ring-red-100" : ""}`}
                    placeholder="Repeat the password"
                    autoComplete="new-password"
                  />
                  {mismatch && <p className="mt-1.5 text-xs text-red-500">Passwords don't match yet</p>}
                </div>
              </div>
              <div className="flex justify-end">
                <button type="submit" disabled={savingPassword} className="btn-primary w-full sm:w-auto sm:!px-6">
                  {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                  {savingPassword ? "Updating…" : "Update password"}
                </button>
              </div>
            </form>
          </Section>

          <div id="categories" className="scroll-mt-24">
            <CategoryManager />
          </div>

          <div id="gallery" className="scroll-mt-24">
            <GalleryManager />
          </div>
        </div>
      </div>
    </div>
  );
}
