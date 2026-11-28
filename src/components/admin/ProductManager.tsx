import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Trash2, Plus, X, Upload, Loader2, PackageOpen } from "lucide-react";
import { useNavigate } from "react-router-dom";

const CATEGORIES = ["Men", "Women", "Kids", "Accessories", "Shoes", "Toys", "Bags", "Baby care"];

const inputClass =
  "w-full rounded-xl border border-[#E4DED5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

export function ProductManager({ category }: { category: string }) {
  const [products, setProducts] = useState<any[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const emptyForm = () => ({
    name: "",
    price: "",
    category: category === "All" ? "Women" : category,
    images: [] as string[],
    stock: "10",
    description: "",
    colors: "Black, White",
    sizes: "S, M, L, XL",
  });

  const [form, setForm] = useState(emptyForm());

  const fetchProducts = async () => {
    let query = supabase.from("products").select("*").order("created_at", { ascending: false });
    if (category !== "All") query = query.eq("category", category);
    const { data } = await query;
    if (data) setProducts(data);
  };

  useEffect(() => {
    fetchProducts();
  }, [category]);

  const openModal = () => {
    setForm(emptyForm());
    setIsAdding(true);
  };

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

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    const newImages = [...form.images];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileName = `product-${Math.random()}-${Date.now()}.${file.name.split(".").pop()}`;
      const { error } = await supabase.storage.from("products").upload(fileName, file);
      if (!error) {
        const { data } = supabase.storage.from("products").getPublicUrl(fileName);
        newImages.push(data.publicUrl);
      } else {
        toast.error(`Error uploading ${file.name}`);
      }
    }
    setForm({ ...form, images: newImages });
    setUploading(false);
    e.target.value = "";
    toast.success("Images uploaded!");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const colorArray = form.colors.split(",").map((c) => c.trim()).filter((c) => c !== "");

    const { error } = await supabase.from("products").insert([
      {
        name: form.name,
        price: Number(form.price),
        category: form.category,
        images:
          form.images.length > 0
            ? form.images
            : ["https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=400"],
        sizes: form.sizes.split(",").map((s) => s.trim()).filter((s) => s !== ""),
        colors: colorArray,
        stock: Number(form.stock),
        description: form.description,
        featured: true,
      },
    ]);

    setSaving(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Product added!");
      setIsAdding(false);
      fetchProducts();
    }
  };

  const stockBadge = (stock: number) => {
    if (stock <= 0) return "bg-red-50 text-red-700 ring-red-600/20";
    if (stock <= 5) return "bg-amber-50 text-amber-700 ring-amber-600/20";
    return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
  };

  return (
    <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {category === "All" ? "All Products" : `${category} Products`}
            </h2>
            <span className="rounded-full bg-[#E9E4DC] px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {products.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">Click a product to view or edit its details.</p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-[#ECE7DF]">
        <table className="w-full text-left">
          <thead className="bg-[#F4F1EC]/80">
            <tr className="text-[11px] uppercase tracking-widest text-slate-400">
              <th className="px-4 py-3 font-semibold">Images</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 font-semibold">Stock</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECE7DF]">
            {products.map((p) => (
              <tr
                key={p.id}
                onClick={() => navigate(`/admin/product/${p.id}`)}
                className="cursor-pointer transition-colors hover:bg-[#F4F1EC]/70"
              >
                <td className="px-4 py-3">
                  <div className="flex -space-x-2">
                    {p.images?.slice(0, 3).map((img: string, i: number) => (
                      <img
                        key={i}
                        src={img}
                        alt=""
                        className="h-12 w-10 rounded-lg border-2 border-[#FAF8F5] object-cover shadow-sm"
                      />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-medium text-slate-900">{p.name}</td>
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
            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="py-14 text-center">
                  <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#E9E4DC] text-slate-400">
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
      {isAdding && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setIsAdding(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#FAF8F5] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#ECE7DF] bg-[#FAF8F5] px-6 py-4">
              <div>
                <h3 className="font-semibold tracking-tight text-slate-900">Add New Product</h3>
                <p className="text-xs text-slate-400">Fill in the details below</p>
              </div>
              <button
                onClick={() => setIsAdding(false)}
                aria-label="Close"
                className="rounded-full p-2 text-slate-500 transition-colors hover:bg-[#E9E4DC] hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Product Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Summer Dress"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Price (RWF)</label>
                  <input
                    type="number"
                    placeholder="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className={inputClass}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Stock</label>
                  <input
                    type="number"
                    placeholder="10"
                    required
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass}>Available Sizes</label>
                <input
                  type="text"
                  placeholder="e.g. S, M, L, XL"
                  required
                  value={form.sizes}
                  onChange={(e) => setForm({ ...form, sizes: e.target.value })}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-slate-400">Separate sizes with commas.</p>
              </div>

              <div>
                <label className={labelClass}>Available Colors</label>
                <input
                  type="text"
                  placeholder="e.g. Red, Blue, Green, Black"
                  required
                  value={form.colors}
                  onChange={(e) => setForm({ ...form, colors: e.target.value })}
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-slate-400">Separate colors with commas.</p>
              </div>

              <div>
                <label className={labelClass}>Description</label>
                <textarea
                  placeholder="Describe the product..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className={inputClass}
                  rows={3}
                />
              </div>

              <div>
                <label className={labelClass}>Product Images</label>
                {form.images.length > 0 && (
                  <div className="mb-3 flex flex-wrap gap-2.5">
                    {form.images.map((img, i) => (
                      <div key={i} className="relative h-20 w-16">
                        <img src={img} alt="" className="h-full w-full rounded-lg border border-[#E4DED5] object-cover" />
                        <button
                          type="button"
                          aria-label="Remove image"
                          onClick={() => setForm({ ...form, images: form.images.filter((_, idx) => idx !== i) })}
                          className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900 p-0.5 text-white shadow transition-colors hover:bg-red-500"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label
                  className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[#E4DED5] bg-[#F4F1EC]/50 px-4 py-6 text-center transition-colors hover:border-slate-300 hover:bg-[#F4F1EC] ${
                    uploading ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                    className="sr-only"
                  />
                  {uploading ? (
                    <Loader2 className="mb-2 h-6 w-6 animate-spin text-slate-400" />
                  ) : (
                    <Upload className="mb-2 h-6 w-6 text-slate-400" />
                  )}
                  <p className="text-sm font-medium text-slate-700">
                    {uploading ? "Uploading..." : "Click to upload images"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">PNG, JPG or WEBP. You can select several.</p>
                </label>
              </div>

              <button
                type="submit"
                disabled={uploading || saving}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : uploading ? "Wait for upload..." : "Create Product"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}