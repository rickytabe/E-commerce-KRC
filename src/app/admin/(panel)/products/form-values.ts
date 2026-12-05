import type { getAdminProduct } from "@/lib/server/admin-data";
import type { ProductFormValues } from "@/components/admin/product-form";

type P = NonNullable<Awaited<ReturnType<typeof getAdminProduct>>>;

export const emptyProduct: ProductFormValues = {
  name: "",
  brand: "",
  categoryId: "",
  condition: "new",
  grade: "",
  price: "",
  was: "",
  cost: "",
  stock: "1",
  warrantyMonths: "12",
  description: "",
  highlights: [],
  specs: [],
  colors: [],
  options: [],
  tiers: [],
  dealEndsAt: "",
  bestseller: false,
  active: true,
  images: [],
};

/** DB row → the form's values. */
export function toFormValues(p: P): ProductFormValues {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    brand: p.brand,
    categoryId: p.categoryId,
    condition: p.condition,
    grade: p.grade ?? "",
    price: String(p.price),
    was: p.was ? String(p.was) : "",
    cost: p.cost != null ? String(p.cost) : "",
    stock: String(p.stock),
    warrantyMonths: String(p.warrantyMonths),
    description: p.description,
    highlights: p.highlights,
    specs: p.specs,
    colors: p.colors ?? [],
    options: p.options ?? [],
    tiers: p.tiers.map((t) => ({ minQty: t.minQty, price: t.price })),
    // Shown as Cameroon time (UTC+1) in a datetime-local input.
    dealEndsAt: p.dealEndsAt ? new Date(p.dealEndsAt.getTime() + 3_600_000).toISOString().slice(0, 16) : "",
    bestseller: p.bestseller,
    active: p.active,
    images: p.images.map((i) => ({ src: i.src, alt: i.alt })),
  };
}
