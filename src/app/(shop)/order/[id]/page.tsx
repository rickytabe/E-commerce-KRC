import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { OrderView, type PaymentState } from "@/components/store/order-view";
import { getCustomerOrder, reconcilePayment } from "@/lib/server/orders";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

/** Where Fapshi sends the customer back after paying. Private: the random order id is the key. */
export default function OrderPage({ params, searchParams }: PageProps<"/order/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-[880px] px-4 py-6" aria-busy="true" />}>
      <Order params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Order({ params, searchParams }: Pick<PageProps<"/order/[id]">, "params" | "searchParams">) {
  await connection();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  let order = await getCustomerOrder(id);
  if (!order) notFound();

  // Webhooks are sent once and can be missed, so the return page asks Fapshi too.
  const request = order.paymentMethod === "cash_on_delivery";
  let payment: PaymentState = request ? "request" : sp.payment === "unavailable" ? "unavailable" : sp.payment === "too-large" ? "too-large" : "pending";
  if (!request && order.status === "pending_payment" && order.paymentRef) {
    try {
      const { payment: p, changed } = await reconcilePayment(order.paymentRef);
      if (changed) order = (await getCustomerOrder(id)) ?? order;
      if (p.status === "FAILED" || p.status === "EXPIRED") payment = "failed";
    } catch (e) {
      console.error(`[order] status check for ${order.reference} failed`, e);
    }
  }

  const { paymentRef: _ref, ...shown } = order; // eslint-disable-line @typescript-eslint/no-unused-vars
  return (
    <OrderView
      order={{
        ...shown,
        createdAt: order.createdAt.toISOString(),
        paidAt: order.paidAt?.toISOString() ?? null,
        updatedAt: order.updatedAt.toISOString(),
        events: order.events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() })),
      }}
      payment={order.status === "pending_payment" || payment === "too-large" ? payment : "done"}
    />
  );
}
