import { webhookSecretMatches } from "@/lib/server/fapshi";
import { reconcilePayment } from "@/lib/server/orders";

/**
 * Fapshi webhook (set this URL and the secret on the KRC service:
 * Developers → Webhooks, or Sandbox → Sandbox webhook).
 *
 * Fapshi posts the payment-status payload when a payment ends (SUCCESSFUL,
 * FAILED or EXPIRED) and never retries. The body is only a hint: we check the
 * secret, then ask Fapshi for the real status before touching the order.
 */
export async function POST(request: Request) {
  if (!webhookSecretMatches(request.headers.get("x-wh-secret"))) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { transId?: unknown } | null;
  const transId = typeof body?.transId === "string" ? body.transId : "";
  if (!transId) return Response.json({ error: "missing transId" }, { status: 400 });

  try {
    const { payment, changed } = await reconcilePayment(transId);
    return Response.json({ ok: true, status: payment.status, changed });
  } catch (e) {
    console.error(`[fapshi] webhook for ${transId} failed`, e);
    // 500 so the failure shows in Fapshi's logs; the order page re-checks on its own.
    return Response.json({ error: "could not confirm payment" }, { status: 500 });
  }
}
