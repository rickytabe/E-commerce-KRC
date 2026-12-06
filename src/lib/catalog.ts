/**
 * Catalog types and pure helpers, safe for server and client. The data
 * itself comes from Neon (src/lib/server/catalog.ts) and reaches client
 * components through <CatalogProvider> (useCatalog).
 */

/** Category slug, e.g. "phones". Categories live in the database. */
export type CategoryId = string;

export type Condition = "new" | "refurbished";

export type ProductImage = { src: string; alt: string };

export type ColorVariant = { name: string; hex: string };
export type OptionValue = { label: string; priceDelta?: number };
export type OptionGroup = { name: string; values: OptionValue[] };

export type Product = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  condition: Condition;
  /** Refurbished grade shown next to the condition, e.g. "Grade A" */
  grade?: string;
  images: ProductImage[];
  price: number; // XAF, base variant
  was?: number; // XAF, compare-at price
  stock: number;
  colors?: ColorVariant[];
  options?: OptionGroup[];
  wholesale?: { minQty: number; price: number }[];
  warrantyMonths: number;
  highlights: string[];
  specs: [string, string][];
  description: string;
  /** ISO date when the flash deal ends */
  dealEndsAt?: string;
  bestseller?: boolean;
  addedAt: string; // ISO date
};

export type Category = { id: CategoryId; name: string; image: string };
export type Region = { name: string; city: string; days: number; fee: number };

export type Catalog = {
  products: Product[];
  categories: Category[];
  brands: string[];
  regions: Region[];
};

/* ------------------------------------------------------------ queries */

export type SortKey = "relevance" | "price-asc" | "price-desc" | "newest" | "discount";

export type ProductQuery = {
  q?: string;
  category?: CategoryId;
  brands?: string[];
  condition?: Condition;
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: SortKey;
};



export function categoryName(categories: Category[], id: CategoryId) {
  return categories.find((c) => c.id === id)?.name ?? id;
}

export function discountPct(p: { price: number; was?: number }) {
  return p.was ? Math.round(((p.was - p.price) / p.was) * 100) : 0;
}

/** Lower-case and strip accents, so "huracan" finds "Huracán" and "telephone" finds "téléphone". */
export const foldText = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function searchProducts(products: Product[], categories: Category[], query: ProductQuery) {
  const terms = foldText(query.q ?? "").split(/\s+/).filter(Boolean);
  let list = products.filter((p) => {
    if (query.category && p.category !== query.category) return false;
    if (query.brands?.length && !query.brands.includes(p.brand)) return false;
    if (query.condition && p.condition !== query.condition) return false;
    if (query.min != null && p.price < query.min) return false;
    if (query.max != null && p.price > query.max) return false;
    if (query.inStock && p.stock === 0) return false;
    if (terms.length) {
      const hay = foldText(`${p.name} ${p.brand} ${categoryName(categories, p.category)} ${p.highlights.join(" ")}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
  switch (query.sort) {
    case "price-asc":
      list = [...list].sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      list = [...list].sort((a, b) => b.price - a.price);
      break;
    case "newest":
      list = [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt));
      break;
    case "discount":
      list = [...list].sort((a, b) => discountPct(b) - discountPct(a));
      break;
  }
  return list;
}

export function relatedProducts(products: Product[], p: Product, n = 8) {
  return products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, n);
}

/**
 * Largest single payment Fapshi (Mobile Money) accepts: 10 000 000 FCFA, measured against the
 * sandbox. Orders above it are taken as purchase requests and KRC arranges payment directly.
 */
export const MAX_ONLINE_PAYMENT = 10_000_000;

export const formatXAF = (n: number) =>
  `${new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ")} FCFA`;

/** Unit price for a quantity, applying wholesale tiers. */
export function unitPriceFor(base: number, qty: number, tiers?: { minQty: number; price: number }[], delta = 0) {
  if (!tiers?.length) return base + delta;
  const tier = [...tiers].sort((a, b) => b.minQty - a.minQty).find((t) => qty >= t.minQty);
  return (tier ? tier.price : base) + delta;
}

/**
 * Image URL for a product photo `src`, which is either:
 * - a key in the public Neon "products" bucket (admin uploads), served from
 *   NEXT_PUBLIC_PRODUCT_IMAGES_URL and resized by next/image, or
 * - a full URL. Unsplash demo photos get Unsplash's own sizing params.
 */
export function imgUrl(src: string, w: number, h = w, q = 70, fit: "crop" | "max" = "crop") {
  if (!/^https?:\/\//.test(src)) return `${process.env.NEXT_PUBLIC_PRODUCT_IMAGES_URL}/${src.replace(/^\/+/, "")}`;
  if (!src.startsWith("https://images.unsplash.com/")) return src;
  const sep = src.includes("?") ? "&" : "?";
  return `${src}${sep}w=${w}&h=${h}&fit=${fit}&q=${q}&fm=webp`;
}
