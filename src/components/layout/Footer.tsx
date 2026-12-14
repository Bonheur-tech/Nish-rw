import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useCategories, useCategoryLabel } from "@/hooks/useCategories";

const INSTAGRAM_URL = "https://www.instagram.com/nish_rw/";
const FACEBOOK_URL = ""; // put your Facebook page link here to show the icon

const InstagramIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);
const FacebookIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const socialClass =
  "flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/70 transition-all hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/15 hover:text-white";

const linkClass = "group inline-flex items-center gap-1 text-slate-400 transition-colors hover:text-white";

export function Footer() {
  const { t } = useLanguage();
  const { email, phone, location } = useStoreSettings();
  const { categories } = useCategories();
  const categoryLabel = useCategoryLabel();
  const footerCategories = categories.slice(0, 5);

  return (
    <footer className="mt-20 bg-navy text-white">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 py-16 md:grid-cols-12 md:px-8">
        {/* Brand */}
        <div className="md:col-span-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-black text-navy">
              N
            </span>
            <span className="font-serif text-2xl tracking-tight">Nish Rw</span>
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">{t("footerDesc")}</p>
          <div className="mt-6 flex gap-3">
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram" className={socialClass}>
              <InstagramIcon />
            </a>
            {FACEBOOK_URL && (
              <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" aria-label="Facebook" className={socialClass}>
                <FacebookIcon />
              </a>
            )}
          </div>
        </div>

        {/* Shop */}
        <div className="md:col-span-2">
          <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/90">{t("shop")}</h4>
          <ul className="space-y-3 text-sm">
            {footerCategories.map((c) => (
              <li key={c.id}><Link to={`/shop?category=${encodeURIComponent(c.name)}`} className={linkClass}>{categoryLabel(c.name)}</Link></li>
            ))}
            <li>
              <Link to="/shop" className={linkClass}>
                All products <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </li>
          </ul>
        </div>

        {/* Help */}
        <div className="md:col-span-2">
          <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/90">{t("help")}</h4>
          <ul className="space-y-3 text-sm text-slate-400">
            <li>Delivery & Returns</li>
            <li>Size Guide</li>
            <li>Pay on delivery</li>
            <li><Link to="/cart" className={linkClass}>Your cart</Link></li>
          </ul>
        </div>

        {/* Contact */}
        <div className="md:col-span-4">
          <h4 className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-white/90">{t("contact")}</h4>
          <ul className="space-y-3.5 text-sm">
            {location && (
              <li className="flex items-start gap-3 text-slate-400">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <span className="leading-snug">{location}</span>
              </li>
            )}
            {email && (
              <li>
                <a href={`mailto:${email}`} className="flex items-center gap-3 text-slate-400 transition-colors hover:text-white">
                  <Mail className="h-4 w-4 shrink-0 text-slate-500" /> {email}
                </a>
              </li>
            )}
            {phone && (
              <li>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-3 text-slate-400 transition-colors hover:text-white">
                  <Phone className="h-4 w-4 shrink-0 text-slate-500" /> {phone}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 md:flex-row md:px-8">
          <span>© 2026 Nish Rw. {t("rights")}</span>
          <Link
            to="/admin"
            className="underline decoration-slate-600 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            {t("adminPortal")}
          </Link>
        </div>
      </div>
    </footer>
  );
}