import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * Fapshi collections (MTN MoMo + Orange Money), docs: https://docs.fapshi.com
 *
 * FAPSHI_BASE_URL is https://sandbox.fapshi.com for practice (no real money)
 * and https://live.fapshi.com in production. The API user and key are
 * secrets: they stay on the server and never reach the browser.
 *
 * Fapshi has no idempotency keys and sends each webhook only once, so the
 * shop never trusts a redirect or a webhook body on its own: it always asks
 * GET /payment-status/{transId} before marking an order paid.
 */

export type FapshiStatus = "CREATED" | "PENDING" | "SUCCESSFUL" | "FAILED" | "EXPIRED";

export type FapshiPayment = {
  transId: string;
  status: FapshiStatus;
  medium?: string; // "mobile money" | "orange money"
  amount: number;
  revenue?: number;
  payerName?: string;
  email?: string;
  externalId?: string;
  userId?: string;
  financialTransId?: string;
  dateInitiated?: string;
  dateConfirmed?: string;
};

function config() {
  const base = process.env.FAPSHI_BASE_URL;
  const apiuser = process.env.FAPSHI_API_USER;
  const apikey = process.env.FAPSHI_API_KEY;
  if (!base || !apiuser || !apikey) throw new Error("Fapshi isn't configured (FAPSHI_BASE_URL, FAPSHI_API_USER, FAPSHI_API_KEY).");
  return { base: base.replace(/\/+$/, ""), headers: { apiuser, apikey, "content-type": "application/json" } };
}

export const isSandbox = () => (process.env.FAPSHI_BASE_URL ?? "").includes("sandbox");

export class FapshiError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
  ) {
    super(`Fapshi request failed (${status}): ${detail}`);
  }
  /** Fapshi refused the amount itself (too large for Mobile Money, or below 100). Retrying won't help. */
  get isAmount() {
    return this.status === 400 && /amount/i.test(this.detail);
  }
}

async function call<T>(path: string, init?: { method?: "GET" | "POST"; body?: unknown }): Promise<T> {
  const { base, headers } = config();
  const res = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & { message?: string };
  if (!res.ok) throw new FapshiError(res.status, `${path}: ${data.message ?? "no message"}`);
  return data;
}

/** Starts a payment on Fapshi's hosted page. The link stays valid for 24 hours. */
export function initiatePay(input: { amount: number; externalId: string; redirectUrl: string; message: string; email?: string }) {
  if (!Number.isInteger(input.amount) || input.amount < 100) throw new Error("Fapshi needs a whole amount of at least 100 FCFA.");
  return call<{ link: string; transId: string; dateInitiated: string }>("/initiate-pay", {
    method: "POST",
    body: {
      amount: input.amount,
      externalId: input.externalId,
      redirectUrl: input.redirectUrl,
      message: input.message.slice(0, 250),
      ...(input.email ? { email: input.email } : {}),
    },
  });
}

export function paymentStatus(transId: string) {
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(transId)) throw new Error("Not a Fapshi transaction id");
  return call<FapshiPayment>(`/payment-status/${encodeURIComponent(transId)}`);
}

/** Constant-time check of the static x-wh-secret header Fapshi sends with webhooks. */
export function webhookSecretMatches(received: string | null) {
  const expected = process.env.FAPSHI_WEBHOOK_SECRET;
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
