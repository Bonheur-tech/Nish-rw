import { X, Mail, Phone, User, MessageSquare, Send, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/lib/supabase";
import { useStoreSettings } from "@/hooks/useStoreSettings";

const fieldWrap = "relative";
const iconClass = "pointer-events-none absolute left-3.5 top-3.5 h-[18px] w-[18px] text-slate-400";
const inputClass =
  "w-full rounded-xl border border-[#E4DED5] bg-[#F4F1EC] py-3 pl-11 pr-4 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-slate-400 focus:bg-[#FAF8F5] focus:ring-4 focus:ring-slate-900/5";

export function ContactModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { t } = useLanguage();
  const { email: storeEmail, phone: storePhone } = useStoreSettings();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { error } = await supabase.from("notifications").insert([
      {
        title: `Message from ${name}`,
        message: message,
        type: "message",
        customer_email: email,
      },
    ]);

    if (error) toast.error("Failed to send message.");
    else {
      toast.success("Message sent successfully!");
      setName("");
      setEmail("");
      setMessage("");
      onClose();
    }
    setLoading(false);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-[#E4DED5] bg-[#FAF8F5] shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="relative rounded-t-3xl bg-[#1c2733] px-6 pb-6 pt-7 text-white">
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white/80 transition-colors hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
            <MessageSquare className="h-5 w-5" />
          </div>
          <h2 className="text-2xl font-bold tracking-tight">{t("contactUs")}</h2>
          <p className="mt-1 text-sm text-slate-300">{t("contactSub")}</p>
        </div>

        <div className="p-6">
          {/* Contact info */}
          <div className="mb-6 grid gap-2.5 sm:grid-cols-2">
            <a
              href={`mailto:${storeEmail}`}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E4DED5] bg-[#F4F1EC] p-3 transition-colors hover:bg-[#E9E4DC]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1c2733] text-white">
                <Mail className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-medium text-slate-700">{storeEmail}</span>
            </a>
            <a
              href={`tel:${(storePhone || "").replace(/\s/g, "")}`}
              className="flex min-w-0 items-center gap-3 rounded-xl border border-[#E4DED5] bg-[#F4F1EC] p-3 transition-colors hover:bg-[#E9E4DC]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1c2733] text-white">
                <Phone className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-medium text-slate-700">{storePhone}</span>
            </a>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className={fieldWrap}>
              <User className={iconClass} />
              <input
                type="text"
                placeholder={t("yourName")}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className={fieldWrap}>
              <Mail className={iconClass} />
              <input
                type="email"
                placeholder="Your Email Address"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className={fieldWrap}>
              <MessageSquare className={iconClass} />
              <textarea
                placeholder={t("yourMessage")}
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className={`${inputClass} resize-none`}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1c2733] py-3.5 text-sm font-semibold text-white shadow-lg shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {loading ? "Sending..." : t("sendMsg")}
            </button>
          </form>
        </div>
      </div>
    </div>,
    document.body
  );
}