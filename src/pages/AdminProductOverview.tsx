import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Sidebar } from "@/components/admin/Sidebar";
import { toast } from "sonner";
import { ArrowLeft, Save, Upload, X, Loader2, RefreshCw } from "lucide-react";

const CATEGORIES = ["Men", "Women", "Kids", "Accessories", "Shoes", "Toys", "Bags", "Baby care"];

const inputClass =
  "w-full rounded-xl border border-[#E4DED5] bg-[#FAF8F5] px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10";
const labelClass = "mb-1.5 block text-sm font-medium text-slate-700";

async function uploadFile(file: File): Promise<string | null> {
  const fileName = `product-${Date.now()}-${Math.random()}.${file.name.split(".").pop()}`;
  const { error } = await supabase.storage.from("products").upload(fileName, file);
  if (error) return null;
  const { data } = supabase.storage.from("products").getPublicUrl(fileName);
  return data.publicUrl;
}

export function AdminProductOverview() {
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [product, setProduct] = useState<any>(null);

  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [stock, setStock] = useState("");
  const [colors, setColors] = useState("");
  const [sizes, setSizes] = useState("");
  const [images, setImages] = useState<string[]>([]);

  useEffect(() => {
    async function fetchProduct() {
      const { data } = await supabase.from("products").select("*").eq("id", id).single();
      if (data) {
        setProduct(data);
        setName(data.name);
        setPrice(data.price.toString());
        setCategory(data.category);
        setDescription(data.description || "");
        setStock(data.stock.toString());
        setColors(data.colors ? data.colors.join(", ") : "Black, White");
        setSizes(data.sizes ? data.sizes.join(", ") : "S, M, L, XL");
        setImages(data.images || []);
      }
      setLoading(false);
    }
    fetchProduct();
  }, [id]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);

    let added = 0;
    for (let i = 0; i < files.length; i++) {
      const url = await uploadFile(files[i]);
      if (url) {
        setImages((prev) => [...prev, url]);
        added++;
      } else {
        toast.error(`Error uploading ${files[i].name}`);
      }
    }
    setUploading(false);
    e.target.value = "";
    if (added > 0) toast.success("Images uploaded! Click Save Changes to keep them.");
  };

  // Replace one image in place, keeping its position
  const handleReplaceImage = async (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setReplacingIndex(index);
    const url = await uploadFile(file);
    setReplacingIndex(null);
    if (!url) return toast.error(`Error uploading ${file.name}`);
    setImages((prev) => prev.map((img, i) => (i === index ? url : img)));
    toast.success("Image replaced! Click Save Changes to keep it.");
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setImages((prev) => prev.filter((_, index) => index !== indexToRemove));
  };

  const handleSave = async () => {
    setSaving(true);
    const colorsArray = colors.split(",").map((c) => c.trim()).filter((c) => c !== "");
    const sizesArray = sizes.split(",").map((s) => s.trim()).filter((s) => s !== "");

    const { error } = await supabase
      .from("products")
      .update({
        name,
        price: Number(price),
        category,
        description,
        stock: Number(stock),
        colors: colorsArray,
        sizes: sizesArray,
        images,
      })
      .eq("id", id);

    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Product updated successfully!");
  };

  if (loading)
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F0ECE6]">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );

  if (!product)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-[#F0ECE6] text-center">
        <p className="text-sm font-medium text-slate-700">Product not found.</p>
        <Link to="/admin/dashboard" className="text-sm font-semibold text-blue-600 hover:underline">
          Go back to dashboard
        </Link>
      </div>
    );

  const busy = saving || uploading || replacingIndex !== null;

  return (
    <div className="min-h-screen bg-[#F0ECE6]">
      <AdminHeader />
      <div className="flex pt-20">
        <Sidebar />
        <main className="h-[calc(100vh-5rem)] w-full flex-1 overflow-y-auto p-4 lg:ml-64 lg:p-8">
          <Link
            to="/admin/dashboard"
            className="group mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" /> Back to Dashboard
          </Link>

          <div className="max-w-5xl rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm lg:p-8">
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">Edit Product</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">{product.name}</h1>
              </div>
              <button
                onClick={handleSave}
                disabled={busy}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>Product Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Price (RWF)</label>
                    <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className={inputClass} />
                  </div>
                  <div>
                    <label className={labelClass}>Stock</label>
                    <input type="number" value={stock} onChange={(e) => setStock(e.target.value)} className={inputClass} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Category</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Available Sizes</label>
                  <input value={sizes} onChange={(e) => setSizes(e.target.value)} className={inputClass} placeholder="S, M, L, XL" />
                  <p className="mt-1 text-xs text-slate-400">Separate sizes with commas.</p>
                </div>
                <div>
                  <label className={labelClass}>Available Colors</label>
                  <input value={colors} onChange={(e) => setColors(e.target.value)} className={inputClass} placeholder="Red, Blue, Green" />
                  <p className="mt-1 text-xs text-slate-400">Separate colors with commas.</p>
                </div>
                <div>
                  <label className={labelClass}>Description</label>
                  <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} className={inputClass} />
                </div>
              </div>

              <div>
                <label className={labelClass}>Product Images ({images.length})</label>

                {images.length > 0 && (
                  <div className="mb-4 grid grid-cols-2 gap-3">
                    {images.map((img, i) => (
                      <div
                        key={`${img}-${i}`}
                        className="group relative aspect-square overflow-hidden rounded-xl border border-[#E4DED5] bg-[#EFEBE4]"
                      >
                        <img src={img} alt="" className="h-full w-full object-cover" />

                        {i === 0 && (
                          <span className="absolute left-2 top-2 rounded-full bg-slate-900/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                            Main
                          </span>
                        )}

                        {/* Red X, always visible */}
                        <button
                          onClick={() => handleRemoveImage(i)}
                          className="absolute right-2 top-2 z-10 rounded-full bg-red-500 p-1.5 text-white shadow-md transition-all hover:scale-110 hover:bg-red-600"
                          title="Remove image"
                          aria-label="Remove image"
                          type="button"
                        >
                          <X className="h-4 w-4" />
                        </button>

                        {/* Replace */}
                        <label className="absolute inset-x-2 bottom-2 z-10 flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-white/90 py-1.5 text-xs font-semibold text-slate-800 shadow-md backdrop-blur transition-colors hover:bg-white">
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            disabled={busy}
                            onChange={(e) => handleReplaceImage(i, e)}
                          />
                          {replacingIndex === i ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          {replacingIndex === i ? "Uploading..." : "Replace"}
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                <label
                  className={`flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-[#E4DED5] bg-[#F4F1EC]/50 px-4 py-8 text-center transition-colors hover:border-slate-300 hover:bg-[#F4F1EC] ${
                    uploading ? "pointer-events-none opacity-60" : ""
                  }`}
                >
                  <input type="file" multiple accept="image/*" onChange={handleImageUpload} disabled={uploading} className="sr-only" />
                  {uploading ? (
                    <Loader2 className="mb-2 h-6 w-6 animate-spin text-slate-400" />
                  ) : (
                    <Upload className="mb-2 h-6 w-6 text-slate-400" />
                  )}
                  <p className="text-sm font-medium text-slate-700">{uploading ? "Uploading..." : "Upload new images"}</p>
                  <p className="mt-0.5 text-xs text-slate-400">PNG, JPG or WEBP. You can select several.</p>
                </label>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}