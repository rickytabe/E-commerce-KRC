"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState, useSyncExternalStore } from "react";
import { useFormStatus } from "react-dom";
import { ChevronLeft, FlaskConical, Lock, PhoneCall, ShoppingCart } from "lucide-react";
import { placeOrder, type CheckoutState } from "@/app/(shop)/checkout/actions";
import { formatXAF, imgUrl, MAX_ONLINE_PAYMENT } from "@/lib/catalog";
import { createPersistentStore } from "@/lib/persistent-store";
import mtnMomo from "../../../public/payments/mtn-momo.png";
import orangeMoney from "../../../public/payments/orange-money.png";
import { useCatalog } from "./catalog-context";
import { useCartItems, useStore } from "./store-context";

type Saved = { name?: string; phone?: string; email?: string; city?: string; address?: string };
// Remembered on this device only, so returning customers don't retype their address.
const detailsStore = createPersistentStore<Saved>("krc-checkout", {});

const noop = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

const input =
  "h-11 w-full rounded-md border border-line bg-white px-3 text-[15px] focus:border-green focus:outline-none focus:ring-2 focus:ring-green/20 aria-[invalid=true]:border-red";

export function CheckoutView({ sandbox }: { sandbox: boolean }) {
  const { t, region, setRegion, cart } = useStore();
  const items = useCartItems();
  const { regions } = useCatalog();
  const hydrated = useHydrated();
  const saved = detailsStore.useValue();
  const [state, action] = useActionState<CheckoutState, FormData>(placeOrder, undefined);
  const [method, setMethod] = useState<"mtn_momo" | "orange_money">("mtn_momo");

  const r = regions.find((x) => x.name === region) ?? regions[0];
  const subtotal = items.reduce((n, i) => n + i.total, 0);
  const total = subtotal + (r?.fee ?? 0);
  // Above the Mobile Money ceiling the order goes in as a purchase request (the server decides too).
  const request = total > MAX_ONLINE_PAYMENT;
  const v = (k: keyof Saved) => state?.values?.[k] ?? saved[k] ?? "";
  const err = (f: NonNullable<CheckoutState>["field"]) => (state?.field === f ? state?.error : undefined);

  if (!hydrated) return <div className="mx-auto min-h-[60vh] max-w-[1200px] px-4 py-6 lg:px-6" aria-busy="true" />;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-10 lg:px-6">
        <div className="rounded-lg border border-line bg-white px-6 py-14 text-center">
          <ShoppingCart className="mx-auto size-12 text-muted" aria-hidden />
          <h1 className="mt-4 text-xl font-bold">{t.cartEmpty}</h1>
          <p className="mt-1 text-sm text-ink-2">{t.cartEmptyHint}</p>
          <Link href="/products" className="mt-5 inline-flex h-11 items-center rounded-lg bg-green px-6 font-semibold text-white hover:bg-green-hover">
            {t.continueShopping}
          </Link>
        </div>
      </div>
    );
  }

  const remember = (form: FormData) => {
    detailsStore.set({
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
      email: String(form.get("email") ?? ""),
      city: String(form.get("city") ?? ""),
      address: String(form.get("address") ?? ""),
    });
    return action(form);
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 lg:px-6">
      <Link href="/cart" className="inline-flex items-center gap-1 text-sm font-semibold text-blue hover:underline">
        <ChevronLeft className="size-4" aria-hidden />
        {t.coBack}
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{t.checkoutTitle}</h1>

      {sandbox && (
        <p className="mt-4 flex items-start gap-2 rounded-lg border border-amber/40 bg-amber-tint px-3 py-2.5 text-sm text-ink">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-amber" aria-hidden />
          {t.coSandbox}
        </p>
      )}

      <form action={remember} className="mt-5 grid gap-6 lg:grid-cols-[1fr_380px]" noValidate>
        <input type="hidden" name="cart" value={JSON.stringify(cart.map(({ productId, color, options, qty }) => ({ productId, color, options, qty })))} />
        <input type="hidden" name="method" value={method} />

        <div className="space-y-6">
          {state?.error && !["name", "phone", "email", "region", "city", "address"].includes(state.field ?? "") && (
            <p role="alert" className="rounded-lg border border-red/30 bg-red-tint px-4 py-3 text-sm font-semibold text-red">
              {state.error}{" "}
              {state.field === "cart" && (
                <Link href="/cart" className="underline">
                  {t.coEdit}
                </Link>
              )}
            </p>
          )}

          <fieldset className="rounded-lg border border-line bg-white p-4 sm:p-6">
            <legend className="sr-only">{t.coContact}</legend>
            <h2 className="text-lg font-bold" aria-hidden>
              {t.coContact}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="name" label={t.coName} error={err("name")} className="sm:col-span-2">
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  required
                  maxLength={100}
                  defaultValue={v("name")}
                  className={input}
                  {...invalid(err("name"), "name")}
                />
              </Field>
              <Field id="phone" label={t.coPhone} hint={t.coPhoneHint} error={err("phone")}>
                <div className="flex">
                  <span className="grid place-items-center rounded-l-md border border-r-0 border-line bg-surface px-3 text-[15px] text-ink-2">+237</span>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    required
                    placeholder="6XX XX XX XX"
                    defaultValue={v("phone")}
                    className={`${input} tabular rounded-l-none`}
                    {...invalid(err("phone"), "phone")}
                  />
                </div>
              </Field>
              <Field id="email" label={t.coEmail} hint={t.coEmailHint} error={err("email")}>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  defaultValue={v("email")}
                  className={input}
                  {...invalid(err("email"), "email")}
                />
              </Field>
            </div>
          </fieldset>

          <fieldset className="rounded-lg border border-line bg-white p-4 sm:p-6">
            <legend className="sr-only">{t.coDelivery}</legend>
            <h2 className="text-lg font-bold" aria-hidden>
              {t.coDelivery}
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field id="region" label={t.coRegion} error={err("region")}>
                <select
                  id="region"
                  name="region"
                  value={r?.name}
                  onChange={(e) => setRegion(e.target.value)}
                  className={`${input} cursor-pointer`}
                  {...invalid(err("region"), "region")}
                >
                  {regions.map((x) => (
                    <option key={x.name} value={x.name}>
                      {x.name} ({x.city}) · {formatXAF(x.fee)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="city" label={t.coCity} error={err("city")}>
                <input
                  id="city"
                  name="city"
                  autoComplete="address-level2"
                  required
                  maxLength={80}
                  defaultValue={v("city") || r?.city}
                  className={input}
                  {...invalid(err("city"), "city")}
                />
              </Field>
              <Field id="address" label={t.coAddress} hint={t.coAddressHint} error={err("address")} className="sm:col-span-2">
                <textarea
                  id="address"
                  name="address"
                  autoComplete="street-address"
                  required
                  rows={2}
                  maxLength={300}
                  defaultValue={v("address")}
                  className={`${input} h-auto py-2.5`}
                  {...invalid(err("address"), "address")}
                />
              </Field>
              <Field id="notes" label={t.coNotes} className="sm:col-span-2">
                <input id="notes" name="notes" maxLength={500} defaultValue={state?.values?.notes ?? ""} className={input} />
              </Field>
            </div>
          </fieldset>

          {request ? (
            <section className="rounded-lg border border-green/30 bg-green-tint p-4 sm:p-6" aria-labelledby="request-title">
              <h2 id="request-title" className="flex items-center gap-2 text-lg font-bold">
                <PhoneCall className="size-5 text-green" aria-hidden />
                {t.coRequestTitle}
              </h2>
              <p className="mt-2 text-sm text-ink-2">{t.coRequestBody(formatXAF(MAX_ONLINE_PAYMENT))}</p>
              <ol className="mt-3 space-y-1.5 text-sm text-ink">
                {t.coRequestSteps.map((step, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-green text-[11px] font-bold text-white">{i + 1}</span>
                    {step}
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <fieldset className="rounded-lg border border-line bg-white p-4 sm:p-6">
              <legend className="text-lg font-bold">{t.coPayWith}</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2" role="radiogroup">
                {(
                  [
                    ["mtn_momo", "MTN MoMo", mtnMomo],
                    ["orange_money", "Orange Money", orangeMoney],
                  ] as const
                ).map(([id, label, logo]) => (
                  <label
                    key={id}
                    className="flex cursor-pointer items-center gap-3 rounded-lg border border-line p-3 transition-colors has-[:checked]:border-green has-[:checked]:bg-green-tint has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-green/30"
                  >
                    <input
                      type="radio"
                      name="method-choice"
                      value={id}
                      checked={method === id}
                      onChange={() => setMethod(id)}
                      className="size-4 accent-[var(--color-green)]"
                    />
                    <Image src={logo} alt="" height={28} className="h-7 w-auto rounded-[4px]" />
                    <span className="font-semibold">{label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-3 flex items-start gap-2 text-sm text-ink-2">
                <Lock className="mt-0.5 size-4 shrink-0 text-green" aria-hidden />
                {t.coPayHint}
              </p>
            </fieldset>
          )}
        </div>

        <aside className="h-fit space-y-4 rounded-lg border border-line bg-white p-5 lg:sticky lg:top-[150px]">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">{t.coSummary}</h2>
            <Link href="/cart" className="text-sm font-semibold text-blue hover:underline">
              {t.coEdit}
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {items.map(({ line, product: p, total: lineTotal }) => {
              const extras = [line.color, ...Object.values(line.options)].filter(Boolean).join(" · ");
              return (
                <li key={line.key} className="grid grid-cols-[48px_1fr_auto] items-center gap-3 py-2.5">
                  <span className="relative size-12 overflow-hidden rounded-md bg-surface">
                    <Image src={imgUrl(p.images[0].src, 96)} alt="" fill sizes="48px" className="object-cover" />
                  </span>
                  <span className="min-w-0 text-sm">
                    <span className="line-clamp-1 font-semibold">{p.name}</span>
                    <span className="block text-xs text-muted">
                      {t.coQty(line.qty)}
                      {extras && ` · ${extras}`}
                    </span>
                  </span>
                  <span className="tabular text-sm font-semibold">{formatXAF(lineTotal)}</span>
                </li>
              );
            })}
          </ul>
          <dl className="space-y-2 border-t border-line pt-3 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-ink-2">{t.subtotal(items.reduce((n, i) => n + i.line.qty, 0))}</dt>
              <dd className="tabular">{formatXAF(subtotal)}</dd>
            </div>
            {r && (
              <div className="flex justify-between gap-3">
                <dt className="text-ink-2">{t.coDeliveryFee(r.city, r.days)}</dt>
                <dd className="tabular">{formatXAF(r.fee)}</dd>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-3">
              <dt className="font-bold">{t.coTotal}</dt>
              <dd className="tabular text-xl font-bold">{formatXAF(total)}</dd>
            </div>
          </dl>
          <PayButton label={request ? t.coSendRequest : t.coPay(formatXAF(total))} pending={request ? t.coSending : t.coPaying} />
          <p className="text-xs text-ink-2">{t.coAgree}</p>
        </aside>
      </form>
    </div>
  );
}

function PayButton({ label, pending }: { label: string; pending: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={busy}
      className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-green font-semibold text-white transition-transform hover:bg-green-hover active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
    >
      <Lock className="size-4" aria-hidden />
      {busy ? pending : label}
    </button>
  );
}

const invalid = (error: string | undefined, id: string) =>
  error ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : { "aria-describedby": `${id}-hint` };

function Field({
  id,
  label,
  hint,
  error,
  className = "",
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm font-semibold text-red">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-xs text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
