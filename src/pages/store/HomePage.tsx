import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Mouse, Scissors } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { ProductGrid } from "@/components/shop/ProductGrid";
import { useStoreSettings } from "@/hooks/useStoreSettings";
import { useProducts } from "@/hooks/useProducts";
import { useGallery } from "@/hooks/useStoreContent";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCategories, useCategoryLabel } from "@/hooks/useCategories";
import { whatsappUrl } from "@/lib/whatsapp";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

const ITEMS_PER_PAGE = 16; // 4 rows of 4
const INSTAGRAM = "https://www.instagram.com/nish_rw/";

// The map (Leaflet) is heavy, so it only downloads when someone opens "Our location".
const LocationModal = lazy(() => import("@/components/modals/LocationModal").then((m) => ({ default: m.LocationModal })));

export function HomePage() {
  const { t } = useLanguage();
  const { products, loading } = useProducts();
  const { categories } = useCategories();
  const { images: gallery } = useGallery();
  const { whatsapp, whatsappReady } = useStoreSettings();
  const getCategoryName = useCategoryLabel();

  const [activeCategory, setActiveCategory] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const galleryImages = gallery.map((g) => g.image_url);

  const filteredProducts = useMemo(
    () => (activeCategory === "All" ? products : products.filter((p) => p.category === activeCategory)),
    [activeCategory, products],
  );
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };

  const pill = (active: boolean) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold transition-all duration-200 md:text-sm ${
      active
        ? "border-navy bg-navy text-white shadow-lg shadow-slate-900/20"
        : "border-line bg-card/80 text-slate-600 hover:-translate-y-0.5 hover:border-accent/50 hover:bg-card hover:text-slate-900 hover:shadow-md"
    }`;

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative flex min-h-[100dvh] w-full flex-col justify-center overflow-hidden px-4 pb-16 pt-24 md:px-8">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&q=75&auto=format"
            srcSet="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=768&q=70&auto=format 768w, https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1280&q=75&auto=format 1280w, https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1920&q=75&auto=format 1920w"
            sizes="100vw"
            alt=""
            fetchPriority="high"
            decoding="async"
            className="h-full w-full scale-105 object-cover"
          />
          {/* Deeper, warmer overlay with a soft gold glow */}
          <div className="absolute inset-0 bg-gradient-to-br from-navy/85 via-navy/60 to-navy/30" />
          <div className="absolute -right-32 top-1/4 h-[28rem] w-[28rem] rounded-full bg-accent/25 blur-[120px]" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
          {/* Gallery card */}
          <div className="animate-fade-up mx-auto hidden w-full max-w-sm rounded-[2rem] border border-white/20 bg-white/10 p-4 shadow-2xl ring-1 ring-white/10 backdrop-blur-2xl lg:ml-0 lg:block">
            <div className="grid grid-cols-3 gap-2">
              {galleryImages.length > 0 ? (
                galleryImages.slice(0, 6).map((img, i) => (
                  <a key={i} href={INSTAGRAM} target="_blank" rel="noreferrer" className="group relative block aspect-square overflow-hidden rounded-2xl bg-slate-800">
                    <img
                      src={img}
                      alt={`Gallery ${i + 1}`}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-navy/50 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                      <InstagramIcon className="h-5 w-5 text-white" />
                    </div>
                  </a>
                ))
              ) : (
                <div className="col-span-3 py-10 text-center text-sm text-white/50">No images in gallery yet.</div>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between px-2">
              <span className="flex items-center gap-2 text-sm font-bold text-white/90">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600">
                  <InstagramIcon className="h-3.5 w-3.5 text-white" />
                </span>
                @nish_rw
              </span>
              <a
                href={INSTAGRAM}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-white/60 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                Follow on Instagram
              </a>
            </div>
            <Link
              to="/shop"
              className="group mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-accent px-8 py-3 text-center text-sm font-bold uppercase tracking-wider text-white shadow-lg shadow-accent/30 transition-all hover:-translate-y-0.5 hover:bg-accent-dark hover:shadow-xl"
            >
              {t("exploreShop")}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/customize"
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-white/10 px-8 py-3 text-center text-sm font-bold uppercase tracking-wider text-white backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/20"
            >
              <Scissors className="h-4 w-4" /> {t("customizeCta")}
            </Link>
          </div>

          {/* Intro card */}
          <div
            className="animate-fade-up relative w-full overflow-hidden rounded-[2rem] border border-white/10 bg-navy/85 p-6 shadow-2xl ring-1 ring-white/5 backdrop-blur-xl md:p-10"
            style={{ animationDelay: "0.2s" }}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />

            <span className="relative mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-white/80">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {t("heroEyebrow")}
            </span>

            <h1 className="relative mb-4 font-sans text-3xl font-black leading-[1.1] tracking-tight text-white md:text-5xl">
              {t("welcome")} <br />
              <span className="bg-gradient-to-r from-accent via-[#EBD7B2] to-accent bg-clip-text text-transparent">{t("brand")}</span>
            </h1>
            <p className="relative mb-7 text-sm font-light leading-relaxed text-slate-300 md:text-base">{t("heroDesc")}</p>
            <div className="relative flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setIsLocationOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-card px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-white sm:w-auto"
              >
                <MapPin className="h-4 w-4 text-accent-dark" /> {t("locationBtn")}
              </button>
            </div>

            {/* On phones/tablets the gallery card is hidden, so offer its main actions here. */}
            <div className="relative mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-2 lg:hidden">
              <Link to="/shop" className="btn-accent rounded-full py-3 text-sm uppercase tracking-wider">
                {t("exploreShop")} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/customize" className="btn rounded-full border border-white/30 bg-white/10 py-3 text-sm uppercase tracking-wider text-white hover:bg-white/20">
                <Scissors className="h-4 w-4" /> {t("customize")}
              </Link>
            </div>
          </div>
        </div>

        <a
          href="#products"
          className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 animate-bounce flex-col items-center gap-1 text-slate-600 opacity-80 transition-opacity hover:opacity-100"
        >
          <Mouse className="h-5 w-5" />
          <span className="text-[10px] font-semibold uppercase tracking-widest">{t("scroll")}</span>
        </a>
      </section>

      {/* Products */}
      <section id="products" className="relative min-h-screen scroll-mt-16">
        <div className="sticky top-[65px] z-30 border-b border-line/70 bg-background/80 py-3 backdrop-blur-xl">
          <div className="no-scrollbar w-full overflow-x-auto px-3 md:px-6">
            <div className="mx-auto flex w-full max-w-7xl min-w-max items-center gap-2 md:justify-center">
              <button onClick={() => handleCategoryChange("All")} className={pill(activeCategory === "All")}>
                {t("filterAll")}
              </button>
              {categories.map((cat) => (
                <button key={cat.id} onClick={() => handleCategoryChange(cat.name)} className={pill(activeCategory === cat.name)}>
                  {cat.image_url && <img src={cat.image_url} alt="" className="h-5 w-5 rounded-full object-cover ring-2 ring-white" />}
                  {getCategoryName(cat.name)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-10 md:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-accent-dark">{t("theCollection")}</p>
              <h2 className="mt-1 font-sans text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">
                {activeCategory === "All" ? t("allProducts") : getCategoryName(activeCategory)}
              </h2>
            </div>
            <p className="rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-slate-500 shadow-sm">
              {t("showing")} {loading ? "…" : paginatedProducts.length} {t("of")} {filteredProducts.length} {t("items")}
            </p>
          </div>

          <ProductGrid products={paginatedProducts} loading={loading} skeletons={ITEMS_PER_PAGE} />

          {totalPages > 1 && (
            <div className="mt-16 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="rounded-full border border-line bg-card p-2.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:opacity-30 disabled:hover:translate-y-0"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setCurrentPage(i + 1);
                    document.getElementById("products")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`h-10 w-10 rounded-full text-sm font-semibold transition-all ${
                    currentPage === i + 1 ? "bg-navy text-white shadow-lg shadow-slate-900/20" : "text-slate-600 hover:bg-card hover:shadow-sm"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="rounded-full border border-line bg-card p-2.5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md disabled:opacity-30 disabled:hover:translate-y-0"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Stay in the loop (WhatsApp) */}
      <section className="relative mt-12 overflow-hidden bg-muted py-16 md:py-24">
        <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-[#25D366]/10 blur-3xl" />
        <div className="relative mx-auto max-w-xl px-4 text-center">
          <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#25D366] text-white shadow-lg shadow-[#25D366]/30">
            <WhatsAppIcon className="h-7 w-7" />
          </span>
          <h2 className="mb-4 font-sans text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">{t("stayInLoop")}</h2>
          <p className="mb-8 text-sm text-muted-foreground">{t("waLoopDesc")}</p>
          <a
            href={whatsappUrl(whatsapp, t("waLoopMsg"))}
            onClick={(e) => !whatsappReady && e.preventDefault()}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-8 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#25D366]/25 transition-all hover:-translate-y-0.5 hover:bg-[#1EBE5A]"
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t("waLoopBtn")}
          </a>
        </div>
      </section>

      {isLocationOpen && (
        <Suspense fallback={null}>
          <LocationModal isOpen={isLocationOpen} onClose={() => setIsLocationOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
