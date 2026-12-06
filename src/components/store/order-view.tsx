"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Clock, PhoneCall, RefreshCw, XCircle } from "lucide-react";
import { payAgain } from "@/app/(shop)/checkout/actions";
import { formatXAF } from "@/lib/catalog";
import { useRememberOrder } from "./my-orders";
import { useStore } from "./store-context";

export type PaymentState = "pending" | "failed" | "unavailable" | "too-large" | "request" | "done";

type Order = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  phone: string;
  region: string;
  city: string;
  address: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  createdAt: string;
  paidAt: string | null;
  items: { id: number; name: string; variant: string | null; unitPrice: number; qty: number; lineTotal: number }[];
};

const POLL_MS = 12_000; // Fapshi allows 6 status checks a minute per payment.
const POLL_FOR_MS = 3 * 60_000;

export function OrderView({ order, payment }: { order: Order; payment: PaymentState }) {
  const { t, clear } = useStore();
  const router = useRouter();
  const [checking, startCheck] = useTransition();
  const started = useRef(0);
  const [pollingDone, setPollingDone] = useState(false);
  const paid = !["pending_payment", "cancelled", "refunded"].includes(order.status);
  useRememberOrder({ id: order.id, reference: order.reference, total: order.total, createdAt: order.createdAt, status: order.status });

  const request = payment === "request" && order.status === "pending_payment";

  // Paid or requested: the cart has been bought (or handed to KRC), so empty it on this device.
  useEffect(() => {
    if (paid || request) clear();
  }, [paid, request, clear]);

  // Waiting: re-check quietly for a few minutes while the customer confirms on their phone.
  useEffect(() => {
    if (payment !== "pending") return;
    if (!started.current) started.current = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - started.current > POLL_FOR_MS) {
        clearInterval(timer);
        setPollingDone(true);
        return;
      }
      if (!document.hidden) startCheck(() => router.refresh());
    }, POLL_MS);
    return () => clearInterval(timer);
  }, [payment, router]);

  const head = paid
    ? {
        icon: <CheckCircle2 className="size-8 text-green" aria-hidden />,
        title: t.orderPaidTitle,
        body: t.orderPaidBody,
        tone: "border-green/30 bg-green-tint",
      }
    : request
      ? { icon: <PhoneCall className="size-8 text-green" aria-hidden />, title: t.orderRequestTitle, body: t.orderRequestBody, tone: "border-green/30 bg-green-tint" }
      : payment === "too-large"
      ? { icon: <XCircle className="size-8 text-red" aria-hidden />, title: t.orderTooLargeTitle, body: t.orderTooLargeBody, tone: "border-red/30 bg-red-tint" }
      : order.status !== "pending_payment"
        ? {
            icon: <XCircle className="size-8 text-muted" aria-hidden />,
            title: t.orderClosedTitle(t.orderStatus[order.status] ?? order.status),
            body: "",
            tone: "border-line bg-white",
          }
        : payment === "failed"
          ? { icon: <XCircle className="size-8 text-red" aria-hidden />, title: t.orderFailedTitle, body: t.orderFailedBody, tone: "border-red/30 bg-red-tint" }
          : payment === "unavailable"
            ? {
                icon: <XCircle className="size-8 text-amber" aria-hidden />,
                title: t.orderPendingTitle,
                body: t.orderUnavailable,
                tone: "border-amber/40 bg-amber-tint",
              }
            : {
                icon: <Clock className="size-8 text-amber" aria-hidden />,
                title: t.orderPendingTitle,
                body: t.orderPendingBody,
                tone: "border-amber/40 bg-amber-tint",
              };

  const canPay = order.status === "pending_payment" && !request;

  return (
    <div className="mx-auto max-w-[880px] px-4 py-6 lg:px-6">
      <section className={`rounded-lg border p-5 sm:p-6 ${head.tone}`} aria-live="polite">
        <div className="flex items-start gap-4">
          {head.icon}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold sm:text-2xl">{head.title}</h1>
            {head.body && <p className="mt-1 text-ink-2">{head.body}</p>}
            {canPay && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <form action={payAgain.bind(null, order.id)}>
                  <PayNow label={`${t.orderPayNow} · ${formatXAF(order.total)}`} />
                </form>
                {(payment === "pending" || pollingDone) && (
                  <button
                    type="button"
                    onClick={() => startCheck(() => router.refresh())}
                    disabled={checking}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 font-semibold hover:bg-surface disabled:opacity-60"
                  >
                    <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden />
                    {t.orderCheckAgain}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_280px]">
        <section className="rounded-lg border border-line bg-white p-4 sm:p-6" aria-labelledby="items-title">
          <h2 id="items-title" className="text-lg font-bold">
            {t.orderItems}
          </h2>
          <ul className="mt-2 divide-y divide-line">
            {order.items.map((i) => (
              <li key={i.id} className="flex items-start justify-between gap-3 py-3 text-sm">
                <span className="min-w-0">
                  <span className="font-semibold">{i.name}</span>
                  <span className="block text-xs text-muted">
                    {t.coQty(i.qty)} × {formatXAF(i.unitPrice)}
                    {i.variant && ` · ${i.variant}`}
                  </span>
                </span>
                <span className="tabular shrink-0 font-semibold">{formatXAF(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-2">{t.subtotal(order.items.reduce((n, i) => n + i.qty, 0))}</dt>
              <dd className="tabular">{formatXAF(order.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-ink-2">{t.delivery}</dt>
              <dd className="tabular">{formatXAF(order.deliveryFee)}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-2">
              <dt className="font-bold">{t.coTotal}</dt>
              <dd className="tabular text-lg font-bold">{formatXAF(order.total)}</dd>
            </div>
          </dl>
        </section>

        <aside className="h-fit space-y-4 rounded-lg border border-line bg-white p-5 text-sm">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{t.orderReference}</h2>
            <p className="tabular mt-1 text-lg font-bold">{order.reference}</p>
            <p className="mt-1 text-xs text-muted">{t.orderKeep}</p>
          </div>
          <div className="border-t border-line pt-4">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted">{t.orderDeliverTo}</h2>
            <p className="mt-1 font-semibold">{order.customerName}</p>
            <p className="tabular text-ink-2">{order.phone}</p>
            <p className="text-ink-2">{order.address}</p>
            <p className="text-ink-2">
              {order.city}, {order.region}
            </p>
          </div>
          <Link href="/products" className="block font-semibold text-blue hover:underline">
            {t.continueShopping}
          </Link>
        </aside>
      </div>
    </div>
  );
}

function PayNow({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 items-center rounded-lg bg-green px-5 font-semibold text-white transition-transform hover:bg-green-hover active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
    >
      {label}
    </button>
  );
}
