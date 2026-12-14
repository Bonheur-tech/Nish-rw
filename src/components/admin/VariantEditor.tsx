import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeftToLine, Ban, Camera, Loader2, Minus, Plus, Shirt, Trash2, X } from "lucide-react";
import type { Audience, Product, ProductVariant } from "@/types";
import { hasVariants, sortSizes, variantsOf } from "@/lib/variants";
import { uploadImage } from "@/lib/uploadImage";

export interface VariantValue {
  audience: Audience | null;
  /** One entry per colour, each with only the sizes that colour comes in. */
  variants: ProductVariant[];
  /** True when made from an old single-stock product (shown as a hint). */
  converted?: boolean;
  /** The product has no colours: one unnamed entry holds its sizes. */
  oneStyle?: boolean;
}

export const emptyVariantValue = (): VariantValue => ({ audience: null, variants: [], oneStyle: false });

const looksOneStyle = (variants: ProductVariant[]) => variants.length === 1 && !variants[0].color.trim();

/**
 * Older products have their photos on the product, not on each colour.
 * Give every colour without a photo the next unused product photo, in order (1st colour → 1st photo…).
 */
function withPhotos(variants: ProductVariant[], photos: string[] = []): ProductVariant[] {
  const used = new Set(variants.map((v) => v.image).filter(Boolean));
  const free = photos.filter((src) => src && !used.has(src));
  return variants.map((v) => (v.image ? v : { ...v, image: free.shift() ?? null }));
}

/** Build the editor value from a saved product. Old single-stock products are spread over their colours and sizes. */
export function variantValueFromProduct(p: Product): VariantValue {
  if (hasVariants(p))
    return { audience: p.audience ?? null, oneStyle: looksOneStyle(p.variants!), variants: withPhotos(p.variants!.map((v) => ({ ...v, sizes: [...v.sizes] })), p.images) };
  const base = variantsOf(p);
  const cells = base.reduce((n, v) => n + v.sizes.length, 0) || 1;
  const total = Math.max(0, Number(p.stock) || 0);
  let i = 0;
  return {
    audience: p.audience ?? null,
    converted: total > 0,
    oneStyle: looksOneStyle(base),
    variants: withPhotos(
      base.map((v) => ({
        color: v.color,
        image: null,
        sizes: v.sizes.filter((s) => s.size).map((s) => ({ size: s.size, stock: Math.floor(total / cells) + (i++ < total % cells ? 1 : 0) })),
      })),
      p.images,
    ),
  };
}

/** What is wrong with the value, or null when it can be saved. */
export function variantProblem(v: VariantValue): string | null {
  if (v.variants.length === 0) return "Add at least one colour, or choose \"No colours, one style\"";
  if (v.oneStyle) {
    if (!v.variants[0].image) return "Add a photo of the product";
  } else {
    const n = v.variants.findIndex((x) => !x.color.trim());
    if (n >= 0) return `Give colour ${n + 1} a name`;
    const noPhoto = v.variants.find((x) => !x.image);
    if (noPhoto) return `Add a photo for ${noPhoto.color}`;
  }
  const names = v.variants.map((x) => x.color.trim().toLowerCase());
  if (new Set(names).size !== names.length) return "Two colours have the same name";
  const empty = v.variants.find((x) => x.sizes.length === 0);
  if (empty) return `Add at least one size to ${empty.color || "the product"}`;
  return null;
}

export const piecesOf = (v: ProductVariant) => v.sizes.reduce((n, s) => n + s.stock, 0);

/** Upload several photos; returns the URLs that worked. */
async function uploadAll(files: File[]) {
  const urls: string[] = [];
  for (const f of files) {
    const { url, error } = await uploadImage(f);
    if (url) urls.push(url);
    else if (error) toast.error(error);
  }
  return urls;
}

/**
 * The colours of a product as a horizontal row of photos. Clicking one selects it.
 * The last tile adds new colours: every photo picked becomes a colour.
 */
export function ColourStrip({
  value,
  onChange,
  selected,
  onSelect,
}: {
  value: VariantValue;
  onChange: (v: VariantValue) => void;
  selected: number;
  onSelect: (i: number) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const { variants, oneStyle } = value;

  const addFromPhotos = async (files: File[]) => {
    if (!files.length) return;
    setUploading(true);
    const urls = await uploadAll(files);
    setUploading(false);
    if (!urls.length) return;
    // Turning a "one style" product into colours keeps its sizes on the first new colour.
    const base = oneStyle ? [] : variants;
    const added = urls.map((image, i) => ({ color: "", image, sizes: i === 0 && oneStyle ? variants[0].sizes : [] }));
    onChange({ ...value, converted: false, oneStyle: false, variants: [...base, ...added] });
    onSelect(base.length);
  };

  return (
    <div className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2 pt-1">
      {oneStyle ? (
        <div className="flex w-28 shrink-0 snap-start flex-col items-center gap-1.5">
          <span className="relative flex aspect-[4/5] w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-2xl bg-amber-50 text-amber-600 ring-2 ring-navy ring-offset-2 ring-offset-card">
            {variants[0].image ? (
              <img src={variants[0].image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            ) : (
              <>
                <Camera className="h-6 w-6" />
                <span className="text-[10px] font-semibold">Photo needed</span>
              </>
            )}
          </span>
          <span className="text-xs font-semibold text-slate-900">{piecesOf(variants[0])} in stock</span>
        </div>
      ) : (
        variants.map((v, i) => {
          const pieces = piecesOf(v);
          const active = i === selected;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSelect(i)}
              aria-pressed={active}
              className="group flex w-28 shrink-0 snap-start flex-col items-center gap-1.5"
            >
              <span
                className={`relative block aspect-[4/5] w-full overflow-hidden rounded-2xl transition-all ${
                  active ? "ring-2 ring-navy ring-offset-2 ring-offset-card" : "ring-1 ring-line group-hover:ring-slate-400"
                }`}
              >
                {v.image ? (
                  <img src={v.image} alt={v.color} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                ) : (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-1 bg-amber-50 text-amber-600">
                    <Camera className="h-6 w-6" />
                    <span className="text-[10px] font-semibold">Photo needed</span>
                  </span>
                )}
                {i === 0 && variants.length > 1 && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-navy/90 px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">Main</span>
                )}
                <span
                  className={`absolute bottom-1.5 right-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold shadow ${
                    v.sizes.length === 0 ? "bg-white/90 text-slate-500" : pieces === 0 ? "bg-red-500 text-white" : "bg-white/90 text-slate-900"
                  }`}
                >
                  {v.sizes.length === 0 ? "No sizes" : pieces === 0 ? "Sold out" : pieces}
                </span>
              </span>
              <span className={`max-w-full truncate text-xs font-semibold ${v.color ? (active ? "text-slate-900" : "text-slate-600") : "italic text-amber-600"}`}>
                {v.color || "Name needed"}
              </span>
            </button>
          );
        })
      )}

      {/* Add colours */}
      <label
        className={`flex w-28 shrink-0 cursor-pointer snap-start flex-col items-center gap-1.5 ${uploading ? "pointer-events-none opacity-60" : ""}`}
        title="Pick one or more photos: each becomes a colour"
      >
        <span className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-accent/60 bg-accent/5 text-accent-dark transition-colors hover:bg-accent/15">
          {uploading ? <Loader2 className="h-6 w-6 animate-spin" /> : <Plus className="h-7 w-7" />}
          <span className="px-2 text-center text-[11px] font-semibold leading-tight">{uploading ? "Uploading…" : oneStyle ? "Add colours instead" : "Add colour"}</span>
        </span>
        <span className="text-xs text-slate-400">Photo of the colour</span>
        <input
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            addFromPhotos(files);
          }}
        />
      </label>

      {variants.length === 0 && (
        <button type="button" onClick={() => onChange({ ...value, oneStyle: true, variants: [{ color: "", image: null, sizes: [] }] })} className="flex w-28 shrink-0 snap-start flex-col items-center gap-1.5">
          <span className="flex aspect-[4/5] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-line text-slate-500 transition-colors hover:border-navy hover:text-navy">
            <Shirt className="h-7 w-7" />
            <span className="px-2 text-center text-[11px] font-semibold leading-tight">No colours, one style</span>
          </span>
        </button>
      )}
    </div>
  );
}

/**
 * Stock of one colour: its name and photo, then a table of its sizes with the quantity of each.
 */
export function ColourStock({
  value,
  onChange,
  index,
  onSelect,
  images,
}: {
  value: VariantValue;
  onChange: (v: VariantValue) => void;
  index: number;
  onSelect: (i: number) => void;
  /** Photos the admin can reuse for this colour (the product's current photos). */
  images: string[];
}) {
  const { variants, oneStyle } = value;
  const v = variants[index];
  const [newSize, setNewSize] = useState("");
  const [uploading, setUploading] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const sizeRef = useRef<HTMLInputElement>(null);

  if (!v) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-line px-4 py-10 text-center">
        <Camera className="h-8 w-8 text-slate-300" />
        <p className="mt-3 text-sm font-semibold text-slate-700">Add a colour first</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">Tap "Add colour" above and choose a photo of each colour. Its sizes and quantities then show here.</p>
      </div>
    );
  }

  const update = (patch: Partial<ProductVariant>) => onChange({ ...value, converted: false, variants: variants.map((x, j) => (j === index ? { ...x, ...patch } : x)) });
  const pieces = piecesOf(v);
  const has = (size: string) => v.sizes.some((s) => s.size.toLowerCase() === size.toLowerCase());

  const addSizes = (list: string[]) => {
    const add = list.map((s) => s.trim()).filter((s) => s && !has(s));
    if (!add.length) return;
    const all = [...v.sizes, ...add.map((size) => ({ size, stock: 0 }))];
    update({ sizes: sortSizes(all.map((s) => s.size)).map((size) => all.find((s) => s.size === size)!) });
  };
  const setStock = (size: string, stock: number) => update({ sizes: v.sizes.map((s) => (s.size === size ? { ...s, stock: Math.max(0, Math.trunc(stock) || 0) } : s)) });
  const removeSize = (size: string) => update({ sizes: v.sizes.filter((s) => s.size !== size) });

  const removeColour = () => {
    if (!confirm(oneStyle ? "Start over? This removes the photo and sizes." : `Remove ${v.color || "this colour"} and its stock?`)) return;
    const rest = variants.filter((_, j) => j !== index);
    onChange({ ...value, converted: false, oneStyle: rest.length ? oneStyle : false, variants: rest });
    onSelect(Math.max(0, index - 1));
  };
  const moveFirst = () => {
    onChange({ ...value, variants: [v, ...variants.filter((_, j) => j !== index)] });
    onSelect(0);
  };

  const changePhoto = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    const { url, error } = await uploadImage(file);
    setUploading(false);
    if (error) return toast.error(error);
    update({ image: url });
  };


  return (
    <div className="space-y-4">
      {value.converted && (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          This product only had one total stock number, so it was spread over its colours and sizes. Please check each quantity.
        </p>
      )}

      {/* Photo + colour name */}
      <div className="flex items-center gap-3 rounded-2xl bg-sand p-3">
        <label className="group relative h-16 w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-1 ring-line" title="Change photo">
          {v.image ? (
            <img src={v.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-amber-50 text-amber-600">
              <Camera className="h-5 w-5" />
            </span>
          )}
          <span className={`absolute inset-0 flex items-center justify-center bg-black/45 text-white transition-opacity ${uploading ? "opacity-100" : "opacity-0 group-hover:opacity-100"}`}>
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              changePhoto(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <div className="min-w-0 flex-1">
          {oneStyle ? (
            <p className="py-2 text-sm font-semibold text-slate-800">One style, no colours</p>
          ) : (
            <input
              value={v.color}
              onChange={(e) => update({ color: e.target.value })}
              placeholder="Colour name, e.g. Pink"
              aria-label="Colour name"
              maxLength={40}
              autoFocus={!v.color}
              className={`field !py-2 font-semibold ${!v.color.trim() ? "!border-amber-400" : ""}`}
            />
          )}
          <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] font-semibold text-slate-500">
            <span>{v.image ? "Tap the photo to change it" : <span className="text-amber-600">Tap the box to add a photo</span>}</span>
            {images.length > 0 && (
              <button type="button" onClick={() => setPickerOpen((o) => !o)} className="hover:text-accent-dark">
                Use an existing photo
              </button>
            )}
            {!oneStyle && index > 0 && (
              <button type="button" onClick={moveFirst} className="inline-flex items-center gap-1 hover:text-accent-dark">
                <ArrowLeftToLine className="h-3 w-3" /> Make main colour
              </button>
            )}
          </div>
        </div>
        <button type="button" onClick={removeColour} className="icon-btn hover:!bg-red-50 hover:!text-red-600" aria-label={oneStyle ? "Start over" : "Remove colour"} title={oneStyle ? "Start over" : "Remove colour"}>
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {pickerOpen && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-line p-3">
          {images.map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                update({ image: src });
                setPickerOpen(false);
              }}
              className={`h-16 w-14 overflow-hidden rounded-xl ring-2 ${v.image === src ? "ring-navy" : "ring-transparent hover:ring-accent"}`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Size table */}
      <div className="overflow-hidden rounded-2xl border border-line">
        <table className="w-full text-left">
          <thead className="bg-sand/80">
            <tr className="text-[11px] uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5 font-bold">Size</th>
              <th className="px-2 py-2.5 text-center font-bold">Quantity</th>
              <th className="hidden px-2 py-2.5 font-bold sm:table-cell">Status</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {v.sizes.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-slate-400">
                  No sizes yet. Add the sizes {v.color || "it"} comes in below.
                </td>
              </tr>
            ) : (
              v.sizes.map((s) => (
                <tr key={s.size} className="transition-colors hover:bg-sand/40">
                  <td className="px-4 py-2 text-sm font-bold text-slate-900">{s.size}</td>
                  <td className="px-2 py-2">
                    <div className="mx-auto flex w-32 items-center rounded-full border border-line bg-card">
                      <button type="button" onClick={() => setStock(s.size, s.stock - 1)} className="rounded-l-full p-2 text-slate-500 hover:bg-sand-strong" aria-label={`One less ${s.size}`}>
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        value={s.stock}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => setStock(s.size, Number(e.target.value))}
                        aria-label={`Quantity of ${s.size}`}
                        className="w-full bg-transparent text-center text-sm font-bold text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                      />
                      <button type="button" onClick={() => setStock(s.size, s.stock + 1)} className="rounded-r-full p-2 text-slate-500 hover:bg-sand-strong" aria-label={`One more ${s.size}`}>
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="hidden px-2 py-2 sm:table-cell">
                    <span
                      className={`badge ${s.stock === 0 ? "bg-red-50 text-red-700 ring-red-600/20" : s.stock <= 3 ? "bg-amber-50 text-amber-700 ring-amber-600/20" : "bg-emerald-50 text-emerald-700 ring-emerald-600/20"}`}
                    >
                      {s.stock === 0 ? "Sold out" : s.stock <= 3 ? "Low" : "In stock"}
                    </span>
                  </td>
                  <td className="pr-2 text-right">
                    <button type="button" onClick={() => removeSize(s.size)} className="icon-btn !h-8 !w-8 !text-slate-300 hover:!bg-red-50 hover:!text-red-600" aria-label={`Remove size ${s.size}`}>
                      <X className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          {v.sizes.length > 0 && (
            <tfoot className="bg-sand/50">
              <tr>
                <td className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">Total</td>
                <td className="px-2 py-2.5 text-center text-sm font-bold text-slate-900">{pieces}</td>
                <td colSpan={2} className="pr-3 text-right">
                  {pieces > 0 && (
                    <button type="button" onClick={() => update({ sizes: v.sizes.map((s) => ({ ...s, stock: 0 })) })} className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-amber-700">
                      <Ban className="h-3 w-3" /> All sold out
                    </button>
                  )}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Add sizes */}
      <div className="flex gap-2">
          <input
            ref={sizeRef}
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSizes(newSize.split(","));
                setNewSize("");
              }
            }}
            placeholder="Add a size, e.g. M or 4Y"
            className="field !py-2 text-sm"
          />
          <button
            type="button"
            disabled={!newSize.trim()}
            onClick={() => {
              addSizes(newSize.split(","));
              setNewSize("");
              sizeRef.current?.focus();
            }}
            className="btn-primary shrink-0 !px-4 !py-2 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" /> Add size
          </button>
        </div>
    </div>
  );
}
