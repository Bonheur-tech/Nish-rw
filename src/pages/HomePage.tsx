import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useProducts } from "@/hooks/useProducts";
import { Phone, MapPin, Mouse, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useState, useMemo } from "react";
import { ContactModal } from "@/components/modals/ContactModal";
import { LocationModal } from "@/components/modals/LocationModal";
import { ProductCard } from "@/components/shop/ProductCard";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/lib/supabase";
import { useQuery } from "@tanstack/react-query";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}
const categories = [
  { name: "Men", image: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=100&q=80" },
  { name: "Women", image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=100&q=80" },
  { name: "Kids", image: "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=100&q=80" },
  { name: "Accessories", image: "https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?w=100&q=80" },
  { name: "Shoes", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=100&q=80" },
  { name: "Toys", image: "https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=100&q=80" },
  { name: "Bags", image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=100&q=80" },
  { name: "Baby care", image: "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=100&q=80" },
];

const ITEMS_PER_PAGE = 8;

export function HomePage() {
  const { t } = useLanguage();
  const { products: dbProducts } = useProducts();

  const [activeCategory, setActiveCategory] = useState("All");
  const [currentPage, setCurrentPage] = useState(1);
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isLocationOpen, setIsLocationOpen] = useState(false);

  const { data: galleryData = [] } = useQuery({
    queryKey: ["gallery"],
    queryFn: async () => {
      const { data } = await supabase.from("gallery").select("image_url").order("created_at", { ascending: true });
      return data || [];
    },
  });

  const galleryImages = galleryData.map((g: any) => g.image_url);
  const products = dbProducts || [];

  const getCategoryName = (cat: string) => {
    switch (cat) {
      case "Men": return t("filterMen");
      case "Women": return t("filterWomen");
      case "Kids": return t("filterKids");
      case "Accessories": return t("filterAcc");
      case "Shoes": return t("filterShoes");
      case "Toys": return t("filterToys");
      case "Bags": return t("filterBags");
      case "Baby care": return t("filterBaby");
      default: return cat;
    }
  };

  const filteredProducts = useMemo(() => {
    if (activeCategory === "All") return products;
    return products.filter((p: any) => p.category === activeCategory);
  }, [activeCategory, products]);

  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredProducts, currentPage]);

  const handleCategoryChange = (cat: string) => {
    setActiveCategory(cat);
    setCurrentPage(1);
  };
  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success("Subscribed successfully!");
  };

  const pill = (active: boolean) =>
    `flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-medium transition-all md:text-sm ${
      active
        ? "border-slate-900 bg-slate-900 text-white shadow-md shadow-slate-900/15"
        : "border-[#E4DED5] bg-[#FAF8F5] text-slate-600 hover:border-slate-300 hover:bg-[#F4F1EC]"
    }`;

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative flex min-h-[100dvh] w-full flex-col justify-center px-4 pb-16 pt-24 md:px-8">
        <div className="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600&q=80"
            alt="Background"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-900/70 via-slate-900/50 to-slate-900/30" />
        </div>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14">
          {/* Gallery card */}
          <div className="animate-fade-up mx-auto hidden w-full max-w-sm rounded-3xl border border-white/20 bg-white/10 p-4 shadow-2xl backdrop-blur-xl lg:ml-0 lg:block">
            <div className="grid grid-cols-3 gap-2">
              {galleryImages.length > 0 ? (
                galleryImages.slice(0, 6).map((img: string, i: number) => (
                  <a
                    key={i}
                    href="https://www.instagram.com/nish_rw/"
                    target="_blank"
                    rel="noreferrer"
                    className="group relative block aspect-square overflow-hidden rounded-xl bg-slate-800"
                  >
                    <img
                      src={img}
                      alt={`Gallery ${i + 1}`}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                      <InstagramIcon className="h-5 w-5 text-white" />
                    </div>
                  </a>
                ))
              ) : (
                <div className="col-span-3 py-10 text-center text-sm text-white/50">No images in gallery yet.</div>
              )}
            </div>
            <div className="mt-4 flex items-center justify-between px-2">
              <span className="text-sm font-bold text-white/90">@nish_rw</span>
              <a
                href="https://www.instagram.com/nish_rw/"
                target="_blank"
                rel="noreferrer"
                className="text-xs text-white/60 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                Follow on Instagram
              </a>
            </div>
            <Link
              to="/shop"
              className="mt-4 block w-full rounded-full bg-accent px-8 py-3 text-center text-sm font-bold uppercase tracking-wider text-white shadow-lg transition-all hover:scale-[1.02] hover:opacity-90"
            >
              {t("exploreShop")}
            </Link>
          </div>

          {/* Intro card */}
          <div
            className="animate-fade-up w-full rounded-3xl border border-white/10 bg-[#1c2733]/90 p-6 shadow-2xl backdrop-blur-md md:p-10"
            style={{ animationDelay: "0.2s" }}
          >
            <h1 className="mb-4 font-sans text-3xl font-black leading-[1.1] tracking-tight text-white md:text-5xl">
              {t("welcome")} <br /> {t("brand")}
            </h1>
            <p className="mb-7 text-sm font-light leading-relaxed text-slate-300 md:text-base">{t("heroDesc")}</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                onClick={() => setIsContactOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#FAF8F5] px-6 py-3 text-sm font-semibold text-slate-900 transition-colors hover:bg-[#E9E4DC] sm:w-auto"
              >
                <Phone className="h-4 w-4" /> {t("contactBtn")}
              </button>
              <button
                onClick={() => setIsLocationOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 sm:w-auto"
              >
                <MapPin className="h-4 w-4" /> {t("locationBtn")}
              </button>
            </div>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 animate-bounce flex-col items-center gap-1 opacity-70">
          <Mouse className="h-5 w-5 text-white" />
          <span className="text-[10px] font-medium uppercase tracking-widest text-white">{t("scroll")}</span>
        </div>
      </section>

      {/* Products */}
      <section className="relative min-h-screen">
        <div className="sticky top-[72px] z-30 border-b border-[#E4DED5]/70 bg-background py-3 shadow-sm">
          <div className="no-scrollbar w-full overflow-x-auto px-3 md:px-6">
            <div className="mx-auto flex w-full max-w-7xl min-w-max items-center gap-2 md:justify-center">
              <button onClick={() => handleCategoryChange("All")} className={pill(activeCategory === "All")}>
                {t("filterAll")}
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  onClick={() => handleCategoryChange(cat.name)}
                  className={pill(activeCategory === cat.name)}
                >
                  <img src={cat.image} alt="" className="h-5 w-5 rounded-full object-cover" />
                  {getCategoryName(cat.name)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-10">
          <div className="mb-8">
            <h2 className="font-serif text-2xl md:text-3xl">
              {activeCategory === "All" ? t("allProducts") : getCategoryName(activeCategory)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t("showing")} {paginatedProducts.length} {t("of")} {filteredProducts.length} {t("items")}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 xl:grid-cols-4">
            {paginatedProducts.map((product: any) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-16 flex items-center justify-center gap-2">
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                aria-label="Previous page"
                className="rounded-full border border-[#E4DED5] p-2.5 transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentPage(i + 1)}
                  className={`h-10 w-10 rounded-full text-sm font-medium transition-colors ${
                    currentPage === i + 1 ? "bg-slate-900 text-white shadow-md" : "text-slate-600 hover:bg-muted"
                  }`}
                >
                  {i + 1}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                className="rounded-full border border-[#E4DED5] p-2.5 transition-colors hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Newsletter */}
      <section className="mt-12 bg-muted py-16 md:py-24">
        <div className="mx-auto max-w-xl px-4 text-center">
          <h2 className="mb-4 font-serif text-2xl md:text-3xl">{t("stayInLoop")}</h2>
          <p className="mb-8 text-sm text-muted-foreground">{t("newsletterDesc")}</p>
          <form onSubmit={handleSubscribe} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="email"
              placeholder={t("emailPlaceholder")}
              required
              className="flex-1 rounded-full border border-[#E4DED5] bg-background px-5 py-3.5 text-sm outline-none transition-all focus:border-slate-400 focus:ring-4 focus:ring-slate-900/5"
            />
            <Button
              type="submit"
              className="h-auto rounded-full bg-slate-900 px-8 py-3.5 text-white transition-colors hover:bg-slate-800"
            >
              {t("subscribe")}
            </Button>
          </form>
        </div>
      </section>

      <ContactModal isOpen={isContactOpen} onClose={() => setIsContactOpen(false)} />
      <LocationModal isOpen={isLocationOpen} onClose={() => setIsLocationOpen(false)} />
    </div>
  );
}