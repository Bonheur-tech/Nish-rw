import { useQueryClient } from "@tanstack/react-query";
import { useProducts } from "@/hooks/useProducts";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Trash2, Plus, PackageOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";


export function ProductManager({ category }: { category: string }) {
  const queryClient = useQueryClient();
  const { products: allProducts, loading } = useProducts();
  const products = category === "All" ? allProducts : allProducts.filter((p) => p.category === category);
  const navigate = useNavigate();

  // Realtime also refreshes this, but refetch right away so the admin sees their own change instantly.
  const fetchProducts = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  // New products are added on the Manage page, which has the colour × size stock grid.
  const openModal = () => navigate(`/admin/manage?new=1${category !== "All" ? `&category=${encodeURIComponent(category)}` : ""}`);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm("Delete this product?")) return;
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Product deleted");
      fetchProducts();
    }
  };

  const stockBadge = (stock: number) => {
    if (stock <= 0) return "bg-red-50 text-red-700 ring-red-600/20";
    if (stock <= 5) return "bg-amber-50 text-amber-700 ring-amber-600/20";
    return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  };

  return (
    <div className="card p-4 sm:p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {category === "All" ? "All Products" : `${category} Products`}
            </h2>
            <span className="rounded-full bg-sand-strong px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {products.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Click a product to view or edit its details.</p>
        </div>
        <button
          onClick={openModal}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-line-soft">
        <table className="w-full text-left">
          <thead className="bg-sand/80">
            <tr className="text-[11px] uppercase tracking-widest text-slate-400">
              <th className="px-3 py-3 font-semibold sm:px-4">Product</th>
              <th className="hidden px-4 py-3 font-semibold sm:table-cell">Name</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 font-semibold">Stock</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {products.map((p) => (
              <tr
                key={p.id}
                onClick={() => navigate(`/admin/product/${p.id}`)}
                className="cursor-pointer transition-colors hover:bg-sand/70"
              >
                <td className="px-3 py-3 sm:px-4">
                  <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {p.images?.slice(0, 3).map((img: string, i: number) => (
                      <img
                        key={i}
                        src={img}
                        alt=""
                        className="h-12 w-10 rounded-lg border-2 border-card object-cover shadow-sm"
                      />
                    ))}
                  </div>
                  <span className="min-w-0 truncate text-sm font-medium text-slate-900 sm:hidden">{p.name}</span>
                  </div>
                </td>
                <td className="hidden px-4 py-3 text-sm font-medium text-slate-900 sm:table-cell">{p.name}</td>
                <td className="px-4 py-3 text-sm font-semibold text-slate-900">
                  {Number(p.price).toLocaleString()} <span className="font-normal text-slate-400">RWF</span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${stockBadge(
                      Number(p.stock)
                    )}`}
                  >
                    {p.stock}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={(e) => handleDelete(e, p.id)}
                    aria-label="Delete product"
                    className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {loading &&
              [0, 1, 2].map((i) => (
                <tr key={i}>
                  <td colSpan={5} className="px-4 py-3">
                    <div className="skeleton h-12 w-full" />
                  </td>
                </tr>
              ))}
            {!loading && products.length === 0 && (
              <tr>
                <td colSpan={5} className="py-14 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-sand-strong text-slate-400">
                    <PackageOpen className="h-6 w-6" />
                  </div>
                  <p className="text-sm font-medium text-slate-700">No products yet</p>
                  <p className="mt-1 text-xs text-slate-400">Click "Add Product" to create your first one.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
    </div>
  );
}