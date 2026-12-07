import "server-only";
import { randomInt } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { deliveryRegions, orderEvents, orderItems, orders, products, wholesaleTiers } from "@/db/schema";
import { MAX_ONLINE_PAYMENT, unitPriceFor } from "@/lib/catalog";
import { isRequestOnly } from "@/lib/contact";
import { CATALOG_TAG } from "./catalog";
import { db } from "./db";
import { paymentStatus, type FapshiPayment } from "./fapshi";

/**
 * Checkout on the server. The browser only says which products, options and
 * quantities it wants; every price, delivery fee and total is worked out here
 * from the database, so a tampered cart can't change what anyone pays.
 */

export type CartInput = { productId: string; color?: string; options: Record<string, string>; qty: number }[];

export type Customer = {
  name: string;
  phone: string; // normalised +2376XXXXXXXX
  email?: string;
  region: string;
  city: string;
  address: string;
  notes?: string;
  method: "mtn_momo" | "orange_money";
};

export class CheckoutError extends Error {
  constructor(
    message: string,
    readonly code: "empty" | "unavailable" | "stock" | "region" | "variant",
    readonly productName?: string,
  ) {
    super(message);
  }
}

/** Cameroon mobile numbers: 9 digits starting with 6, with or without +237. */
export function normalisePhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00237")) d = d.slice(5);
  else if (d.startsWith("237") && d.length === 12) d = d.slice(3);
  return /^6\d{8}$/.test(d) ? `+237${d}` : null;
}

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
const newReference = () => `KRC-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

/** Prices the cart from the database and saves it as a pending_payment order. */
export async function createOrder(cart: CartInput, customer: Customer) {
  const lines = cart.filter((l) => Number.isInteger(l.qty) && l.qty > 0).slice(0, 50);
  if (lines.length === 0) throw new CheckoutError("Your cart is empty.", "empty");

  const ids = [...new Set(lines.map((l) => l.productId))];
  const [rows, tiers, [region]] = await Promise.all([
    db
      .select({
        id: products.id,
        name: products.name,
        price: products.price,
        cost: products.cost,
        stock: products.stock,
        active: products.active,
        colors: products.colors,
        options: products.options,
      })
      .from(products)
      .where(inArray(products.id, ids)),
    db.select().from(wholesaleTiers).where(inArray(wholesaleTiers.productId, ids)),
    db.select().from(deliveryRegions).where(eq(deliveryRegions.name, customer.region)),
  ]);
  if (!region) throw new CheckoutError("Choose a delivery region from the list.", "region");

  const byId = new Map(rows.map((r) => [r.id, r]));
  const wanted = new Map<string, number>(); // total qty per product across variants

  const items = lines.map((l) => {
    const p = byId.get(l.productId);
    if (!p || !p.active) throw new CheckoutError("A product in your cart is no longer sold.", "unavailable");
    if (isRequestOnly(p)) throw new CheckoutError(`${p.name} is sold through our team on WhatsApp. Remove it from your cart and use Request to buy.`, "unavailable", p.name);
    if (l.color && !p.colors?.some((c) => c.name === l.color)) throw new CheckoutError("A colour in your cart is no longer offered.", "variant", p.name);

    let delta = 0;
    const picked: string[] = [];
    for (const g of p.options ?? []) {
      const v = g.values.find((x) => x.label === l.options?.[g.name]) ?? g.values[0];
      if (!v) continue;
      delta += v.priceDelta ?? 0;
      picked.push(v.label);
    }
    wanted.set(p.id, (wanted.get(p.id) ?? 0) + l.qty);

    const unit = unitPriceFor(
      p.price,
      l.qty,
      tiers.filter((t) => t.productId === p.id),
      delta,
    );
    return {
      productId: p.id,
      name: p.name,
      variant: [l.color, ...picked].filter(Boolean).join(" · ") || null,
      unitPrice: unit,
      unitCost: p.cost,
      qty: l.qty,
      lineTotal: unit * l.qty,
    };
  });

  for (const [id, qty] of wanted) {
    const p = byId.get(id)!;
    if (qty > p.stock) {
      throw new CheckoutError(
        p.stock === 0 ? `${p.name} just sold out.` : `Only ${p.stock} of ${p.name} left. Lower the quantity in your cart.`,
        "stock",
        p.name,
      );
    }
  }

  const subtotal = items.reduce((n, i) => n + i.lineTotal, 0);
  const total = subtotal + region.fee;

  for (let attempt = 0; ; attempt++) {
    try {
      const created = await db.transaction(async (tx) => {
        const [order] = await tx
          .insert(orders)
          .values({
            reference: newReference(),
            customerName: customer.name,
            phone: customer.phone,
            email: customer.email || null,
            region: region.name,
            city: customer.city,
            address: customer.address,
            notes: customer.notes || null,
            subtotal,
            deliveryFee: region.fee,
            total,
            // Above the Mobile Money ceiling the order becomes a purchase request: KRC arranges payment.
            paymentMethod: total > MAX_ONLINE_PAYMENT ? "cash_on_delivery" : customer.method,
          })
          .returning({ id: orders.id, reference: orders.reference, total: orders.total, paymentMethod: orders.paymentMethod });
        await tx.insert(orderItems).values(items.map((i) => ({ ...i, orderId: order.id })));
        return order;
      });
      await logOrderEvent(created.id, "pending_payment");
      return created;
    } catch (e) {
      // Unique reference clash: try a fresh one (rare; 31^6 combinations).
      if (attempt < 3 && String((e as { code?: string }).code ?? (e as { cause?: { code?: string } }).cause?.code) === "23505") continue;
      throw e;
    }
  }
}

type OrderStatus = (typeof orders.status.enumValues)[number];

/**
 * Adds a line to the order's tracking history. Best effort and outside any transaction: the
 * history must never block an order, a payment or a status change (and until the order_events
 * migration has run, the table may not exist yet).
 */
export async function logOrderEvent(orderId: string, status: OrderStatus | null, note?: string | null) {
  try {
    await db.insert(orderEvents).values({ orderId, status, note: note?.trim() || null });
  } catch (e) {
    console.warn(`[orders] couldn't record tracking event for ${orderId}`, (e as Error).message);
  }
}

/** The tracking history, oldest first; empty if there is none (or no table yet). */
export async function getOrderEvents(orderId: string) {
  try {
    return await db
      .select({ id: orderEvents.id, status: orderEvents.status, note: orderEvents.note, createdAt: orderEvents.createdAt })
      .from(orderEvents)
      .where(eq(orderEvents.orderId, orderId))
      .orderBy(asc(orderEvents.createdAt), asc(orderEvents.id));
  } catch {
    return [];
  }
}

export async function setPaymentRef(orderId: string, transId: string) {
  await db
    .update(orders)
    .set({ paymentRef: transId, updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending_payment")));
}

/** Closes an unpaid order that can never be paid (e.g. Fapshi refused its amount). Stock was never taken. */
export async function cancelUnpaidOrder(orderId: string, reason: string) {
  const done = await db
    .update(orders)
    .set({ status: "cancelled", notes: sql`concat_ws(' ', ${orders.notes}, ${`[${reason}]`}::text)`, updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), eq(orders.status, "pending_payment")))
    .returning({ id: orders.id });
  if (done.length) await logOrderEvent(orderId, "cancelled");
}

const MEDIUM: Record<string, "mtn_momo" | "orange_money"> = { "mobile money": "mtn_momo", "orange money": "orange_money" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Asks Fapshi for the real state of a payment and, if it succeeded for the
 * full amount, marks its order paid and takes the items out of stock. Safe to
 * call any number of times (webhook, return page, retries): the order only
 * moves from pending_payment to paid once.
 */
export async function reconcilePayment(transId: string): Promise<{ payment: FapshiPayment; changed: boolean }> {
  const payment = await paymentStatus(transId);
  const orderId = payment.externalId ?? "";
  if (!UUID.test(orderId) || payment.status !== "SUCCESSFUL") return { payment, changed: false };

  const changed = await db.transaction(async (tx) => {
    const [order] = await tx.select({ id: orders.id, total: orders.total, status: orders.status }).from(orders).where(eq(orders.id, orderId)).for("update");
    if (!order) return false;
    if (payment.amount < order.total) {
      console.error(`[fapshi] ${transId} paid ${payment.amount} but order ${orderId} totals ${order.total}; not marking paid.`);
      return false;
    }
    if (order.status !== "pending_payment") {
      if (order.status === "cancelled") console.error(`[fapshi] ${transId} succeeded for cancelled order ${orderId}; refund or reopen it.`);
      return false;
    }

    await tx
      .update(orders)
      .set({
        status: "paid",
        paidAt: payment.dateConfirmed ? new Date(payment.dateConfirmed) : new Date(),
        paymentRef: transId,
        ...(payment.medium && MEDIUM[payment.medium] ? { paymentMethod: MEDIUM[payment.medium] } : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, orderId));

    const items = await tx.select({ productId: orderItems.productId, qty: orderItems.qty }).from(orderItems).where(eq(orderItems.orderId, orderId));
    for (const i of items) {
      if (!i.productId) continue;
      // The money is already taken, so never fail here: clamp at 0 and let staff sort out an oversell.
      await tx
        .update(products)
        .set({ stock: sql`greatest(${products.stock} - ${i.qty}, 0)`, updatedAt: new Date() })
        .where(eq(products.id, i.productId));
    }
    return true;
  });

  if (changed) {
    await logOrderEvent(orderId, "paid");
    revalidateTag(CATALOG_TAG, "max");
  }
  return { payment, changed };
}

/** What the customer's order page shows. The order id (a random UUID) is the key, so references can't be guessed. */
export async function getCustomerOrder(id: string) {
  if (!UUID.test(id)) return null;
  const order = await db.query.orders.findFirst({
    where: eq(orders.id, id),
    columns: {
      id: true,
      reference: true,
      status: true,
      customerName: true,
      phone: true,
      region: true,
      city: true,
      address: true,
      subtotal: true,
      deliveryFee: true,
      total: true,
      paymentMethod: true,
      paymentRef: true,
      createdAt: true,
      paidAt: true,
      updatedAt: true,
    },
  });
  if (!order) return null;
  const items = await db
    .select({
      id: orderItems.id,
      name: orderItems.name,
      variant: orderItems.variant,
      unitPrice: orderItems.unitPrice,
      qty: orderItems.qty,
      lineTotal: orderItems.lineTotal,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, id))
    .orderBy(orderItems.id);
  const [events, [region]] = await Promise.all([
    getOrderEvents(id),
    db.select({ days: deliveryRegions.days }).from(deliveryRegions).where(eq(deliveryRegions.name, order.region)),
  ]);
  return { ...order, items, events, deliveryDays: region?.days ?? null };
}
