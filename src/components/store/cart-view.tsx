"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { formatXAF, imgUrl } from "@/lib/catalog";
import { useCatalog } from "./catalog-context";
import { PaymentMarks } from "./payment-marks";
import { ProductCard } from "./product-card";
import { QtyStepper } from "./qty-stepper";
import { useCartItems, useStore } from "./store-context";

export function CartView() {
  const { t, setQty, remove, region, setRegion } = useStore();
  const items = useCartItems();
  const { products, regions } = useCatalog();
  const count = items.reduce((n, i) => n + i.line.qty, 0);
  const subtotal = items.reduce((n, i) => n + i.total, 0);
  const r = regions.find((x) => x.name === region) ?? regions[0];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
        <div className="rounded-lg border border-line bg-white px-6 py-14 text-center">
          <ShoppingCart className="mx-auto size-12 text-muted" aria-hidden />
          <h1 className="mt-4 text-xl font-bold">{t.cartEmpty}</h1>
          <p className="mt-1 text-sm text-ink-2">{t.cartEmptyHint}</p>
          <Link
            href="/products?sort=discount"
            className="mt-5 inline-flex h-11 items-center rounded-lg bg-green px-6 font-semibold text-white hover:bg-green-hover"
          >
            {t.deals}
          </Link>
        </div>
        <h2 className="mb-3 mt-8 text-xl font-extrabold tracking-tight">{t.bestsellers}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {products
            .filter((p) => p.bestseller)
            .slice(0, 6)
            .map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 lg:grid-cols-[1fr_340px] lg:px-6">
      <section className="rounded-lg border border-line bg-white p-4 sm:p-6" aria-labelledby="cart-title">
        <div className="flex items-baseline justify-between border-b border-line pb-3">
          <h1 id="cart-title" className="text-2xl font-bold">
            {t.cartTitle}
          </h1>
          <span className="text-sm text-muted">{t.subtotal(count)}</span>
        </div>
        <ul className="divide-y divide-line">
          {items.map(({ line, product: p, unit, total }) => {
            const extras = [line.color, ...Object.values(line.options)].filter(Boolean).join(" · ");
            return (
              <li key={line.key} className="grid grid-cols-[88px_1fr] gap-4 py-4 sm:grid-cols-[120px_1fr_auto]">
                <Link href={`/products/${p.slug}`} className="relative aspect-square overflow-hidden rounded-md bg-surface">
                  <Image src={imgUrl(p.images[0].src, 240)} alt="" fill sizes="120px" className="object-cover" />
                </Link>
                <div className="min-w-0 space-y-1">
                  <Link href={`/products/${p.slug}`} className="line-clamp-2 font-semibold hover:text-blue hover:underline">
                    {p.name}
                  </Link>
                  {extras && <p className="text-sm text-ink-2">{extras}</p>}
                  <p className={`text-sm font-semibold ${p.stock <= 5 ? "text-amber" : "text-green"}`}>
                    {p.stock <= 5 ? t.onlyLeft(p.stock) : t.inStock}
                  </p>
                  <p className="tabular text-sm text-ink-2">
                    {formatXAF(unit)} {t.perUnit}
                    {unit < p.price && <span className="ml-1.5 font-semibold text-green">· {t.wholesaleApplied}</span>}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <QtyStepper size="sm" min={0} value={line.qty} max={p.stock} onChange={(n) => setQty(line.key, n)} />
                    <button type="button" onClick={() => remove(line.key)} className="text-sm font-semibold text-blue hover:underline">
                      {t.remove}
                    </button>
                  </div>
                </div>
                <p className="tabular col-start-2 text-lg font-bold sm:col-start-3 sm:text-right">{formatXAF(total)}</p>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="h-fit space-y-4 rounded-lg border border-line bg-white p-5 lg:sticky lg:top-[150px]">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm">{t.subtotal(count)}</span>
          <span className="tabular text-lg font-bold">{formatXAF(subtotal)}</span>
        </div>
        <label className="block space-y-1 text-sm">
          <span className="font-semibold">{t.deliverTo}</span>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            className="h-10 w-full cursor-pointer rounded-md border border-line bg-white px-2 text-sm focus:border-green focus:outline-none"
          >
            {regions.map((x) => (
              <option key={x.name} value={x.name}>
                {x.city} ({x.name})
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="text-ink-2">{t.delivery}</span>
          <span className="tabular">{formatXAF(r.fee)}</span>
        </div>
        <p className="text-xs text-muted">{t.deliverySample}</p>
        <div className="flex items-baseline justify-between gap-3 border-t border-line pt-4">
          <span className="font-bold">{t.total}</span>
          <span className="tabular text-xl font-bold">{formatXAF(subtotal + r.fee)}</span>
        </div>
        <Link
          href="/checkout"
          aria-describedby="checkout-note"
          className="grid h-12 w-full place-items-center rounded-lg bg-green font-semibold text-white transition-transform hover:bg-green-hover active:scale-[0.98]"
        >
          {t.checkout}
        </Link>
        <p id="checkout-note" className="text-xs text-ink-2">
          {t.checkoutSoon}
        </p>
        <PaymentMarks size="sm" />
        <Link href="/products" className="block text-center text-sm font-semibold text-blue hover:underline">
          {t.continueShopping}
        </Link>
      </aside>
    </div>
  );
}
