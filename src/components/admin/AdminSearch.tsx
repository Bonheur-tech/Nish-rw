import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Search, ShoppingBag, Package, X, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function AdminSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ orders: any[]; products: any[] }>({ orders: [], products: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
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
    async function adminSearch() {
      if (query.length < 2) {
        setResults({ orders: [], products: [] });
        return;
      }

      setIsLoading(true);

      const { data: orderData } = await supabase
        .from("orders")
        .select("id, customer_name, phone, total_amount")
        .or(`customer_name.ilike.%${query}%,phone.ilike.%${query}%`)
        .limit(3);

      const { data: productData } = await supabase
        .from("products")
        .select("id, name, category, images")
        .or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`)
        .limit(3);

      setResults({ orders: orderData || [], products: productData || [] });
      setIsLoading(false);
    }

    const timer = setTimeout(() => {
      adminSearch();
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const hasResults = results.orders.length > 0 || results.products.length > 0;
  const close = () => {
    setQuery("");
    setIsOpen(false);
  };

  return (
    <div className="relative w-full" ref={wrapperRef}>
      <div className="flex items-center rounded-full border border-[#E4DED5] bg-[#F4F1EC] px-4 py-2.5 transition-all focus-within:border-blue-400 focus-within:bg-[#FAF8F5] focus-within:ring-4 focus-within:ring-blue-500/10">
        <Search className="h-[18px] w-[18px] shrink-0 text-slate-400" />
        <input
          type="text"
          placeholder="Search orders or products..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="w-full border-none bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
        {isLoading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-slate-400" />
        ) : (
          query && (
            <button onClick={close} aria-label="Clear search" className="shrink-0 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600">
              <X className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {isOpen && query.length >= 2 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] shadow-2xl shadow-slate-900/10">
          {isLoading && !hasResults ? (
            <div className="p-5 text-center text-sm text-slate-400">Searching...</div>
          ) : !hasResults ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-slate-700">No results found</p>
              <p className="mt-1 text-xs text-slate-400">Nothing matched "{query}"</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              {results.orders.length > 0 && (
                <div>
                  <p className="bg-[#F4F1EC] px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Orders</p>
                  {results.orders.map((order) => (
                    <Link
                      key={order.id}
                      to="/admin/orders"
                      onClick={close}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#F4F1EC]"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <ShoppingBag className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{order.customer_name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {order.phone} · {Number(order.total_amount).toLocaleString()} RWF
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}

              {results.products.length > 0 && (
                <div>
                  <p className="bg-[#F4F1EC] px-4 py-2 text-[11px] font-semibold uppercase tracking-widest text-slate-400">Products</p>
                  {results.products.map((product) => (
                    <Link
                      key={product.id}
                      to={`/admin/product/${product.id}`}
                      onClick={close}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#F4F1EC]"
                    >
                      {product.images?.[0] ? (
                        <img src={product.images[0]} alt={product.name} className="h-9 w-9 rounded-xl border border-[#ECE7DF] object-cover" />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-800">{product.name}</p>
                        <p className="truncate text-xs text-slate-500">{product.category}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}