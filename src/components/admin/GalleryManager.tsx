import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";

export function GalleryManager() {
  const [images, setImages] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  const fetchImages = async () => {
    const { data } = await supabase.from("gallery").select("*").order("created_at", { ascending: true });
    if (data) setImages(data);
  };

  useEffect(() => {
    fetchImages();
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    let uploaded = 0;
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileExt = file.name.split(".").pop();
      const fileName = `gallery-${Math.random()}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from("products").upload(fileName, file);
      if (uploadError) {
        toast.error(`Error uploading ${file.name}`);
        continue;
      }

      const { data } = supabase.storage.from("products").getPublicUrl(fileName);
      await supabase.from("gallery").insert([{ image_url: data.publicUrl }]);
      uploaded++;
    }

    setUploading(false);
    e.target.value = "";
    if (uploaded > 0) toast.success(`${uploaded} image${uploaded > 1 ? "s" : ""} uploaded successfully!`);
    fetchImages();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to remove this image from the home gallery?")) return;

    const { error } = await supabase.from("gallery").delete().eq("id", id);

    if (error) {
      toast.error("Failed to delete image: " + error.message);
    } else {
      toast.success("Image removed from gallery");
      setImages((prev) => prev.filter((img) => img.id !== id));
    }
  };

  return (
    <div className="rounded-2xl border border-[#E4DED5]/80 bg-[#FAF8F5] p-6 shadow-sm">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">Homepage Gallery</h2>
            <span className="rounded-full bg-[#E9E4DC] px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {images.length}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">These images appear on the top left of your homepage.</p>
        </div>

        <label
          className={`relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-slate-900/15 transition-all hover:bg-slate-800 ${
            uploading ? "pointer-events-none opacity-70" : ""
          }`}
        >
          <input type="file" multiple accept="image/*" onChange={handleUpload} disabled={uploading} className="sr-only" />
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
          {uploading ? "Uploading..." : "Upload Images"}
        </label>
      </div>

      {images.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-[#E4DED5] bg-[#F4F1EC]/50 py-14 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-[#FAF8F5] text-slate-400 shadow-sm">
            <ImageIcon className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-700">No images in gallery yet</p>
          <p className="mt-1 text-xs text-slate-400">Upload some to show them on the homepage.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-6">
          {images.map((img) => (
            <div key={img.id} className="group relative aspect-square">
              <img
                src={img.image_url}
                alt="Gallery"
                className="h-full w-full rounded-xl border border-[#E4DED5] object-cover"
              />

              {/* Red X button, always visible */}
              <button
                onClick={() => handleDelete(img.id)}
                className="absolute right-2 top-2 z-10 rounded-full bg-red-500 p-1.5 text-white shadow-md transition-all hover:scale-110 hover:bg-red-600"
                title="Remove image"
                aria-label="Remove image"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}