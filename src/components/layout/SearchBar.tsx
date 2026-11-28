import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { formatPrice } from "@/lib/utils";

export function SearchBar({ placeholder, isTransparent }: { placeholder: string, isTransparent: boolean }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<any[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    async function searchProducts() {
      if (query.length < 2) {
        setResults([]);
        return;
      }
      
      setIsLoading(true);
      // Search name, description, OR category
      const { data } = await supabase
        .from("products")
        .select("id, name, price, images, category, description")
        .or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`)
        .limit(6);
      
      if (data) setResults(data);
      setIsLoading(false);
    }
    
    const timer = setTimeout(() => {
      searchProducts();
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="relative w-full max-w-xl" ref={wrapperRef}>
      <div className={`flex items-center rounded-full px-4 py-2 transition-colors ${
        isTransparent ? "bg-white/10 backdrop-blur-md border border-white/20" : "bg-[#E9E4DC]"
      }`}>
        <Search className={`w-5 h-5 shrink-0 ${isTransparent ? "text-white/70" : "text-slate-400"}`} />
        <input 
          type="search" 
          placeholder={placeholder} 
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIsOpen(true); }}
          onFocus={() => setIsOpen(true)}
          className={`bg-transparent border-none outline-none text-sm w-full px-3 ${
            isTransparent ? "text-white placeholder:text-white/70" : "text-slate-900 placeholder:text-slate-400"
          }`}
        />
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-[#FAF8F5] rounded-xl shadow-xl border border-[#ECE7DF] overflow-hidden z-50">
          {isLoading ? (
            <div className="p-4 text-sm text-slate-500 text-center animate-pulse">...</div>
          ) : results.length === 0 ? (
            <div className="p-4 text-sm text-slate-500 text-center">No products found for "{query}"</div>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {results.map(product => (
                <Link 
                  key={product.id} 
                  to={`/product/${product.id}`}
                  onClick={() => { setQuery(""); setIsOpen(false); }}
                  className="flex items-center gap-3 p-3 hover:bg-[#F4F1EC] transition-colors border-b border-slate-50 last:border-none"
                >
                  <img src={product.images?.[0]} alt={product.name} className="w-12 h-14 object-cover rounded" />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{product.name}</p>
                    <p className="text-xs text-slate-500">{product.category} • {formatPrice(product.price)}</p>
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