/**
 * The store's WhatsApp number, in international format with digits only (no "+", no spaces).
 *
 * Where it comes from, first match wins:
 *   1. The admin's phone saved in the database (Admin → Settings → Store details → Phone / WhatsApp).
 *      Change it there and every WhatsApp button on the site updates instantly.
 *   2. VITE_WHATSAPP_NUMBER in .env, only used if the database has no phone (e.g. 250788123456)
 *   3. The placeholder below, so links never break while you set things up
 */
export const PLACEHOLDER_WHATSAPP = "250700000000";

/** Normalises any Rwandan phone format (+250 788…, 0788…, 788…) to 250788… */
export function toWhatsAppDigits(phone?: string | null): string {
  let digits = (phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("0")) digits = "250" + digits.slice(1);
  else if (digits.length === 9 && digits.startsWith("7")) digits = "250" + digits;
  return digits;
}

export function resolveWhatsAppNumber(storePhone?: string | null): string {
  const fromEnv = toWhatsAppDigits(import.meta.env.VITE_WHATSAPP_NUMBER);
  // The placeholder copied from .env.example counts as "not set".
  return toWhatsAppDigits(storePhone) || (fromEnv !== PLACEHOLDER_WHATSAPP && fromEnv) || PLACEHOLDER_WHATSAPP;
}

export function whatsappUrl(number: string, text?: string): string {
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
