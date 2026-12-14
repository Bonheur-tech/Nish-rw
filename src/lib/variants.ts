import type { Audience, Product, ProductVariant } from "@/types";

/**
 * Colour × size stock, the way big online shops handle it.
 *
 * New products store `variants`: one entry per colour, each with stock per size.
 * Older products only have `colors`, `sizes` and one `stock` number; they are read
 * as if every colour/size shares that stock, so nothing breaks before an admin edits them.
 */

export const LOW_STOCK = 3;
/** Shown when a product has no colour or no size options. */
export const NO_OPTION = "";

export function hasVariants(p: Pick<Product, "variants">): boolean {
  return Array.isArray(p.variants) && p.variants.length > 0;
}

/** Every product as a list of colours with per-size stock (older products are converted on the fly). */
export function variantsOf(p: Product): ProductVariant[] {
  if (hasVariants(p)) return p.variants!;
  const sizes = p.sizes?.length ? p.sizes : [NO_OPTION];
  const colors = p.colors?.length ? p.colors : [NO_OPTION];
  const stock = Math.max(0, Number(p.stock) || 0);
  return colors.map((color) => ({ color, sizes: sizes.map((size) => ({ size, stock })) }));
}

/** Units of one exact colour + size. */
export function stockOf(p: Product, color: string | null | undefined, size: string | null | undefined): number {
  const v = variantsOf(p).find((x) => x.color === (color ?? NO_OPTION));
  const s = v?.sizes.find((x) => x.size === (size ?? NO_OPTION));
  return Math.max(0, Number(s?.stock) || 0);
}

/** Units left in a colour, across its sizes. */
export function colorStock(v: ProductVariant): number {
  return v.sizes.reduce((n, s) => n + Math.max(0, Number(s.stock) || 0), 0);
}

/** Units left of the whole product. */
export function totalStock(p: Product): number {
  return hasVariants(p) ? p.variants!.reduce((n, v) => n + colorStock(v), 0) : Math.max(0, Number(p.stock) || 0);
}

/** Units of a size across every colour (used before a colour is picked). */
export function sizeStock(p: Product, size: string): number {
  return variantsOf(p).reduce((n, v) => n + Math.max(0, Number(v.sizes.find((s) => s.size === size)?.stock) || 0), 0);
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "XXXL", "3XL", "4XL", "5XL"];

/** Sort sizes the way people expect: 0-3M, 2Y, 4Y… / 28, 30… / XS, S, M… */
export function sortSizes(sizes: string[]): string[] {
  const rank = (s: string) => {
    const u = s.toUpperCase().trim();
    const i = SIZE_ORDER.indexOf(u);
    if (i >= 0) return 1000 + i;
    const n = parseFloat(u);
    if (!Number.isNaN(n)) return u.includes("M") && !u.includes("Y") ? n / 12 : n; // months before years
    return 5000;
  };
  return [...sizes].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}

/** Every size the product comes in, in a sensible order. */
export function allSizes(p: Product): string[] {
  const set = new Set<string>();
  variantsOf(p).forEach((v) => v.sizes.forEach((s) => set.add(s.size)));
  return sortSizes([...set]);
}

/** Options that are completely sold out, e.g. "Red · M". Used by the admin status view. */
export function soldOutOptions(p: Product): string[] {
  if (!hasVariants(p)) return [];
  const out: string[] = [];
  p.variants!.forEach((v) =>
    v.sizes.forEach((s) => {
      if ((Number(s.stock) || 0) <= 0) out.push([v.color, s.size].filter(Boolean).join(" · "));
    }),
  );
  return out;
}

/** Turn the admin's colour grid into the columns saved on the product (old columns stay in sync). */
export function toProductColumns(variants: ProductVariant[]) {
  const clean = variants
    .map((v) => ({
      color: v.color.trim(),
      hex: null,
      image: v.image || null,
      sizes: v.sizes.filter((s) => s.size.trim()).map((s) => ({ size: s.size.trim(), stock: Math.max(0, Math.trunc(Number(s.stock) || 0)) })),
    }))
    .filter((v) => v.color || v.sizes.length);
  const sizes = sortSizes([...new Set(clean.flatMap((v) => v.sizes.map((s) => s.size)))]);
  return {
    variants: clean,
    colors: clean.map((v) => v.color).filter(Boolean),
    sizes,
    stock: clean.reduce((n, v) => n + v.sizes.reduce((m, s) => m + s.stock, 0), 0),
  };
}

// ---- Audience ----

export const AUDIENCES: { value: Audience; label: string; short: string }[] = [
  { value: "girls", label: "For girls", short: "Girls" },
  { value: "boys", label: "For boys", short: "Boys" },
  { value: "unisex", label: "Girls & boys", short: "Unisex" },
];

export const audienceLabel = (a?: Audience | null) => AUDIENCES.find((x) => x.value === a)?.label ?? null;

/** Does a product show under the Girls or Boys filter? Unisex shows under both. */
export const matchesAudience = (p: Product, filter: Audience | "all") =>
  filter === "all" || p.audience === filter || (p.audience === "unisex" && filter !== "unisex");

// ---- Colour swatches ----

const NAMED: Record<string, string> = {
  black: "#111827",
  white: "#FFFFFF",
  red: "#DC2626",
  maroon: "#7F1D1D",
  burgundy: "#7F1D1D",
  pink: "#F472B6",
  "hot pink": "#EC4899",
  rose: "#FB7185",
  purple: "#9333EA",
  lilac: "#C4B5FD",
  lavender: "#C4B5FD",
  blue: "#2563EB",
  "sky blue": "#7DD3FC",
  "light blue": "#93C5FD",
  navy: "#1E3A8A",
  "navy blue": "#1E3A8A",
  green: "#16A34A",
  olive: "#65743A",
  mint: "#A7F3D0",
  yellow: "#FACC15",
  mustard: "#CA8A04",
  orange: "#F97316",
  brown: "#8B5E3C",
  beige: "#E8D9C0",
  cream: "#F5EEDC",
  khaki: "#C3B091",
  grey: "#9CA3AF",
  gray: "#9CA3AF",
  silver: "#CBD5E1",
  gold: "#D4A72C",
};

/** A CSS colour for a swatch: the admin's pick, a known colour name, or a neutral. */
export function swatchColor(v: Pick<ProductVariant, "color" | "hex">): string {
  if (v.hex) return v.hex;
  const key = v.color.trim().toLowerCase();
  if (NAMED[key]) return NAMED[key];
  if (typeof CSS !== "undefined" && CSS.supports?.("color", key)) return key;
  return "#D6CFC4";
}

/** Light swatches need a visible outline. */
export function isLightSwatch(color: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(color);
  if (!m) return ["white", "cream", "beige", "ivory"].includes(color);
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 215;
}

/** Recognise "the database doesn't have the new columns yet" so saving can still work. */
export const isMissingColumnError = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "PGRST204" || /column .*(variants|audience)|(variants|audience).* column/i.test(e.message || ""));

export const VARIANTS_SQL_HELP = "Colour/size stock and girls/boys were not saved yet: run supabase/variants.sql once in Supabase → SQL Editor. Other details were saved.";
