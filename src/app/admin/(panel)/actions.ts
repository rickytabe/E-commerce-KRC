"use server";

import { and, count, eq, ne, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { categories, deliveryRegions, orderItems, orders, productImages, products, wholesaleTiers } from "@/db/schema";
import { requireAdmin, requireSuper } from "@/lib/server/admin-auth";
import { CATALOG_TAG } from "@/lib/server/catalog";
import { db } from "@/lib/server/db";

export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string> } | undefined;

/* ------------------------------------------------------------ parsing helpers
 * Multi-value fields use one-entry-per-line text so they're quick to type
 * on any device. Each parser reports the first bad line by number.
 */

const lines = (v: FormDataEntryValue | null) =>
  String(v ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

const int = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(/[\s,.]/g, "");
  return s === "" ? null : Number.isInteger(Number(s)) ? Number(s) : NaN;
};

class LineError extends Error {
  constructor(public field: string, msg: string) {
    super(msg);
  }
}

function parseSpecs(v: FormDataEntryValue | null): [string, string][] {
  return lines(v).map((l, i) => {
    const at = l.indexOf(":");
    if (at < 1) throw new LineError("specs", `Line ${i + 1}: use "Name: value", e.g. "Battery: 4000 mAh".`);
    return [l.slice(0, at).trim(), l.slice(at + 1).trim()];
  });
}

function parseColors(v: FormDataEntryValue | null) {
  return lines(v).map((l, i) => {
    const m = l.match(/^(.+?)\s+(#[0-9a-f]{6})$/i);
    if (!m) throw new LineError("colors", `Line ${i + 1}: use "Name #hex", e.g. "Midnight #1d1f24".`);
    return { name: m[1].trim(), hex: m[2].toLowerCase() };
  });
}

function parseOptions(v: FormDataEntryValue | null) {
  return lines(v).map((l, i) => {
    const at = l.indexOf(":");
    if (at < 1) throw new LineError("options", `Line ${i + 1}: use "Group: Value, Value +20000", e.g. "Storage: 64 GB, 128 GB +20000".`);
    const values = l
      .slice(at + 1)
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .map((x) => {
        const m = x.match(/^(.*?)\s*\+\s*([\d\s]+)$/);
        return m ? { label: m[1].trim(), priceDelta: Number(m[2].replace(/\s/g, "")) } : { label: x };
      });
    if (!values.length) throw new LineError("options", `Line ${i + 1}: add at least one value after the colon.`);
    return { name: l.slice(0, at).trim(), values };
  });
}

function parseTiers(v: FormDataEntryValue | null, price: number) {
  const tiers = lines(v).map((l, i) => {
    const m = l.replace(/\s/g, "").match(/^(\d+)\+?=(\d+)$/);
    if (!m) throw new LineError("tiers", `Line ${i + 1}: use "min quantity = unit price", e.g. "10 = 230000".`);
    const t = { minQty: Number(m[1]), price: Number(m[2]) };
    if (t.minQty < 2) throw new LineError("tiers", `Line ${i + 1}: wholesale starts at 2 units or more.`);
    if (t.price >= price) throw new LineError("tiers", `Line ${i + 1}: the wholesale price must be below the normal price.`);
    return t;
  });
  if (new Set(tiers.map((t) => t.minQty)).size !== tiers.length) throw new LineError("tiers", "Each minimum quantity can appear once.");
  return tiers;
}

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const imageList = z.array(z.object({ src: z.string().min(1).max(500), alt: z.string().max(200) })).max(12);

/* ------------------------------------------------------------ products */

export async function saveProduct(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(form.get("id") ?? "") || null;
  const name = String(form.get("name") ?? "").trim();
  const slug = slugify(String(form.get("slug") ?? "") || name);
  const brand = String(form.get("brand") ?? "").trim();
  const categoryId = String(form.get("categoryId") ?? "");
  const condition = form.get("condition") === "refurbished" ? "refurbished" : "new";
  const price = int(form.get("price"));
  const was = int(form.get("was"));
  const stock = int(form.get("stock"));
  const warrantyMonths = int(form.get("warrantyMonths")) ?? 0;
  const position = int(form.get("position")) ?? 0;
  const deal = String(form.get("dealEndsAt") ?? "");

  const fail = (field: string, msg: string): FormState => ({ error: msg, fields: { [field]: msg } });
  if (!name) return fail("name", "Give the product a name.");
  if (!slug) return fail("slug", "The web address needs at least one letter or number.");
  if (!brand) return fail("brand", "Add the brand, e.g. Samsung.");
  if (!categoryId) return fail("categoryId", "Choose a category.");
  if (price == null || Number.isNaN(price) || price <= 0) return fail("price", "Enter the price in FCFA, e.g. 248000.");
  if (was != null && (Number.isNaN(was) || was <= price)) return fail("was", "The old price must be higher than the price, or left empty.");
  if (stock == null || Number.isNaN(stock) || stock < 0) return fail("stock", "Enter how many units are in stock (0 or more).");
  if (Number.isNaN(warrantyMonths) || warrantyMonths < 0) return fail("warrantyMonths", "Warranty is a number of months.");

  let specs, colors, options, tiers, images;
  try {
    specs = parseSpecs(form.get("specs"));
    colors = parseColors(form.get("colors"));
    options = parseOptions(form.get("options"));
    tiers = parseTiers(form.get("tiers"), price);
    images = imageList.parse(JSON.parse(String(form.get("images") ?? "[]")));
  } catch (e) {
    if (e instanceof LineError) return fail(e.field, e.message);
    return { error: "The photo list couldn't be read. Reload the page and try again." };
  }

  const clash = await db
    .select({ id: products.id })
    .from(products)
    .where(id ? and(eq(products.slug, slug), ne(products.id, id)) : eq(products.slug, slug));
  if (clash.length) return fail("slug", `Another product already uses /products/${slug}. Change the web address.`);

  const values = {
    slug,
    name,
    brand,
    categoryId,
    condition: condition as "new" | "refurbished",
    grade: String(form.get("grade") ?? "").trim() || null,
    price,
    was,
    stock,
    warrantyMonths,
    position,
    highlights: lines(form.get("highlights")),
    specs,
    description: String(form.get("description") ?? "").trim(),
    colors: colors.length ? colors : null,
    options: options.length ? options : null,
    // The form's date/time is Cameroon time (WAT, UTC+1, no daylight saving).
    dealEndsAt: deal ? new Date(`${deal}:00+01:00`) : null,
    bestseller: form.get("bestseller") === "on",
    active: form.get("active") === "on",
    updatedAt: new Date(),
  };

  const savedId = await db.transaction(async (tx) => {
    const pid = id
      ? (await tx.update(products).set(values).where(eq(products.id, id)).returning({ id: products.id }))[0]?.id
      : (await tx.insert(products).values(values).returning({ id: products.id }))[0].id;
    if (!pid) throw new Error("Product not found");
    await tx.delete(productImages).where(eq(productImages.productId, pid));
    if (images.length) {
      await tx.insert(productImages).values(images.map((img, i) => ({ productId: pid, src: img.src, alt: img.alt || name, position: i })));
    }
    await tx.delete(wholesaleTiers).where(eq(wholesaleTiers.productId, pid));
    if (tiers.length) await tx.insert(wholesaleTiers).values(tiers.map((t) => ({ productId: pid, ...t })));
    return pid;
  });

  updateTag(CATALOG_TAG);
  redirect(`/admin/products/${savedId}?saved=1`);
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
  const id = slugify(String(form.get("id") ?? "") || name);
  const image = String(form.get("image") ?? "").trim();
  const position = int(form.get("position")) ?? 0;
  if (!name) return { error: "Give the category a name." };
  if (!id) return { error: "The category code needs at least one letter or number." };
  if (!image) return { error: "Add a category image (a photo URL or an uploaded photo)." };
  if (Number.isNaN(position)) return { error: "Order is a whole number." };

  if (original) {
    if (id !== original) {
      const [taken] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, id));
      if (taken) return { error: `The code "${id}" is already used by another category.` };
    }
    // id changes cascade to products (ON UPDATE CASCADE).
    await db.update(categories).set({ id, name, image, position }).where(eq(categories.id, original));
  } else {
    const [taken] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, id));
    if (taken) return { error: `A category with the code "${id}" already exists.` };
    await db.insert(categories).values({ id, name, image, position });
  }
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

export async function saveRegion(_: FormState, form: FormData): Promise<FormState> {
  await requireSuper();
  const name = String(form.get("name") ?? "");
  const city = String(form.get("city") ?? "").trim();
  const days = int(form.get("days"));
  const fee = int(form.get("fee"));
  if (!city) return { error: "Add the main city." };
  if (days == null || Number.isNaN(days) || days < 0 || days > 60) return { error: "Delivery time is 0 to 60 working days." };
  if (fee == null || Number.isNaN(fee) || fee < 0) return { error: "Enter the delivery fee in FCFA (0 for free)." };
  await db.update(deliveryRegions).set({ city, days, fee }).where(eq(deliveryRegions.name, name));
  updateTag(CATALOG_TAG);
  return { ok: true };
}

/* ------------------------------------------------------------ orders */

const statuses = orders.status.enumValues;

export async function setOrderStatus(id: string, status: string): Promise<FormState> {
  const admin = await requireAdmin();
  if (!statuses.includes(status as (typeof statuses)[number])) return { error: "Unknown status." };
  if (status === "refunded" && admin.level !== "super") return { error: "Only a super admin can mark an order as refunded." };
  const s = status as (typeof statuses)[number];
  await db
    .update(orders)
    .set({ status: s, updatedAt: new Date(), ...(s === "paid" ? { paidAt: sql`coalesce(${orders.paidAt}, now())` } : {}) })
    .where(eq(orders.id, id));
  return { ok: true };
}
