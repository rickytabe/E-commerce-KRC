import type { getAdminProduct } from "@/lib/server/admin-data";
import type { ProductFormValues } from "@/components/admin/product-form";

type P = NonNullable<Awaited<ReturnType<typeof getAdminProduct>>>;

export const emptyProduct: ProductFormValues = {
  name: "", slug: "", brand: "", categoryId: "", condition: "new", grade: "", price: "", was: "", stock: "0",
  warrantyMonths: "12", position: "0", description: "", highlights: "", specs: "", colors: "", options: "",
  tiers: "", dealEndsAt: "", bestseller: false, active: true, images: [],
};

/** DB row → the form's one-entry-per-line text fields (mirrors the parsers in actions.ts). */
export function toFormValues(p: P): ProductFormValues {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    brand: p.brand,
    categoryId: p.categoryId,
    condition: p.condition,
    grade: p.grade ?? "",
    price: String(p.price),
    was: p.was ? String(p.was) : "",
    stock: String(p.stock),
    warrantyMonths: String(p.warrantyMonths),
    position: String(p.position),
    description: p.description,
    highlights: p.highlights.join("\n"),
    specs: p.specs.map(([k, v]) => `${k}: ${v}`).join("\n"),
    colors: (p.colors ?? []).map((c) => `${c.name} ${c.hex}`).join("\n"),
    options: (p.options ?? []).map((o) => `${o.name}: ${o.values.map((v) => (v.priceDelta ? `${v.label} +${v.priceDelta}` : v.label)).join(", ")}`).join("\n"),
    tiers: p.tiers.map((t) => `${t.minQty} = ${t.price}`).join("\n"),
    // Shown as Cameroon time (UTC+1) in a datetime-local input.
    dealEndsAt: p.dealEndsAt ? new Date(p.dealEndsAt.getTime() + 3_600_000).toISOString().slice(0, 16) : "",
    bestseller: p.bestseller,
    active: p.active,
    images: p.images.map((i) => ({ src: i.src, alt: i.alt })),
  };
}
