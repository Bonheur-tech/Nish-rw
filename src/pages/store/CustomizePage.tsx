import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { CheckCircle2, Loader2, Phone, Plus, Scissors, Trash2, User, Users } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { whatsappUrl } from "@/lib/whatsapp";
import { useTextiles } from "@/hooks/useStoreContent";
import type { Textile } from "@/types";

export const CUSTOM_SIZES = [
  "XS", "S", "M", "L", "XL", "XXL", "3XL",
  "Baby (0–2 yrs)", "Kids (3–5 yrs)", "Kids (6–9 yrs)", "Kids (10–14 yrs)",
  "Custom measurements",
];

type SelectedTextile = { textileId: string; textileName: string; color: string };

type Person = {
  key: number;
  name: string;
  phone: string;
  gender: string;
  size: string;
  age: string;
  description: string;
  selectedTextiles: SelectedTextile[];
};

const MAX_PEOPLE = 30;
let nextKey = 1;
const newPerson = (): Person => ({
  key: nextKey++,
  name: "",
  phone: "",
  gender: "",
  size: "",
  age: "",
  description: "",
  selectedTextiles: [],
});

const inputClass = "field py-3";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";
const cardClass = "card rounded-3xl p-4 sm:p-5 md:p-7";

export function CustomizePage() {
  const { t } = useLanguage();
  const { whatsapp: storeNumber } = useStoreSettings();

  const [customerName, setCustomerName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [people, setPeople] = useState<Person[]>(() => [newPerson()]);
  const [submitting, setSubmitting] = useState(false);
  const [submittedCount, setSubmittedCount] = useState<number | null>(null);

  const { textiles } = useTextiles();

  const updatePerson = (key: number, patch: Partial<Person>) =>
    setPeople((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  const addPerson = () => {
    if (people.length >= MAX_PEOPLE) return toast.error(`You can add up to ${MAX_PEOPLE} people per order.`);
    setPeople((prev) => [...prev, newPerson()]);
  };

  const removePerson = (key: number) => setPeople((prev) => prev.filter((p) => p.key !== key));

  const toggleTextileColor = (person: Person, textile: Textile, color: string) => {
    const exists = person.selectedTextiles.some((s) => s.textileId === textile.id && s.color === color);
    updatePerson(person.key, {
      selectedTextiles: exists
        ? person.selectedTextiles.filter((s) => !(s.textileId === textile.id && s.color === color))
        : [...person.selectedTextiles, { textileId: textile.id, textileName: textile.name, color }],
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = customerName.trim();
    const phone = whatsapp.trim();

    if (!name) return toast.error("Please enter your name.");
    if (phone.replace(/\D/g, "").length < 9) return toast.error("Please enter a valid WhatsApp number.");

    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      const label = i === 0 ? name : p.name.trim() || `${t("person")} ${i + 1}`;
      if (i > 0 && !p.name.trim()) return toast.error(`Please enter a name for ${t("person")} ${i + 1}.`);
      if (!p.gender) return toast.error(`Please choose a gender for ${label}.`);
      if (!p.size) return toast.error(`Please choose a size for ${label}.`);
      if (!p.description.trim()) return toast.error(`Please describe the outfit for ${label}.`);
    }

    const details = people.map((p, i) => ({
      name: i === 0 ? p.name.trim() || name : p.name.trim(),
      phone: i === 0 ? phone : p.phone.trim(),
      gender: p.gender,
      size: p.size,
      age: p.age.trim(),
      description: p.description.trim(),
      selectedTextiles: p.selectedTextiles,
    }));

    setSubmitting(true);
    // No .select() after insert: customers can create orders but must not be able to read them back.
    const { error } = await supabase.from("custom_orders").insert([
      { customer_name: name, whatsapp_phone: phone, details, status: "pending" },
    ]);

    if (error) {
      setSubmitting(false);
      return toast.error("Could not send your order. Please try again or contact us on WhatsApp.");
    }

    await supabase.from("notifications").insert([
      {
        title: "New Custom Order",
        message: `${name} ordered ${details.length} custom outfit${details.length > 1 ? "s" : ""}. WhatsApp: ${phone}`,
        type: "custom",
      },
    ]);

    setSubmitting(false);
    setSubmittedCount(details.length);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetForm = () => {
    setCustomerName("");
    setWhatsapp("");
    setPeople([newPerson()]);
    setSubmittedCount(null);
  };

  const storeWhatsApp = whatsappUrl(storeNumber);

  if (submittedCount !== null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 pb-16 pt-28">
        <div className={`${cardClass} w-full max-w-lg text-center`}>
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="font-sans text-3xl font-black tracking-tight">{t("customSuccessTitle")}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {submittedCount} {submittedCount === 1 ? t("outfit") : t("outfits")} · {t("customSuccessDesc")}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <a
              href={storeWhatsApp}
              target="_blank"
              rel="noreferrer"
              className="rounded-full bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-emerald-700"
            >
              {t("chatWhatsapp")}
            </a>
            <button
              onClick={resetForm}
              className="rounded-full border border-line px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-sand"
            >
              {t("newCustomOrder")}
            </button>
          </div>
          <Link to="/" className="mt-6 inline-block text-sm font-medium text-slate-500 underline underline-offset-4">
            {t("backToShop")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20 pt-28">
      <div className="mx-auto max-w-3xl px-4">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-navy to-slate-700 text-accent shadow-lg shadow-slate-900/25 ring-4 ring-accent/15">
            <Scissors className="h-6 w-6" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">{t("handmadeEyebrow")}</p>
          <h1 className="mt-1.5 font-sans text-3xl font-black tracking-tight text-slate-900 md:text-4xl">{t("customizeTitle")}</h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-slate-500 md:text-base">{t("customizeSub")}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Contact */}
          <section className={cardClass}>
            <h2 className="mb-5 flex items-center gap-2 text-lg font-semibold text-slate-900">
              <User className="h-5 w-5 text-slate-400" /> {t("yourDetails")}
            </h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>{t("fullName")} *</label>
                <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className={inputClass} autoComplete="name" />
              </div>
              <div>
                <label className={labelClass}>{t("whatsappNumber")} *</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className={`${inputClass} pl-10`}
                    placeholder="07X XXX XXXX"
                    autoComplete="tel"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{t("whatsappHint")}</p>
              </div>
            </div>
          </section>

          {/* People */}
          <section>
            <div className="mb-4 px-1">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                <Users className="h-5 w-5 text-slate-400" /> {t("people")}
                <span className="rounded-full bg-sand-strong px-2.5 py-0.5 text-xs font-semibold text-slate-600">{people.length}</span>
              </h2>
              <p className="mt-1 text-sm text-slate-500">{t("peopleSub")}</p>
            </div>

            <div className="space-y-5">
              {people.map((p, i) => {
                const isFirst = i === 0;
                return (
                  <div key={p.key} className={cardClass}>
                    <div className="mb-5 flex items-center justify-between">
                      <h3 className="flex items-center gap-2.5 font-semibold text-slate-900">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{i + 1}</span>
                        {t("person")} {i + 1}
                        {isFirst && <span className="text-sm font-normal text-slate-400">({t("you")})</span>}
                      </h3>
                      {!isFirst && (
                        <button
                          type="button"
                          onClick={() => removePerson(p.key)}
                          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> {t("removePerson")}
                        </button>
                      )}
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <label className={labelClass}>{t("nameLabel")} {!isFirst && "*"}</label>
                        <input
                          value={p.name}
                          onChange={(e) => updatePerson(p.key, { name: e.target.value })}
                          className={inputClass}
                          placeholder={isFirst ? customerName || t("fullName") : ""}
                        />
                      </div>
                      {!isFirst && (
                        <div>
                          <label className={labelClass}>{t("phoneOptional")}</label>
                          <input type="tel" inputMode="tel" value={p.phone} onChange={(e) => updatePerson(p.key, { phone: e.target.value })} className={inputClass} />
                        </div>
                      )}

                      <div>
                        <label className={labelClass}>{t("gender")} *</label>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { value: "Male", label: t("male") },
                            { value: "Female", label: t("female") },
                          ].map((g) => (
                            <button
                              key={g.value}
                              type="button"
                              onClick={() => updatePerson(p.key, { gender: g.value })}
                              className={`rounded-xl border px-3 py-3 text-sm font-medium transition-all ${
                                p.gender === g.value
                                  ? "border-slate-900 bg-slate-900 text-white"
                                  : "border-line bg-card text-slate-600 hover:bg-sand"
                              }`}
                            >
                              {g.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className={labelClass}>{t("size")} *</label>
                        <select value={p.size} onChange={(e) => updatePerson(p.key, { size: e.target.value })} className={inputClass}>
                          <option value="" disabled>
                            {t("chooseSize")}
                          </option>
                          {CUSTOM_SIZES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className={labelClass}>{t("ageOptional")}</label>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          inputMode="numeric"
                          value={p.age}
                          onChange={(e) => updatePerson(p.key, { age: e.target.value })}
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {textiles.length > 0 && (
                      <div className="mt-5">
                        <label className={labelClass}>{t("fabricOptional")}</label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {textiles.map((tx) => (
                            <div key={tx.id} className="flex gap-3 rounded-2xl border border-line bg-sand/50 p-3">
                              {tx.image_url && <img src={tx.image_url} alt={tx.name} className="h-14 w-14 shrink-0 rounded-xl object-cover" />}
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-slate-900">{tx.name}</p>
                                <div className="mt-1.5 flex flex-wrap gap-1.5">
                                  {(tx.colors || []).map((c) => {
                                    const active = p.selectedTextiles.some((s) => s.textileId === tx.id && s.color === c);
                                    return (
                                      <button
                                        key={c}
                                        type="button"
                                        onClick={() => toggleTextileColor(p, tx, c)}
                                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-all ${
                                          active
                                            ? "border-slate-900 bg-slate-900 text-white"
                                            : "border-line bg-card text-slate-600 hover:bg-sand-strong"
                                        }`}
                                      >
                                        {c}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="mt-5">
                      <label className={labelClass}>{t("describeOutfit")} *</label>
                      <textarea
                        rows={6}
                        maxLength={3000}
                        value={p.description}
                        onChange={(e) => updatePerson(p.key, { description: e.target.value })}
                        className={`${inputClass} min-h-[150px] resize-y leading-relaxed`}
                        placeholder={t("describePlaceholder")}
                      />
                      <p className="mt-1 text-right text-[11px] text-slate-400">{p.description.length}/3000</p>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={addPerson}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-[#D8D1C6] bg-card/60 py-4 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-sand"
            >
              <Plus className="h-4 w-4" /> {t("addPerson")}
            </button>
          </section>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 px-8 py-4 text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-slate-900/20 transition-all hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? t("sending") : `${t("sendCustomOrder")} · ${people.length} ${people.length === 1 ? t("outfit") : t("outfits")}`}
          </button>
        </form>
      </div>
    </div>
  );
}
