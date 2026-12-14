import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, Send } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { toWhatsAppDigits, whatsappUrl } from "@/lib/whatsapp";
import { useStoreSettings } from "@/hooks/useStoreSettings";

export type ReplyTemplate = { label: string; text: string };

/**
 * Write a reply to a customer here, then send it through WhatsApp.
 * Opens WhatsApp (app or WhatsApp Web) with the customer's chat and the message filled in;
 * one tap on Send there delivers it from the admin's own WhatsApp account.
 */
export function WhatsAppReply({
  phone,
  name,
  templates,
  compact,
}: {
  phone: string | null | undefined;
  name?: string | null;
  templates: ReplyTemplate[];
  compact?: boolean;
}) {
  const digits = toWhatsAppDigits(phone);
  const valid = digits.length >= 11 && digits.length <= 15;
  // The admin's own number, read from the database (Admin → Settings → Store details).
  const { phone: adminPhone, whatsappReady } = useStoreSettings();
  const adminDigits = toWhatsAppDigits(adminPhone);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  // A different customer: start with an empty draft.
  useEffect(() => {
    setText("");
    setPicked(null);
  }, [digits]);

  const pick = (t: ReplyTemplate) => {
    setText(t.text);
    setPicked(t.label);
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(t.text.length, t.text.length);
    });
  };

  const send = () => {
    if (!valid) return toast.error("This customer's phone number doesn't look valid for WhatsApp.");
    const msg = text.trim() || `Hello ${name || ""}, this is Nish RW.`.replace("  ", " ");
    window.open(whatsappUrl(digits, msg), "_blank", "noopener,noreferrer");
    toast.success(`WhatsApp opened for ${name || "+" + digits}. Press Send there to deliver it.`);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#25D366]/30 bg-card">
      <div className="flex items-center gap-3 bg-[#25D366]/10 px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#25D366] text-white shadow-md shadow-[#25D366]/25">
          <WhatsAppIcon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-900">Reply on WhatsApp</p>
          <p className="truncate text-xs text-slate-500">
            To {name ? `${name} · ` : ""}
            {valid ? `+${digits}` : <span className="text-red-500">no valid number</span>}
          </p>
        </div>
        {valid && (
          <button
            type="button"
            onClick={() => navigator.clipboard.writeText("+" + digits).then(() => toast.success("Number copied"))}
            className="icon-btn"
            aria-label="Copy number"
            title="Copy number"
          >
            <Copy className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="space-y-3 p-4">
        {templates.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {templates.map((t) => (
              <button
                key={t.label}
                type="button"
                onClick={() => pick(t)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  picked === t.label
                    ? "border-navy bg-navy text-white"
                    : "border-line bg-sand text-slate-600 hover:border-accent hover:bg-accent/10 hover:text-accent-dark"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}

        <textarea
          ref={ref}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setPicked(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              send();
            }
          }}
          rows={compact ? 3 : 4}
          placeholder="Pick a ready reply above or write your own message…"
          className="field resize-none !bg-background leading-relaxed"
        />

        <div className="flex items-center gap-3">
          <p className="hidden flex-1 text-[11px] leading-snug text-slate-400 sm:block">
            {!whatsappReady ? (
              "Loading your store number…"
            ) : adminDigits ? (
              <>
                Send from your store WhatsApp <span className="font-semibold text-slate-600">+{adminDigits}</span>. Ctrl + Enter to send.
              </>
            ) : (
              <span className="text-amber-600">Add your WhatsApp number in Settings → Store details.</span>
            )}
          </p>
          <button
            type="button"
            onClick={send}
            disabled={!valid}
            className="btn flex-1 bg-[#25D366] text-white shadow-md shadow-[#25D366]/25 hover:bg-[#1EBE5A] sm:flex-none"
          >
            <Send className="h-4 w-4" /> Send on WhatsApp
          </button>
        </div>
      </div>
    </div>
  );
}
