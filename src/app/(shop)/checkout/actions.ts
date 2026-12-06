"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { FapshiError, initiatePay } from "@/lib/server/fapshi";
import { cancelUnpaidOrder, CheckoutError, createOrder, getCustomerOrder, normalisePhone, setPaymentRef, type CartInput } from "@/lib/server/orders";

export type CheckoutState =
  { error?: string; field?: "name" | "phone" | "email" | "region" | "city" | "address" | "cart"; values?: Record<string, string> } | undefined;

const cartSchema = z
  .array(
    z.object({
      productId: z.string().min(1).max(100),
      color: z.string().max(60).optional(),
      options: z.record(z.string().max(60), z.string().max(60)).default({}),
      qty: z.number().int().min(1).max(999),
    }),
  )
  .max(50);

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function origin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Saves the order, opens a Fapshi payment for its total and sends the customer to Fapshi's page.
 * Orders above MAX_ONLINE_PAYMENT are saved as purchase requests and skip Fapshi.
 */
export async function placeOrder(_prev: CheckoutState, form: FormData): Promise<CheckoutState> {
  const values = Object.fromEntries(["name", "phone", "email", "region", "city", "address", "notes", "method"].map((k) => [k, str(form, k)]));
  const fail = (field: NonNullable<CheckoutState>["field"], error: string): CheckoutState => ({ error, field, values });

  if (values.name.length < 2 || values.name.length > 100) return fail("name", "Enter your full name.");
  const phone = normalisePhone(values.phone);
  if (!phone) return fail("phone", "Enter a Cameroon mobile number, for example 6 70 00 00 00.");
  if (values.email && !z.email().safeParse(values.email).success) return fail("email", "Check the email address, or leave it empty.");
  if (!values.region) return fail("region", "Choose a delivery region.");
  if (values.city.length < 2 || values.city.length > 80) return fail("city", "Enter your town or city.");
  if (values.address.length < 4 || values.address.length > 300) return fail("address", "Describe where to deliver: area, street, landmark.");

  let cart: CartInput;
  try {
    cart = cartSchema.parse(JSON.parse(str(form, "cart") || "[]"));
  } catch {
    return fail("cart", "Your cart couldn't be read. Refresh the page and try again.");
  }

  let order: { id: string; reference: string; total: number; paymentMethod: string };
  try {
    order = await createOrder(cart, {
      name: values.name,
      phone,
      email: values.email || undefined,
      region: values.region,
      city: values.city,
      address: values.address,
      notes: values.notes.slice(0, 500) || undefined,
      method: values.method === "orange_money" ? "orange_money" : "mtn_momo",
    });
  } catch (e) {
    if (e instanceof CheckoutError) return fail(e.code === "region" ? "region" : "cart", e.message);
    console.error("[checkout] createOrder failed", e);
    return fail(undefined, "We couldn't save your order. Check your connection and try again.");
  }

  // Purchase request (above the Mobile Money ceiling): no payment link; KRC calls the customer.
  if (order.paymentMethod === "cash_on_delivery") redirect(`/order/${order.id}`);

  const pay = await startPayment(order, values.email || undefined);
  if (pay === "too-large") {
    return fail(
      "cart",
      `Mobile Money can't take a single payment of ${new Intl.NumberFormat("fr-FR").format(order.total)} FCFA. Lower the quantity or split your order, or contact KRC to arrange payment.`,
    );
  }
  // The order exists either way; without a link the order page offers "Pay now" again.
  redirect(pay ?? `/order/${order.id}?payment=unavailable`);
}

/** Starts a fresh payment for an unpaid order (after a failed or abandoned attempt). */
export async function payAgain(orderId: string) {
  const order = await getCustomerOrder(orderId);
  if (!order) redirect("/cart");
  if (order.status !== "pending_payment" || order.paymentMethod === "cash_on_delivery") redirect(`/order/${order.id}`);
  const pay = await startPayment(order);
  if (pay === "too-large") redirect(`/order/${order.id}?payment=too-large`);
  redirect(pay ?? `/order/${order.id}?payment=unavailable`);
}

async function startPayment(order: { id: string; reference: string; total: number }, email?: string): Promise<string | "too-large" | null> {
  try {
    const pay = await initiatePay({
      amount: order.total,
      externalId: order.id,
      redirectUrl: `${await origin()}/order/${order.id}`,
      message: `KRC order ${order.reference}`,
      email,
    });
    await setPaymentRef(order.id, pay.transId);
    return pay.link;
  } catch (e) {
    if (e instanceof FapshiError && e.isAmount) {
      // Can never be paid as it is: close it so it doesn't sit in the admin as "awaiting payment".
      console.warn(`[checkout] Fapshi refused the amount ${order.total} for ${order.reference}; order cancelled.`);
      await cancelUnpaidOrder(order.id, "Cancelled automatically: amount refused by Fapshi (too large for Mobile Money)").catch((err) =>
        console.error(`[checkout] couldn't cancel ${order.reference}`, err),
      );
      return "too-large" as const;
    }
    console.error(`[checkout] Fapshi initiate-pay failed for ${order.reference}`, e);
    return null;
  }
}
