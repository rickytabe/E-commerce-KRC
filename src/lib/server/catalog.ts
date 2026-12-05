import "server-only";
import { asc, eq, getTableColumns } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { categories, deliveryRegions, productImages, products, wholesaleTiers } from "@/db/schema";
import type { Catalog, Product } from "@/lib/catalog";
import { db } from "./db";

/** Cache tag for everything the shop shows; the admin calls updateTag(CATALOG_TAG) after edits. */
export const CATALOG_TAG = "catalog";

/**
 * The whole active catalog in one cached read: 4 small queries, shared by
 * every page and prerendered at build. Fine for hundreds of products; move
 * search and listing to SQL queries when the catalog grows past that.
 */
// Every product column except the cost price, which is staff-only and must never
// reach the shop or its cache.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { cost: _cost, ...shopColumns } = getTableColumns(products);

export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const [productRows, imageRows, tierRows, categoryRows, regionRows] = await Promise.all([
    db.select(shopColumns).from(products).where(eq(products.active, true)).orderBy(asc(products.position), asc(products.addedAt)),
    db.select().from(productImages).orderBy(asc(productImages.productId), asc(productImages.position)),
    db.select().from(wholesaleTiers).orderBy(asc(wholesaleTiers.minQty)),
    db.select().from(categories).orderBy(asc(categories.position)),
    db.select().from(deliveryRegions).orderBy(asc(deliveryRegions.position)),
  ]);

  const imagesBy = group(imageRows, (r) => r.productId);
  const tiersBy = group(tierRows, (r) => r.productId);

  const list: Product[] = productRows.map((p) => {
    const tiers = tiersBy.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      category: p.categoryId,
      condition: p.condition,
      ...(p.grade ? { grade: p.grade } : {}),
      images: (imagesBy.get(p.id) ?? []).map((i) => ({ src: i.src, alt: i.alt })),
      price: p.price,
      ...(p.was ? { was: p.was } : {}),
      stock: p.stock,
      ...(p.colors?.length ? { colors: p.colors } : {}),
      ...(p.options?.length ? { options: p.options } : {}),
      ...(tiers?.length ? { wholesale: tiers.map((t) => ({ minQty: t.minQty, price: t.price })) } : {}),
      warrantyMonths: p.warrantyMonths,
      highlights: p.highlights,
      specs: p.specs,
      description: p.description,
      ...(p.dealEndsAt ? { dealEndsAt: p.dealEndsAt.toISOString() } : {}),
      ...(p.bestseller ? { bestseller: true } : {}),
      addedAt: p.addedAt.toISOString(),
    };
  });

  return {
    products: list,
    categories: categoryRows.map(({ id, name, image }) => ({ id, name, image })),
    brands: [...new Set(list.map((p) => p.brand))].sort(),
    regions: regionRows.map(({ name, city, days, fee }) => ({ name, city, days, fee })),
  };
}

export async function getProductBySlug(slug: string) {
  return (await getCatalog()).products.find((p) => p.slug === slug);
}

function group<T>(rows: T[], key: (r: T) => string) {
  const map = new Map<string, T[]>();
  for (const r of rows) {
    const k = key(r);
    const list = map.get(k);
    if (list) list.push(r);
    else map.set(k, [r]);
  }
  return map;
}
