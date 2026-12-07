"use server";

import { count, eq, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { categories, deliveryRegions, orderItems, orders, productImages, products, wholesaleTiers } from "@/db/schema";
import { requireAdmin, requireSuper } from "@/lib/server/admin-auth";
import { CATALOG_TAG } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";
import { logOrderEvent } from "@/lib/server/orders";

export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string> } | undefined;

/* ------------------------------------------------------------ parsing helpers
 * The product form sends its lists (specs, colours, options, wholesale
 * prices, key points) as JSON built from rows of separate boxes, so there's
 * no text format for anyone to learn. Empty rows are dropped here too.
 */

const int = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/[\s,.]/g, "");
  return s === "" ? null : Number.isInteger(Number(s)) ? Number(s) : NaN;
};

const json = (v: FormDataEntryValue | null) => {
  try {
    return JSON.parse(String(v ?? "[]"));
  } catch {
    return null;
  }
};

const text = (max: number) => z.string().trim().max(max);
const specList = z.array(z.tuple([text(60), text(200)])).max(60);
const colorList = z.array(z.object({ name: text(60), hex: z.string().regex(/^#[0-9a-f]{6}$/i) })).max(24);
const optionList = z
  .array(z.object({ name: text(60), values: z.array(z.object({ label: text(60), priceDelta: z.number().int().min(0).max(100_000_000).optional() })).max(24) }))
  .max(8);
const tierList = z.array(z.object({ minQty: z.number().int(), price: z.number().int() })).max(12);
const pointList = z.array(text(200)).max(20);
const imageList = z.array(z.object({ src: z.string().min(1).max(500), alt: z.string().max(200) })).max(12);

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

/** "iphone-12", or "iphone-12-2", "-3"… if taken. */
async function uniqueSlug(base: string, taken: (s: string) => Promise<boolean>) {
  for (let n = 1; n < 500; n++) {
    const s = n === 1 ? base : `${base.slice(0, 76)}-${n}`;
    if (!(await taken(s))) return s;
  }
  return `${base.slice(0, 70)}-${Date.now().toString(36)}`;
}

/* ------------------------------------------------------------ products */

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  let brand = String(form.get("brand") ?? "").trim();
  const categoryId = String(form.get("categoryId") ?? "");
  const condition = form.get("condition") === "refurbished" ? "refurbished" : "new";
  const price = int(form.get("price"));
  const was = int(form.get("was"));
  const cost = int(form.get("cost"));
  const stock = int(form.get("stock"));
  const warrantyMonths = int(form.get("warrantyMonths")) ?? 0;
  const deal = String(form.get("dealEndsAt") ?? "");

  const fail = (field: string, msg: string): FormState => ({ error: msg, fields: { [field]: msg } });
  if (!name) return fail("name", "Give the product a name.");
  if (!slugify(name)) return fail("name", "The name needs at least one letter or number.");
  if (!brand) return fail("brand", "Choose or add the brand, e.g. Samsung.");
  if (!categoryId) return fail("categoryId", "Choose a category.");
  if (price == null || Number.isNaN(price) || price <= 0) return fail("price", "Enter the selling price, e.g. 248 000.");
  if (was != null && (Number.isNaN(was) || was <= price)) return fail("was", "The old price must be higher than the selling price, or left empty.");
  if (cost != null && (Number.isNaN(cost) || cost < 0)) return fail("cost", "The cost price is a whole number of FCFA, or left empty.");
  if (stock == null || Number.isNaN(stock) || stock < 0) return fail("stock", "Enter how many are in stock (0 or more).");
  if (Number.isNaN(warrantyMonths) || warrantyMonths < 0) return fail("warrantyMonths", "Choose a warranty.");

  const specs = specList.safeParse(json(form.get("specs")));
  const colors = colorList.safeParse(json(form.get("colors")));
  const options = optionList.safeParse(json(form.get("options")));
  const tiers = tierList.safeParse(json(form.get("tiers")));
  const highlights = pointList.safeParse(json(form.get("highlights")));
  const images = imageList.safeParse(json(form.get("images")));
  if (!specs.success) return fail("specs", "Some specifications are too long.");
  if (!colors.success) return fail("colors", "Each colour needs a name and a colour.");
  if (!options.success) return fail("options", "Check the options: each needs a type and values, and extra prices are whole FCFA.");
  if (!tiers.success) return fail("tiers", "Wholesale prices are whole numbers.");
  if (!highlights.success) return fail("highlights", "Each key point can be up to 200 characters.");
  if (!images.success) return { error: "The photo list couldn't be read. Reload the page and try again." };

  const specRows = specs.data.filter(([k, v]) => k && v);
  if (specs.data.some(([k, v]) => (k && !v) || (!k && v))) return fail("specs", "Each specification needs both a name and a value.");
  const colorRows = colors.data.filter((c) => c.name);
  const optionRows = options.data
    .map((o) => ({ name: o.name, values: o.values.filter((v) => v.label).map((v) => (v.priceDelta ? v : { label: v.label })) }))
    .filter((o) => o.name || o.values.length);
  if (optionRows.some((o) => !o.name)) return fail("options", "Choose a type (e.g. Storage) for each option.");
  if (optionRows.some((o) => !o.values.length)) return fail("options", "Add at least one choice to each option, e.g. 128 GB.");
  const tierRows = tiers.data.filter((t) => t.minQty || t.price);
  for (const t of tierRows) {
    if (t.minQty < 2) return fail("tiers", "Wholesale prices start from 2 units or more.");
    if (t.price <= 0 || t.price >= price) return fail("tiers", "Each wholesale price must be below the selling price.");
  }
  if (new Set(tierRows.map((t) => t.minQty)).size !== tierRows.length) return fail("tiers", "Each number of units can only appear once.");

  // One spelling per brand: "apple" becomes the existing "Apple".
  const [known] = await db.select({ brand: products.brand }).from(products).where(sql`lower(${products.brand}) = ${brand.toLowerCase()}`).limit(1);
  if (known) brand = known.brand;

  const values = {
    name,
    brand,
    categoryId,
    condition: condition as "new" | "refurbished",
    grade: condition === "refurbished" ? String(form.get("grade") ?? "").trim() || null : null,
    price,
    was,
    cost,
    stock,
    warrantyMonths,
    highlights: highlights.data.filter(Boolean),
    specs: specRows,
    description: String(form.get("description") ?? "").trim(),
    colors: colorRows.length ? colorRows.map((c) => ({ name: c.name, hex: c.hex.toLowerCase() })) : null,
    options: optionRows.length ? optionRows : null,
    // The form's date/time is Cameroon time (WAT, UTC+1, no daylight saving).
    dealEndsAt: deal ? new Date(`${deal}:00+01:00`) : null,
    bestseller: form.get("bestseller") === "on",
    active: form.get("active") === "on",
    updatedAt: new Date(),
  };

  // The web address is made once from the name and then kept, so shared links never break.
  const extra = id
    ? {}
    : {
        slug: await uniqueSlug(slugify(name), async (s) => (await db.select({ id: products.id }).from(products).where(eq(products.slug, s))).length > 0),
        position: ((await db.select({ m: sql<number>`coalesce(max(${products.position}), -1)::int` }).from(products))[0]?.m ?? -1) + 1,
      };

  const savedId = await db.transaction(async (tx) => {
    const pid = id
      ? (await tx.update(products).set(values).where(eq(products.id, id)).returning({ id: products.id }))[0]?.id
      : (await tx.insert(products).values({ ...values, ...(extra as { slug: string; position: number }) }).returning({ id: products.id }))[0].id;
    if (!pid) throw new Error("Product not found");
    await tx.delete(productImages).where(eq(productImages.productId, pid));
    if (images.data.length) {
      await tx.insert(productImages).values(images.data.map((img, i) => ({ productId: pid, src: img.src, alt: img.alt || name, position: i })));
    }
    await tx.delete(wholesaleTiers).where(eq(wholesaleTiers.productId, pid));
    if (tierRows.length) await tx.insert(wholesaleTiers).values(tierRows.map((t) => ({ productId: pid, ...t })));
    return pid;
  });

  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${savedId}?saved=${id ? "1" : "new"}`);
}

/** New order for the products of one category. They keep the same set of position numbers, just reshuffled. */
export async function reorderProducts(categoryId: string, ids: string[]): Promise<FormState> {
  await requireAdmin();
  const rows = await db.select({ id: products.id, position: products.position }).from(products).where(eq(products.categoryId, categoryId));
  if (rows.length !== ids.length || !ids.every((i) => rows.some((r) => r.id === i))) return { error: "The list changed. Reload the page and try again." };
  const slots = rows.map((r) => r.position).sort((a, b) => a - b);
  // Duplicate numbers would make the order ambiguous; spread them out if needed.
  for (let i = 1; i < slots.length; i++) if (slots[i] <= slots[i - 1]) slots[i] = slots[i - 1] + 1;
  await db.transaction(async (tx) => {
    for (const [i, pid] of ids.entries()) await tx.update(products).set({ position: slots[i] }).where(eq(products.id, pid));
  });
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function setProductActive(id: string, active: boolean) {
  await requireAdmin();
  await db.update(products).set({ active, updatedAt: new Date() }).where(eq(products.id, id));
  updateTag(CATALOG_TAG);
}

export async function setProductStock(id: string, stock: number) {
  await requireAdmin();
  if (!Number.isInteger(stock) || stock < 0) throw new Error("Stock must be 0 or more");
  await db.update(products).set({ stock, updatedAt: new Date() }).where(eq(products.id, id));
  updateTag(CATALOG_TAG);
}

/** Deletes only products that never sold; anything with orders can only be hidden. */
export async function deleteProduct(id: string): Promise<FormState> {
  await requireSuper();
  const [{ n }] = await db.select({ n: count() }).from(orderItems).where(eq(orderItems.productId, id));
  if (n > 0) return { error: "This product appears in orders, so it can't be deleted. Hide it from the shop instead." };
  await db.delete(products).where(eq(products.id, id));
  updateTag(CATALOG_TAG);
  redirect("/admin/products?deleted=1");
}

/* ------------------------------------------------------------ categories */

export async function saveCategory(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const original = String(form.get("original") ?? "");
  const name = String(form.get("name") ?? "").trim();
  const image = String(form.get("image") ?? "").trim();
  if (!name) return { error: "Give the category a name.", fields: { name: "Give the category a name." } };
  if (!slugify(name)) return { error: "The name needs at least one letter or number.", fields: { name: "The name needs at least one letter or number." } };
  if (!image) return { error: "Add a photo for the category.", fields: { image: "Add a photo for the category." } };

  if (original) {
    // The code in the web address stays as it was, so links people shared keep working.
    await db.update(categories).set({ name, image }).where(eq(categories.id, original));
  } else {
    const id = await uniqueSlug(slugify(name), async (s) => (await db.select({ id: categories.id }).from(categories).where(eq(categories.id, s))).length > 0);
    const [{ m }] = await db.select({ m: sql<number>`coalesce(max(${categories.position}), -1)::int` }).from(categories);
    await db.insert(categories).values({ id, name, image, position: m + 1 });
  }
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function reorderCategories(ids: string[]): Promise<FormState> {
  await requireAdmin();
  const rows = await db.select({ id: categories.id }).from(categories);
  if (rows.length !== ids.length || !ids.every((i) => rows.some((r) => r.id === i))) return { error: "The list changed. Reload the page and try again." };
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries()) await tx.update(categories).set({ position: i }).where(eq(categories.id, id));
  });
  updateTag(CATALOG_TAG);
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<FormState> {
  await requireSuper();
  const [{ n }] = await db.select({ n: count() }).from(products).where(eq(products.categoryId, id));
  if (n > 0) return { error: `Move or delete its ${n} product${n === 1 ? "" : "s"} first.` };
  await db.delete(categories).where(eq(categories.id, id));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ------------------------------------------------------------ delivery regions */

const regionList = z.array(z.object({ name: z.string(), city: z.string().trim().max(80), days: z.number().int(), fee: z.number().int() })).max(30);

export async function saveRegions(list: unknown): Promise<FormState> {
  await requireSuper();
  const parsed = regionList.safeParse(list);
  if (!parsed.success) return { error: "The changes couldn't be read. Reload the page and try again." };
  for (const r of parsed.data) {
    if (!r.city) return { error: `Add the main city for ${r.name}.`, fields: { [r.name]: "city" } };
    if (r.days < 0 || r.days > 60) return { error: `Delivery time for ${r.name} is 0 to 60 working days.`, fields: { [r.name]: "days" } };
    if (r.fee < 0) return { error: `The fee for ${r.name} can't be below 0.`, fields: { [r.name]: "fee" } };
  }
  await db.transaction(async (tx) => {
    for (const r of parsed.data) await tx.update(deliveryRegions).set({ city: r.city, days: r.days, fee: r.fee }).where(eq(deliveryRegions.name, r.name));
  });
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ------------------------------------------------------------ orders */

const statuses = orders.status.enumValues;

export async function setOrderStatus(id: string, status: string, note?: string): Promise<FormState> {
  const admin = await requireAdmin();
  if (!statuses.includes(status as (typeof statuses)[number])) return { error: "Unknown status." };
  if (status === "refunded" && admin.level !== "super") return { error: "Only a super admin can mark an order as refunded." };
  const s = status as (typeof statuses)[number];
  await db
    .update(orders)
    .set({ status: s, updatedAt: new Date(), ...(s === "paid" ? { paidAt: sql`coalesce(${orders.paidAt}, now())` } : {}) })
    .where(eq(orders.id, id));
  await logOrderEvent(id, s, note?.slice(0, 280));
  return { ok: true };
}

/** A tracking update for the customer without changing the status, e.g. "Arrived at our Douala warehouse". */
export async function postOrderUpdate(id: string, note: string): Promise<FormState> {
  await requireAdmin();
  const text = note.trim().slice(0, 280);
  if (text.length < 3) return { error: "Write a short update for the customer." };
  const [o] = await db.select({ id: orders.id }).from(orders).where(eq(orders.id, id));
  if (!o) return { error: "Order not found." };
  await logOrderEvent(id, null, text);
  return { ok: true };
}
