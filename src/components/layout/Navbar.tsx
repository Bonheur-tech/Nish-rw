import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, Globe, Menu, Scissors, ShoppingBag, X } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCategories, useCategoryLabel } from "@/hooks/useCategories";
import { SearchBar } from "./SearchBar";

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "rw", label: "Kinyarwanda" },
] as const;

export function Navbar() {
  const totalItems = useCartStore((s) => s.totalItems());
  const openCart = useCartStore((s) => s.openCart);
  const { language, setLanguage, t } = useLanguage();
  const { categories } = useCategories();
  const categoryLabel = useCategoryLabel();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);

  // Only the homepage has a photo hero behind the navbar; everywhere else it is solid.
  const solid = isScrolled || location.pathname !== "/";

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  useEffect(() => setMobileOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const text = solid ? "text-slate-700 hover:text-slate-900" : "text-white/90 hover:text-white";
  const navLink = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-sm font-medium transition-colors ${text} ${
      isActive ? "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-accent" : ""
    }`;

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
          solid ? `border-b border-line/70 bg-card/90 py-3 backdrop-blur-xl ${isScrolled ? "shadow-[var(--shadow-soft)]" : ""}` : "bg-transparent py-5"
        }`}
      >
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 md:gap-6 md:px-6">
          <button
            className={`-ml-2 rounded-lg p-2 lg:hidden ${solid ? "text-slate-900" : "text-white"}`}
            onClick={() => setMobileOpen(true)}
            aria-label={t("menu")}
          >
            <Menu className="h-6 w-6" />
          </button>

          <Link to="/" className="flex shrink-0 items-center gap-2.5">
            <img src="/nish_logo.jpeg" alt="" className="hidden h-9 w-9 rounded-full object-cover ring-2 ring-white/40 sm:block" />
            <span className={`font-sans text-2xl font-black tracking-tighter transition-colors ${solid ? "text-slate-900" : "text-white"}`}>
              Nish RW
            </span>
          </Link>

          <nav className="hidden items-center gap-6 lg:flex">
            <NavLink to="/shop" className={navLink}>
              {t("shop")}
            </NavLink>
            <NavLink to="/customize" className={navLink}>
              {t("customize")}
            </NavLink>
          </nav>

          <div className="hidden flex-1 justify-center md:flex">
            <SearchBar placeholder={t("search")} isTransparent={!solid} />
          </div>

          <div className="ml-auto flex items-center gap-2 md:ml-0 md:gap-3">
            <div className="relative hidden md:block" ref={langRef}>
              <button
                onClick={() => setLangOpen((o) => !o)}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-medium transition-colors ${text}`}
                aria-haspopup="listbox"
                aria-expanded={langOpen}
              >
                <Globe className="h-4 w-4" /> <span className="uppercase">{language}</span>
                <ChevronDown className={`h-3 w-3 transition-transform ${langOpen ? "rotate-180" : ""}`} />
              </button>
              {langOpen && (
                <div className="absolute right-0 top-full mt-2 w-44 animate-pop-in overflow-hidden rounded-xl border border-line-soft bg-card py-1 shadow-[var(--shadow-lift)]">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => {
                        setLanguage(lang.code);
                        setLangOpen(false);
                      }}
                      className={`w-full px-4 py-2.5 text-left text-sm transition-colors hover:bg-sand ${
                        language === lang.code ? "bg-sand font-semibold text-slate-900" : "text-slate-600"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <Link
              to="/customize"
              className={`flex items-center gap-2 rounded-full px-3 py-2.5 text-sm font-semibold transition-all lg:hidden ${
                solid ? "border border-line text-slate-900 hover:bg-sand" : "border border-white/40 text-white backdrop-blur-md hover:bg-white/10"
              }`}
              aria-label={t("customize")}
            >
              <Scissors className="h-4 w-4" />
              <span className="hidden sm:inline">{t("customize")}</span>
            </Link>

            <button
              onClick={openCart}
              className={`relative flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition-all active:scale-95 md:px-5 ${
                solid ? "bg-ink text-white hover:bg-slate-800" : "border border-white/10 bg-slate-900/80 text-white backdrop-blur-md hover:bg-slate-900"
              }`}
              aria-label={`${t("cart")} (${totalItems})`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">{t("cart")}</span>
              {totalItems > 0 && (
                <span key={totalItems} className="flex h-5 min-w-5 animate-pop-in items-center justify-center rounded-full bg-accent px-1 text-[11px] font-bold text-white">
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <div className="overlay" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-80 max-w-[85vw] animate-slide-in-left flex-col bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
              <span className="font-sans text-xl font-black tracking-tighter text-slate-900">Nish RW</span>
              <button onClick={() => setMobileOpen(false)} className="icon-btn" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-line-soft p-4 md:hidden">
              <SearchBar placeholder={t("search")} isTransparent={false} />
            </div>

            <nav className="flex-1 overflow-y-auto p-4">
              <div className="space-y-1">
                <Link to="/shop" className="flex items-center gap-3 rounded-xl px-3 py-3 font-medium text-slate-900 hover:bg-sand">
                  <ShoppingBag className="h-5 w-5 text-accent" /> {t("shop")}
                </Link>
                <Link to="/customize" className="flex items-center gap-3 rounded-xl px-3 py-3 font-medium text-slate-900 hover:bg-sand">
                  <Scissors className="h-5 w-5 text-accent" /> {t("customize")}
                </Link>
              </div>

              {categories.length > 0 && (
                <>
                  <p className="mb-2 mt-6 px-3 text-[11px] font-semibold uppercase tracking-widest text-slate-400">{t("categories")}</p>
                  <div className="space-y-1">
                    {categories.map((c) => (
                      <Link
                        key={c.id}
                        to={`/shop?category=${encodeURIComponent(c.name)}`}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-slate-700 hover:bg-sand hover:text-slate-900"
                      >
                        {c.image_url ? (
                          <img src={c.image_url} alt="" loading="lazy" className="h-8 w-8 rounded-full object-cover" />
                        ) : (
                          <span className="h-8 w-8 rounded-full bg-sand-strong" />
                        )}
                        {categoryLabel(c.name)}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </nav>

            <div className="border-t border-line-soft p-4">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                <Globe className="h-3.5 w-3.5" /> {t("language")}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => setLanguage(lang.code)}
                    className={`chip justify-center ${language === lang.code ? "chip-active" : ""}`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
