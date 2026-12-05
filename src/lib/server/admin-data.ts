import "server-only";
import { and, asc, count, desc, eq, ilike, inArray, isNull, lte, or, sql, sum } from "drizzle-orm";
import { categories, deliveryRegions, orderItems, orders, productImages, products, wholesaleTiers } from "@/db/schema";
import { connection } from "next/server";
import { db } from "./db";

/* Admin reads go straight to the database (no shop cache): admins must see
   hidden products and their own edits immediately. Each read starts with
   connection() so it runs per request and is never prerendered at build. */

export const LOW_STOCK = 5;

/* Correlated subqueries below use plain SQL with aliases: Drizzle leaves
   columns unqualified in single-table selects, so a bare "id" inside a
   subquery would bind to the inner table's own id. */

export async function getOverview() {
  await connection();
  const paidStatuses = ["paid", "packed", "shipped", "delivered"] as const;
  // Paid sales per day in shop time (Cameroon), last 30 days including today.
  // The zone is a fixed constant written into the SQL: as a bound parameter it would
  // appear twice ($1, $6) and Postgres wouldn't match the SELECT to the GROUP BY.
  const dayExpr = sql<string>`to_char((${orders.paidAt} at time zone ${sql.raw(`'${SHOP_TZ}'`)})::date, 'YYYY-MM-DD')`;
  // Independent reads, so they go to the database together.
  const lineCost = sql`coalesce(${orderItems.unitCost}, ${products.cost})`;
  const paid30 = and(inArray(orders.status, [...paidStatuses]), sql`${orders.paidAt} > now() - interval '30 days'`);
  const [[p], byStatus, [rev], daily, recent, lowStock, [margin], topSellers] = await Promise.all([
    db
      .select({
        active: sql<number>`count(*) filter (where ${products.active})::int`,
        hidden: sql<number>`count(*) filter (where not ${products.active})::int`,
        outOfStock: sql<number>`count(*) filter (where ${products.active} and ${products.stock} = 0)::int`,
        lowStock: sql<number>`count(*) filter (where ${products.active} and ${products.stock} between 1 and ${LOW_STOCK})::int`,
        stockValue: sql<number>`coalesce(sum(${products.price}::bigint * ${products.stock}) filter (where ${products.active}), 0)::bigint`,
        units: sql<number>`coalesce(sum(${products.stock}) filter (where ${products.active}), 0)::int`,
        // Stock at cost, and the same stock at selling prices, for products with a cost price.
        stockCost: sql<number>`coalesce(sum(${products.cost}::bigint * ${products.stock}) filter (where ${products.active} and ${products.cost} is not null), 0)::bigint`,
        stockCostedValue: sql<number>`coalesce(sum(${products.price}::bigint * ${products.stock}) filter (where ${products.active} and ${products.cost} is not null), 0)::bigint`,
        missingCost: sql<number>`count(*) filter (where ${products.active} and ${products.cost} is null)::int`,
      })
      .from(products),
    db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status),
    db
      .select({
        total: sql<number>`coalesce(${sum(orders.total)}, 0)::bigint`,
        last30: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.paidAt} > now() - interval '30 days'), 0)::bigint`,
        count30: sql<number>`count(*) filter (where ${orders.paidAt} > now() - interval '30 days')::int`,
        orders: sql<number>`count(*)::int`,
        delivery30: sql<number>`coalesce(sum(${orders.deliveryFee}) filter (where ${orders.paidAt} > now() - interval '30 days'), 0)::bigint`,
        prev30: sql<number>`coalesce(sum(${orders.total}) filter (where ${orders.paidAt} > now() - interval '60 days' and ${orders.paidAt} <= now() - interval '30 days'), 0)::bigint`,
      })
      .from(orders)
      .where(inArray(orders.status, [...paidStatuses])),
    db
      .select({ day: dayExpr, total: sql<number>`sum(${orders.total})::bigint`, n: count() })
      .from(orders)
      .where(and(inArray(orders.status, [...paidStatuses]), sql`${orders.paidAt} > now() - interval '31 days'`))
      .groupBy(dayExpr),
    db
      .select({ id: orders.id, reference: orders.reference, customerName: orders.customerName, total: orders.total, status: orders.status, createdAt: orders.createdAt })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(8),
    db
      .select({ id: products.id, name: products.name, stock: products.stock })
      .from(products)
      .where(and(eq(products.active, true), lte(products.stock, LOW_STOCK)))
      .orderBy(asc(products.stock), asc(products.name))
      .limit(8),
    // Profit on items sold in the last 30 days. Uses the cost saved on the order
    // line, or the product's current cost price when the line has none.
    db
      .select({
        sales: sql<number>`coalesce(sum(${orderItems.lineTotal}), 0)::bigint`,
        costedSales: sql<number>`coalesce(sum(${orderItems.lineTotal}) filter (where ${lineCost} is not null), 0)::bigint`,
        profit: sql<number>`coalesce(sum(${orderItems.lineTotal} - ${orderItems.qty}::bigint * ${lineCost}) filter (where ${lineCost} is not null), 0)::bigint`,
        units: sql<number>`coalesce(sum(${orderItems.qty}), 0)::int`,
        missing: sql<number>`count(*) filter (where ${lineCost} is null)::int`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .leftJoin(products, eq(products.id, orderItems.productId))
      .where(paid30),
    db
      .select({
        id: orderItems.productId,
        name: sql<string>`min(${orderItems.name})`,
        qty: sql<number>`sum(${orderItems.qty})::int`,
        revenue: sql<number>`sum(${orderItems.lineTotal})::bigint`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(paid30)
      .groupBy(orderItems.productId)
      .orderBy(desc(sql`sum(${orderItems.lineTotal})`))
      .limit(5),
  ]);
  const byDay = new Map(daily.map((d) => [d.day, { total: Number(d.total), n: d.n }]));
  const salesDays = lastDays(30).map((date) => ({ date, total: byDay.get(date)?.total ?? 0, orders: byDay.get(date)?.n ?? 0 }));

  return {
    products: { ...p, stockValue: Number(p.stockValue), stockCost: Number(p.stockCost), stockCostedValue: Number(p.stockCostedValue) },
    orders: Object.fromEntries(byStatus.map((r) => [r.status, r.n])) as Record<string, number>,
    revenue: { total: Number(rev.total), orders: rev.orders, last30: Number(rev.last30), count30: rev.count30, prev30: Number(rev.prev30), delivery30: Number(rev.delivery30), days: salesDays },
    profit: { sales: Number(margin.sales), costedSales: Number(margin.costedSales), profit: Number(margin.profit), units: margin.units, missing: margin.missing },
    topSellers: topSellers.map((t) => ({ ...t, revenue: Number(t.revenue) })),
    recent,
    lowStock,
  };
}

/** The shop's own time zone: "today" and daily totals follow Cameroon time. */
export const SHOP_TZ = "Africa/Douala";

/** The last n calendar days in shop time, oldest first, as YYYY-MM-DD. */
function lastDays(n: number) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ }).format(new Date());
  const base = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: n }, (_, i) => new Date(base - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

/** Product names and ids for a set of shop slugs (traffic reports products by slug). */
export async function getProductNamesBySlug(slugs: string[]) {
  if (slugs.length === 0) return new Map<string, { id: string; name: string }>();
  const rows = await db.select({ slug: products.slug, id: products.id, name: products.name }).from(products).where(inArray(products.slug, slugs));
  return new Map(rows.map((r) => [r.slug, { id: r.id, name: r.name }]));
}

const productSorts = {
  shop: [asc(products.position), asc(products.name)],
  name: [asc(products.name)],
  "price-asc": [asc(products.price), asc(products.name)],
  "price-desc": [desc(products.price), asc(products.name)],
  stock: [asc(products.stock), asc(products.name)],
  // Thinnest profit first; products without a cost price go last.
  margin: [sql`(${products.price} - ${products.cost})::float / ${products.price} asc nulls last`, asc(products.name)],
  newest: [desc(products.addedAt), asc(products.name)],
} as const;
export type ProductSort = keyof typeof productSorts;

export async function listAdminProducts(f: { q?: string; category?: string; status?: string; brand?: string; sort?: string }) {
  await connection();
  const where = [];
  if (f.q) {
    const like = `%${f.q}%`;
    where.push(or(ilike(products.name, like), ilike(products.brand, like), ilike(products.slug, like)));
  }
  if (f.category) where.push(eq(products.categoryId, f.category));
  if (f.brand) where.push(eq(products.brand, f.brand));
  if (f.status === "active") where.push(eq(products.active, true));
  if (f.status === "hidden") where.push(eq(products.active, false));
  if (f.status === "low") where.push(and(eq(products.active, true), lte(products.stock, LOW_STOCK)));
  if (f.status === "no-cost") where.push(isNull(products.cost));

  const rows = await db
    .select({
      id: products.id,
      slug: products.slug,
      name: products.name,
      brand: products.brand,
      categoryId: products.categoryId,
      price: products.price,
      was: products.was,
      cost: products.cost,
      stock: products.stock,
      active: products.active,
      condition: products.condition,
      image: sql<string | null>`(select pi.src from product_images pi where pi.product_id = "products"."id" order by pi.position limit 1)`,
    })
    .from(products)
    .where(where.length ? and(...where) : undefined)
    .orderBy(...(productSorts[f.sort as ProductSort] ?? productSorts.shop));
  return rows;
}

export async function listBrands() {
  await connection();
  const rows = await db.select({ brand: products.brand, n: count() }).from(products).groupBy(products.brand).orderBy(desc(count()), asc(products.brand));
  return rows.map((r) => r.brand);
}

/** Suggestions for the product form, taken from what's already in the shop. */
export async function getProductFormHints() {
  await connection();
  const [specRows, optionRows, colorRows] = await Promise.all([
    db.execute<{ category_id: string; k: string; n: number }>(
      sql`select p.category_id, s->>0 as k, count(*)::int as n from products p, jsonb_array_elements(p.specs) s group by 1, 2 order by 3 desc, 2`,
    ),
    db.execute<{ k: string; v: string }>(
      sql`select o->>'name' as k, v->>'label' as v from products p, jsonb_array_elements(coalesce(p.options, '[]'::jsonb)) o, jsonb_array_elements(o->'values') v group by 1, 2 order by 1, 2`,
    ),
    db.execute<{ name: string; hex: string }>(
      sql`select distinct on (lower(c->>'name')) c->>'name' as name, c->>'hex' as hex from products p, jsonb_array_elements(coalesce(p.colors, '[]'::jsonb)) c order by lower(c->>'name')`,
    ),
  ]);
  const specsByCategory: Record<string, string[]> = {};
  const specTotals = new Map<string, number>();
  for (const r of specRows.rows) {
    (specsByCategory[r.category_id] ??= []).push(r.k);
    specTotals.set(r.k, (specTotals.get(r.k) ?? 0) + r.n);
  }
  const optionValues: Record<string, string[]> = {};
  for (const r of optionRows.rows) (optionValues[r.k] ??= []).push(r.v);
  return {
    brands: await listBrands(),
    specsByCategory,
    specNames: [...specTotals.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k),
    optionValues,
    colors: colorRows.rows,
  };
}
export type ProductFormHints = Awaited<ReturnType<typeof getProductFormHints>>;

export async function getAdminProduct(id: string) {
  await connection();
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) return null;
  const [images, tiers, used] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.position)),
    db.select().from(wholesaleTiers).where(eq(wholesaleTiers.productId, id)).orderBy(asc(wholesaleTiers.minQty)),
    db.select({ n: count() }).from(orderItems).where(eq(orderItems.productId, id)),
  ]);
  return { ...p, images, tiers, orderCount: used[0].n };
}

export async function listCategories() {
  await connection();
  return db
    .select({
      id: categories.id,
      name: categories.name,
      image: categories.image,
      position: categories.position,
      productCount: sql<number>`(select count(*) from products p where p.category_id = "categories"."id")::int`,
    })
    .from(categories)
    .orderBy(asc(categories.position));
}

export async function listRegions() {
  await connection();
  return db.select().from(deliveryRegions).orderBy(asc(deliveryRegions.position));
}

export async function listOrders(f: { status?: string; q?: string }) {
  await connection();
  const where = [];
  if (f.status === "to_ship") where.push(inArray(orders.status, ["paid", "packed"]));
  else if (f.status) where.push(eq(orders.status, f.status as (typeof orders.status.enumValues)[number]));
  if (f.q) {
    const like = `%${f.q}%`;
    where.push(or(ilike(orders.reference, like), ilike(orders.customerName, like), ilike(orders.phone, like)));
  }
  return db
    .select({
      id: orders.id,
      reference: orders.reference,
      customerName: orders.customerName,
      phone: orders.phone,
      region: orders.region,
      total: orders.total,
      status: orders.status,
      paymentMethod: orders.paymentMethod,
      createdAt: orders.createdAt,
      items: sql<number>`(select coalesce(sum(oi.qty), 0) from order_items oi where oi.order_id = "orders"."id")::int`,
    })
    .from(orders)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(orders.createdAt))
    .limit(200);
}

export async function getOrder(id: string) {
  await connection();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [o] = await db.select().from(orders).where(eq(orders.id, id));
  if (!o) return null;
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id)).orderBy(asc(orderItems.id));
  return { ...o, items };
}

export type StaffMember = { userId: string; level: "super" | "admin"; email: string; name: string; banned: boolean; createdAt: Date };

export async function listStaff(): Promise<StaffMember[]> {
  await connection();
  const res = await db.execute<{ user_id: string; level: "super" | "admin"; email: string; name: string; banned: boolean | null; created_at: string }>(sql`
    select s.user_id, s.level, s.created_at, u.email, u.name, u.banned
    from staff s join neon_auth."user" u on u.id::text = s.user_id
    order by s.level desc, lower(u.name)`);
  return res.rows.map((r) => ({ userId: r.user_id, level: r.level, email: r.email, name: r.name, banned: Boolean(r.banned), createdAt: new Date(r.created_at) }));
}
