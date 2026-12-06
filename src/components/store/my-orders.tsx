"use client";

import Link from "next/link";
import { useActionState, useEffect, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { ChevronRight, PackageSearch } from "lucide-react";
import { trackOrder, type TrackState } from "@/app/(shop)/track/actions";
import { formatXAF } from "@/lib/catalog";
import { createPersistentStore } from "@/lib/persistent-store";
import { useStore } from "./store-context";

/**
 * Orders opened on this device, newest first. Like the cart, they live only in
 * this browser: a quick way back for the same phone, not proof of purchase.
 * The order page itself (or Track order with reference + phone) is the source of truth.
 */
export type SavedOrder = { id: string; reference: string; total: number; createdAt: string; status: string };

const EMPTY: SavedOrder[] = [];
const ordersStore = createPersistentStore<SavedOrder[]>("krc-orders", EMPTY);

const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/** Remembers (or refreshes) an order on this device when its page is opened. */
export function useRememberOrder(order: SavedOrder) {
  const { id, reference, total, createdAt, status } = order;
  useEffect(() => {
    ordersStore.set((prev) => [{ id, reference, total, createdAt, status }, ...prev.filter((o) => o.id !== id)].slice(0, 30));
  }, [id, reference, total, createdAt, status]);
}

const input = "h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20";

/** Reference + phone form. Finds the order on the server and opens its page. */
export function TrackForm({ compact = false }: { compact?: boolean }) {
  const { t } = useStore();
  const [state, action] = useActionState<TrackState, FormData>(trackOrder, undefined);
  const error = state?.error ? t.trackErrors[state.error] : null;

  return (
    <form action={action} className="space-y-4" noValidate>
      <div className={`grid gap-4 ${compact ? "" : "sm:grid-cols-2"}`}>
        <div className="space-y-1.5">
          <label htmlFor="reference" className="block text-sm font-semibold">
            {t.trackRef}
          </label>
          <input
            id="reference"
            name="reference"
            required
            autoCapitalize="characters"
            autoCorrect="off"
            autoComplete="off"
            enterKeyHint="next"
            spellCheck={false}
            placeholder="KRC-XXXXXX"
            defaultValue={state?.values?.reference}
            aria-invalid={state?.error === "notFound" || undefined}
            aria-describedby="reference-hint"
            className={`${input} tabular uppercase`}
          />
          <p id="reference-hint" className="text-xs text-muted">
            {t.trackRefHint}
          </p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="track-phone" className="block text-sm font-semibold">
            {t.trackPhone}
          </label>
          <div className="flex">
            <span className="grid place-items-center rounded-l-md border border-r-0 border-line bg-surface px-3 text-[15px] text-ink-2">+237</span>
            <input
              id="track-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              required
              placeholder="6XX XX XX XX"
              defaultValue={state?.values?.phone}
              aria-invalid={state?.error === "notFound" || undefined}
              className={`${input} tabular rounded-l-none`}
            />
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" className="rounded-lg border border-red/30 bg-red-tint px-3 py-2.5 text-sm font-semibold text-red">
          {error}
        </p>
      )}
      <FindButton label={t.trackFind} pending={t.trackFinding} />
    </form>
  );
}

function FindButton({ label, pending }: { label: string; pending: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={busy}
      className="inline-flex h-11 items-center gap-2 rounded-lg bg-green px-6 font-semibold text-white transition-transform hover:bg-green-hover active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
    >
      <PackageSearch className="size-4" aria-hidden />
      {busy ? pending : label}
    </button>
  );
}

/** "Orders on this device" list; renders nothing until hydrated, and a hint when empty. */
export function MyOrdersList() {
  const { t, lang } = useStore();
  const hydrated = useHydrated();
  const list = ordersStore.useValue();
  if (!hydrated) return null;

  if (list.length === 0) return <p className="text-sm text-ink-2">{t.myOrdersEmpty}</p>;

  const date = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-white">
      {list.map((o) => (
        <li key={o.id}>
          <Link href={`/order/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface">
            <span className="min-w-0 flex-1">
              <span className="tabular block font-semibold">{o.reference}</span>
              <span className="block text-xs text-muted">
                {date.format(new Date(o.createdAt))} · {t.orderStatus[o.status] ?? o.status}
              </span>
            </span>
            <span className="tabular text-sm font-semibold">{formatXAF(o.total)}</span>
            <ChevronRight className="size-4 text-muted" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The /track page: find any order, plus the ones already on this device. */
export function TrackView() {
  const { t } = useStore();
  return (
    <div className="mx-auto grid max-w-[1000px] gap-6 px-4 py-6 lg:grid-cols-[1fr_340px] lg:px-6">
      <section className="rounded-lg border border-line bg-white p-5 sm:p-6" aria-labelledby="track-title">
        <h1 id="track-title" className="text-2xl font-bold">
          {t.trackTitle}
        </h1>
        <p className="mb-5 mt-1 text-ink-2">{t.trackIntro}</p>
        <TrackForm />
      </section>
      <section aria-labelledby="device-orders">
        <h2 id="device-orders" className="mb-1 text-lg font-bold">
          {t.myOrders}
        </h2>
        <p className="mb-3 text-xs text-muted">{t.myOrdersNote}</p>
        <MyOrdersList />
      </section>
    </div>
  );
}
