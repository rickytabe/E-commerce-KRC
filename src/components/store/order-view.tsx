"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { CheckCircle2, Clock, MessageSquareText, Package, PackageCheck, PhoneCall, RefreshCw, Truck, XCircle } from "lucide-react";
import { payAgain } from "@/app/(shop)/checkout/actions";
import { formatXAF } from "@/lib/catalog";
import { buildTimeline, type TrackEvent } from "@/lib/order-tracking";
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
  updatedAt: string;
  events: TrackEvent[];
  deliveryDays: number | null;
  items: { id: number; name: string; variant: string | null; unitPrice: number; qty: number; lineTotal: number }[];
};

const POLL_MS = 12_000; // Fapshi allows 6 status checks a minute per payment.
const POLL_FOR_MS = 3 * 60_000;
const TRACK_REFRESH_MS = 60_000;

const STAGE_ICON: Record<string, React.ReactNode> = {
  paid: <CheckCircle2 className="size-8 text-green" aria-hidden />,
  packed: <Package className="size-8 text-green" aria-hidden />,
  shipped: <Truck className="size-8 text-green" aria-hidden />,
  delivered: <PackageCheck className="size-8 text-green" aria-hidden />,
};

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

  // Being prepared or on its way: pick up new stages and updates while the page is open.
  const moving = (paid || request) && order.status !== "delivered" && order.status !== "cancelled" && order.status !== "refunded";
  useEffect(() => {
    if (!moving) return;
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
    }, TRACK_REFRESH_MS);
    return () => clearInterval(timer);
  }, [moving, router]);

  const head = paid
    ? {
        icon: STAGE_ICON[order.status] ?? STAGE_ICON.paid,
        title: t.stageTitle[order.status] ?? t.orderPaidTitle,
        body: t.stageBody[order.status] ?? t.orderPaidBody,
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

      {(paid || request || order.paidAt) && <Tracking order={order} />}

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

function useFormatDate() {
  const { lang } = useStore();
  return (iso: string, withTime = true) =>
    new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
      weekday: withTime ? undefined : "long",
      day: "numeric",
      month: "short",
      ...(withTime && { hour: "2-digit", minute: "2-digit" }),
      timeZone: "Africa/Douala",
    }).format(new Date(iso));
}

function Tracking({ order }: { order: Order }) {
  const { t } = useStore();
  const fmt = useFormatDate();
  const { steps, stopped, stoppedAt, updates } = buildTimeline(order);
  const expected =
    !stopped && order.paidAt && order.deliveryDays != null && order.status !== "delivered"
      ? new Date(new Date(order.paidAt).getTime() + order.deliveryDays * 86_400_000).toISOString()
      : null;

  return (
    <section className="mt-5 rounded-lg border border-line bg-white p-4 sm:p-6" aria-labelledby="track-title">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="track-title" className="text-lg font-bold">
          {t.trackHeading}
        </h2>
        {expected && <p className="text-sm font-semibold text-green">{t.trackExpected(fmt(expected, false))}</p>}
      </div>

      <ol className="mt-4 md:grid md:grid-cols-5 md:gap-2">
        {steps.map((s, i) => {
          const last = i === steps.length - 1;
          return (
            <li key={s.status} className="relative flex gap-3 pb-5 last:pb-0 md:flex-col md:gap-2 md:pb-0" aria-current={s.current ? "step" : undefined}>
              {!last && (
                <span
                  aria-hidden
                  className={`absolute top-6 bottom-0 left-[11px] w-0.5 md:top-[11px] md:right-0 md:bottom-auto md:left-8 md:h-0.5 md:w-auto ${steps[i + 1].done ? "bg-green" : "bg-line"}`}
                />
              )}
              <span
                aria-hidden
                className={`relative z-[1] grid size-6 shrink-0 place-items-center rounded-full border-2 ${
                  s.done ? "border-green bg-green text-white" : "border-line bg-white"
                } ${s.current ? "ring-4 ring-green/20" : ""}`}
              >
                {s.done && <CheckCircle2 className="size-4" strokeWidth={2.5} />}
              </span>
              <span className="min-w-0 md:pr-2">
                <span className={`block text-sm font-semibold ${s.done ? "" : "text-muted"}`}>{t.trackSteps[s.status]}</span>
                {s.at ? (
                  <span className="tabular block text-xs text-ink-2">{fmt(s.at)}</span>
                ) : (
                  <span className="block text-xs text-muted md:hidden">{t.trackStepHints[s.status]}</span>
                )}
                {s.current && <span className="mt-0.5 block text-xs text-ink-2 max-md:hidden">{t.trackStepHints[s.status]}</span>}
              </span>
            </li>
          );
        })}
      </ol>

      {stopped && stoppedAt && (
        <p className="mt-4 rounded-md bg-surface px-3 py-2 text-sm text-ink-2">
          {t.trackStopped((t.orderStatus[order.status] ?? order.status).toLowerCase(), fmt(stoppedAt))}
        </p>
      )}

      {updates.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <MessageSquareText className="size-4 text-green" aria-hidden />
            {t.trackUpdates}
          </h3>
          <ul className="mt-2 space-y-3">
            {updates.map((u) => (
              <li key={u.id} className="border-l-2 border-green/40 pl-3 text-sm">
                <p className="whitespace-pre-line">{u.note}</p>
                <p className="tabular mt-0.5 text-xs text-muted">
                  {fmt(u.createdAt)}
                  {u.status && ` · ${t.trackSteps[u.status] ?? t.orderStatus[u.status] ?? u.status}`}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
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
