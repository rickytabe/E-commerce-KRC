"use server";

import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { orders } from "@/db/schema";
import { db } from "@/lib/server/db";
import { normalisePhone } from "@/lib/server/orders";

export type TrackState = { error?: "missing" | "notFound" | "tooMany"; values?: { reference: string; phone: string } } | undefined;

/* A few guesses per visitor, per server instance. Guessing is already hopeless
   (a 6-character reference *and* the matching phone), this just keeps it so. */
const WINDOW_MS = 10 * 60_000;
const MAX_TRIES = 10;
const tries = new Map<string, { n: number; since: number }>();

function allowed(key: string) {
  const now = Date.now();
  const t = tries.get(key);
  if (!t || now - t.since > WINDOW_MS) {
    tries.set(key, { n: 1, since: now });
    if (tries.size > 5_000) for (const [k, v] of tries) if (now - v.since > WINDOW_MS) tries.delete(k);
    return true;
  }
  t.n += 1;
  return t.n <= MAX_TRIES;
}

/** "krc es9gdw", "ES9GDW", "KRC-ES9GDW" → "KRC-ES9GDW" */
function normaliseReference(raw: string) {
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^KRC/, "");
  return /^[A-Z0-9]{6}$/.test(code) ? `KRC-${code}` : null;
}

/** Finds an order by its reference and the phone it was placed with, then opens its page. */
export async function trackOrder(_prev: TrackState, form: FormData): Promise<TrackState> {
  const values = { reference: String(form.get("reference") ?? "").trim(), phone: String(form.get("phone") ?? "").trim() };
  const reference = normaliseReference(values.reference);
  const phone = normalisePhone(values.phone);
  if (!values.reference || !values.phone) return { error: "missing", values };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (!allowed(ip)) return { error: "tooMany", values };

  if (!reference || !phone) return { error: "notFound", values };
  const [order] = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.reference, reference), eq(orders.phone, phone)))
    .limit(1);
  if (!order) return { error: "notFound", values };

  redirect(`/order/${order.id}`);
}
