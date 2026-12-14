import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { CheckCircle2, Loader2, MessageCircle, Send, X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { toWhatsAppDigits } from "@/lib/whatsapp";
import { supabase } from "@/lib/supabase";

/**
 * Saves the message to the admin inbox (Admin → Messages).
 * The "WhatsApp: <number>" line is what lets the admin reply on WhatsApp from there.
 */
async function sendMessage(name: string, phone: string, message: string, page: string) {
  const row = {
    title: `Message from ${name}`,
    message: `${message}\n\nWhatsApp: +${phone}\n\nPage: ${page}`,
    type: "message",
    customer_email: null as string | null,
  };
  const { error } = await supabase.from("notifications").insert([row]);
  // Older databases require customer_email: retry with an empty one.
  if (error?.code === "23502") return (await supabase.from("notifications").insert([{ ...row, customer_email: "" }])).error;
  return error;
}

/** Floating "send us a message" button and form for shoppers. Not rendered on /admin. */
export function ContactWidget() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Close on Escape or a click outside the popup.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panelRef.current && !panelRef.current.contains(target) && !(target as Element).closest?.("[data-msg-toggle]")) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    const focus = setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 150);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
      clearTimeout(focus);
    };
  }, [open]);

  useEffect(() => setOpen(false), [pathname]);

  if (pathname.startsWith("/admin")) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const cleanName = name.trim();
    const cleanMessage = message.trim();
    const digits = toWhatsAppDigits(phone);
    if (!cleanName || !cleanMessage) return setError(t("msgRequired"));
    if (digits.length < 11 || digits.length > 15) return setError(t("msgInvalidPhone"));
    setError("");
    setSending(true);
    const err = await sendMessage(cleanName, digits, cleanMessage, pathname);
    setSending(false);
    if (err) return setError(t("msgError"));
    setMessage("");
    setSent(true);
  };

  // Product pages have a sticky "add to cart" bar on phones: sit above it.
  const lifted = pathname.startsWith("/product/");
  const field =
    "w-full rounded-xl border border-line bg-background px-3 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-accent focus:ring-4 focus:ring-accent/15";

  return (
    <div className={`fixed right-4 z-[60] flex flex-col items-end gap-3 sm:right-6 ${lifted ? "bottom-24 md:bottom-6" : "bottom-4 sm:bottom-6"}`}>
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t("msgTitle")}
          className="w-[calc(100vw-2rem)] max-w-[360px] origin-bottom-right animate-pop-in overflow-hidden rounded-3xl border border-line bg-card shadow-[var(--shadow-lift)]"
        >
          {/* Header */}
          <div className="relative overflow-hidden bg-navy px-5 py-4 text-white">
            <div className="pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-accent/25 blur-2xl" />
            <div className="relative flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-navy shadow-lg shadow-accent/30">
                <MessageCircle className="h-6 w-6" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-sans text-base font-bold">{t("msgTitle")}</p>
                <p className="text-xs text-slate-300">{t("msgStatus")}</p>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close" className="rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {sent ? (
            <div className="flex flex-col items-center px-6 py-8 text-center">
              <CheckCircle2 className="h-12 w-12 text-emerald-500" />
              <p className="mt-3 font-sans text-lg font-bold text-slate-900">{t("msgSentTitle")}</p>
              <p className="mt-1 text-sm text-slate-500">{t("msgSentText")}</p>
              <button type="button" onClick={() => setSent(false)} className="mt-5 text-sm font-semibold text-accent-dark hover:underline">
                {t("msgAnother")}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3 p-4" noValidate>
              <p className="text-xs leading-relaxed text-slate-500">{t("msgIntro")}</p>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t("msgName")}</span>
                <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" className={field} />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t("msgPhone")}</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                  placeholder={t("msgPhoneHint")}
                  className={field}
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-xs font-semibold text-slate-700">{t("msgBody")}</span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder={t("msgPlaceholder")}
                  className={`${field} max-h-32 resize-none`}
                />
              </label>
              {error && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={sending}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy py-3 text-sm font-bold text-white shadow-lg shadow-navy/20 transition-all hover:bg-navy/90 active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
              >
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {sending ? t("msgSending") : t("msgSend")}
              </button>
            </form>
          )}
        </div>
      )}

      <button
        type="button"
        data-msg-toggle
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close" : t("msgOpen")}
        aria-expanded={open}
        title={t("msgOpen")}
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-navy text-white shadow-xl shadow-navy/30 transition-all duration-300 hover:scale-105 hover:shadow-2xl active:scale-95"
      >
        {!open && <span className="absolute inset-0 animate-ping rounded-full bg-navy opacity-20 [animation-duration:2.5s]" />}
        {open ? <X className="relative h-6 w-6" /> : <MessageCircle className="relative h-7 w-7" />}
      </button>
    </div>
  );
}
