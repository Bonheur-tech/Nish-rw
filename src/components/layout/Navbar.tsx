import { Link, useLocation } from "react-router-dom";
import { useCartStore } from "@/store/cart-store";
import { ShoppingBag, Globe, ChevronDown, Menu } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { SearchBar } from "./SearchBar";

export function Navbar() {
  const totalItems = useCartStore((s) => s.totalItems());
  const openCart = useCartStore((s) => s.openCart);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const { language, setLanguage, t } = useLanguage();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const location = useLocation();
  const forceWhite = location.pathname.startsWith("/admin") || location.pathname.startsWith("/product") || location.pathname.startsWith("/shop") || location.pathname.startsWith("/checkout");
  const useWhiteBackground = isScrolled || forceWhite;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setLangOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const categories = [
    { name: t("filterMen"), path: "Men" },
    { name: t("filterWomen"), path: "Women" },
    { name: t("filterKids"), path: "Kids" },
    { name: t("filterAcc"), path: "Accessories" },
  ];

  const languages = [
    { code: "en", label: "English" },
    { code: "rw", label: "Kinyarwanda" },
  ];

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${useWhiteBackground ? "bg-[#FAF8F5] shadow-sm py-3" : "bg-transparent py-5"}`}>
      <div className="max-w-[1400px] mx-auto px-4 md:px-6 flex items-center justify-between gap-4">
        
        <button className={`md:hidden p-2 ${useWhiteBackground ? "text-foreground" : "text-white"}`} onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          <Menu className="w-6 h-6" />
        </button>

        <Link to="/" className="flex items-center gap-2 shrink-0">
          <span className={`font-sans font-black text-2xl tracking-tighter transition-colors ${useWhiteBackground ? "text-slate-900" : "text-white"}`}>
            Nish RW
          </span>
        </Link>

        {!location.pathname.startsWith("/admin") && (
          <>
            <div className="hidden md:flex flex-1 justify-center">
              {/* Pass the transparency state to the search bar */}
              <SearchBar placeholder={t("search")} isTransparent={!useWhiteBackground} />
            </div>

            <div className="flex items-center gap-3 md:gap-5 relative">
              <div className="relative" ref={dropdownRef}>
                <button onClick={() => setLangOpen(!langOpen)} className={`hidden md:flex items-center gap-1.5 text-sm font-medium transition-colors ${useWhiteBackground ? "text-slate-600 hover:text-slate-900" : "text-white/90 hover:text-white"}`}>
                  <Globe className="w-4 h-4" /> <span className="uppercase">{language}</span> <ChevronDown className={`w-3 h-3 transition-transform ${langOpen ? "rotate-180" : ""}`} />
                </button>
                {langOpen && (
                  <div className="absolute top-full right-0 mt-2 w-40 bg-[#FAF8F5] rounded-xl shadow-xl border border-[#ECE7DF] overflow-hidden py-1">
                    {languages.map((lang) => (
                      <button key={lang.code} onClick={() => { setLanguage(lang.code as any); setLangOpen(false); }} className={`w-full text-left px-4 py-2.5 text-sm hover:bg-[#F4F1EC] transition-colors ${language === lang.code ? "text-slate-900 font-bold bg-[#F4F1EC]" : "text-slate-600"}`}>
                        {lang.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button onClick={openCart} className={`flex items-center gap-2 px-4 md:px-5 py-2.5 rounded-full font-medium transition-all ${useWhiteBackground ? "bg-slate-900 text-white hover:bg-slate-800" : "bg-slate-900/80 backdrop-blur-md text-white border border-white/10 hover:bg-slate-900"}`}>
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">{t("cart")}</span>
                <span className="bg-[#FAF8F5] text-slate-900 text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center ml-1">{totalItems}</span>
              </button>
            </div>
          </>
        )}
      </div>

      {mobileMenuOpen && (
        <nav className={`md:hidden absolute top-full left-0 w-full px-4 py-4 space-y-4 shadow-xl border-t ${useWhiteBackground ? "bg-[#FAF8F5] border-[#ECE7DF]" : "bg-slate-900/95 backdrop-blur-md border-white/10"}`}>
          {categories.map((cat) => (
            <Link key={cat.path} to={`/shop?category=${encodeURIComponent(cat.path)}`} className={`block text-base font-medium ${useWhiteBackground ? "text-slate-900" : "text-white"}`} onClick={() => setMobileMenuOpen(false)}>
              {cat.name}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}