import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { formatPrice } from "@/lib/utils";

/** Instant product search over the cached catalogue (no request per keystroke). */
export function SearchBar({ placeholder, isTransparent }: { placeholder: string; isTransparent: boolean }) {
  const { products } = useProducts();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const deferred = useDeferredValue(query.trim().toLowerCase());

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const results = useMemo(() => {
    if (deferred.length < 2) return [];
    return products
      .filter((p) =>
        [p.name, p.category, p.description].some((field) => field?.toLowerCase().includes(deferred))
      )
      .slice(0, 8);
  }, [deferred, products]);

  const close = () => {
    setQuery("");
    setIsOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + results.length) % results.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      navigate(`/product/${results[active].id}`);
      close();
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="relative w-full max-w-xl" ref={wrapperRef}>
      <div
        className={`flex items-center rounded-full px-4 py-2.5 transition-all ${
          isTransparent
            ? "border border-white/20 bg-white/10 backdrop-blur-md focus-within:bg-white/20"
            : "border border-transparent bg-sand-strong focus-within:border-accent focus-within:bg-card focus-within:ring-4 focus-within:ring-accent/15"
        }`}
      >
        <Search className={`h-[18px] w-[18px] shrink-0 ${isTransparent ? "text-white/70" : "text-slate-400"}`} />
        <input
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setActive(0);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={onKeyDown}
          aria-label={placeholder}
          className={`w-full border-none bg-transparent px-3 text-sm outline-none [&::-webkit-search-cancel-button]:hidden ${
            isTransparent ? "text-white placeholder:text-white/70" : "text-slate-900 placeholder:text-slate-400"
          }`}
        />
        {query && (
          <button onClick={close} aria-label="Clear search" className={isTransparent ? "text-white/70 hover:text-white" : "text-slate-400 hover:text-slate-700"}>
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && deferred.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 animate-pop-in overflow-hidden rounded-2xl border border-line-soft bg-card shadow-[var(--shadow-lift)]">
          {results.length === 0 ? (
            <div className="p-5 text-center text-sm text-slate-500">No products found for "{query}"</div>
          ) : (
            <div className="max-h-96 overflow-y-auto py-1">
              {results.map((product, i) => (
                <Link
                  key={product.id}
                  to={`/product/${product.id}`}
                  onClick={close}
                  onMouseEnter={() => setActive(i)}
                  className={`flex items-center gap-3 px-3 py-2.5 transition-colors ${i === active ? "bg-sand" : ""}`}
                >
                  <img src={product.images?.[0]} alt="" loading="lazy" className="h-14 w-12 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-500">
                      {product.category} · <span className="font-semibold text-slate-700">{formatPrice(product.price)}</span>
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
