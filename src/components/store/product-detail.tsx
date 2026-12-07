"use client";

import { startTopLoader } from "@/components/top-loader";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, CreditCard, MapPin, RotateCcw, ShieldCheck, ShoppingCart, Store, Truck, Heart, PhoneCall } from "lucide-react";
import { discountPct, formatXAF, imgUrl, MAX_ONLINE_PAYMENT, relatedProducts, unitPriceFor, type Product } from "@/lib/catalog";
import { isRequestOnly } from "@/lib/contact";
import { RequestToBuy, WhatsAppIcon } from "./request-to-buy";
import { useCatalog } from "./catalog-context";
import { PaymentMarks } from "./payment-marks";
import { ProductCard } from "./product-card";
import { QtyStepper } from "./qty-stepper";
import { defaultSelection, optionDelta, useStore, type Selection } from "./store-context";

export function ProductDetail({ product: p }: { product: Product }) {
  const { t, add, region, setRegion, wishlist, toggleWish } = useStore();
  const { categoryName, regions } = useCatalog();
  const router = useRouter();
  const [sel, setSel] = useState<Selection>(() => defaultSelection(p));
  const [qty, setQty] = useState(1);

  const delta = optionDelta(p, sel.options);
  const unit = unitPriceFor(p.price, qty, p.wholesale, delta);
  const request = unit * qty > MAX_ONLINE_PAYMENT;
  const requestOnly = isRequestOnly(p);
  const extras = [sel.color, ...Object.values(sel.options)].filter(Boolean).join(" · ");
  const base = p.price + delta;
  const pct = discountPct(p);
  const r = regions.find((x) => x.name === region) ?? regions[0];
  const saved = wishlist.includes(p.id);
  const soldOut = p.stock === 0;
  const tiers = p.wholesale ?? [];

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 lg:px-6">
      <nav aria-label="Breadcrumb" className="mb-3 truncate text-sm text-muted">
        <Link href="/" className="hover:text-blue hover:underline">
          {t.breadcrumbHome}
        </Link>
        <span className="px-1.5">/</span>
        <Link href={`/products?category=${p.category}`} className="hover:text-blue hover:underline">
          {categoryName(p.category)}
        </Link>
        <span className="px-1.5">/</span>
        <span className="text-ink-2">{p.name}</span>
      </nav>

      <div className="grid gap-6 rounded-lg border border-line bg-white p-4 sm:p-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_320px]">
        <Gallery product={p} />

        {/* info */}
        <div className="min-w-0 space-y-4">
          <div className="space-y-1.5">
            <Link href={`/products?brand=${encodeURIComponent(p.brand)}`} className="text-sm font-semibold text-blue hover:underline">
              {p.brand}
            </Link>
            <h1 id="product-title" className="text-xl font-bold leading-snug sm:text-2xl">
              {p.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${p.condition === "new" ? "bg-green-tint text-green" : "bg-blue-tint text-blue"}`}>
                {t.condition[p.condition]}
              </span>
              {p.grade && <span className="text-ink-2">{p.grade}</span>}
              <span className="text-muted">{t.noReviews}</span>
            </div>
          </div>

          <div className="border-y border-line py-4">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              {pct > 0 && <span className="text-2xl font-light text-red">{t.off(pct)}</span>}
              <span className="tabular text-3xl font-bold">{formatXAF(base)}</span>
            </div>
            {p.was && (
              <p className="tabular mt-1 text-sm text-muted">
                <span className="line-through">{formatXAF(p.was + delta)}</span>
                <span className="ml-2 font-semibold text-red">{t.youSave(formatXAF(p.was - p.price))}</span>
              </p>
            )}

            {tiers.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold">{t.tiersTitle}</p>
                <ol className="grid grid-cols-3 gap-2">
                  {[{ minQty: 1, price: p.price }, ...tiers].map((tier, k, all) => {
                    const next = all[k + 1];
                    const active = qty >= tier.minQty && (!next || qty < next.minQty);
                    return (
                      <li key={tier.minQty}>
                        <button
                          type="button"
                          onClick={() => setQty(Math.min(tier.minQty, Math.max(p.stock, 1)))}
                          aria-pressed={active}
                          className={`w-full rounded-lg border p-2 text-left press ${active ? "border-green bg-green-tint" : "border-line hover:border-ink-2"}`}
                        >
                          <span className="tabular block text-sm font-bold">{formatXAF(tier.price + delta)}</span>
                          <span className="block text-xs text-ink-2">{next ? t.tierRange(tier.minQty, next.minQty - 1) : t.tierQty(tier.minQty)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </div>

          {p.colors && p.colors.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm">
                <span className="font-bold">{t.color}:</span> {sel.color}
              </legend>
              <div className="flex flex-wrap gap-2">
                {p.colors.map((c) => {
                  const on = sel.color === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() => setSel((s) => ({ ...s, color: c.name }))}
                      aria-pressed={on}
                      aria-label={c.name}
                      title={c.name}
                      className={`grid size-10 place-items-center rounded-full border-2 p-0.5 ${on ? "border-ink" : "border-line hover:border-ink-2"}`}
                    >
                      <span className="block size-full rounded-full ring-1 ring-black/10" style={{ background: c.hex }} />
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {p.options?.map((g) => (
            <fieldset key={g.name}>
              <legend className="mb-2 text-sm">
                <span className="font-bold">{g.name}:</span> {sel.options[g.name]}
              </legend>
              <div className="flex flex-wrap gap-2">
                {g.values.map((v) => {
                  const on = sel.options[g.name] === v.label;
                  return (
                    <button
                      key={v.label}
                      type="button"
                      onClick={() => setSel((s) => ({ ...s, options: { ...s.options, [g.name]: v.label } }))}
                      aria-pressed={on}
                      className={`rounded-lg border px-3 py-2 text-left text-sm ${on ? "border-ink bg-surface font-semibold" : "border-line hover:border-ink-2"}`}
                    >
                      {v.label}
                      {v.priceDelta ? <span className="tabular ml-1.5 text-xs text-muted">+{formatXAF(v.priceDelta)}</span> : null}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          <div>
            <h2 className="mb-2 text-sm font-bold">{t.highlights}</h2>
            <ul className="space-y-1.5">
              {p.highlights.map((h) => (
                <li key={h} className="flex gap-2 text-sm text-ink-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-green" aria-hidden />
                  {h}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* buy box */}
        <aside className="h-fit space-y-4 rounded-lg border border-line p-4 lg:col-span-2 xl:col-span-1 xl:sticky xl:top-[150px]">
          <div>
            <p className="tabular text-2xl font-bold">{formatXAF(unit * qty)}</p>
            {qty > 1 && (
              <p className="tabular text-sm text-ink-2">
                {t.unitPriceNow(formatXAF(unit))}
                {unit < base && <span className="ml-1.5 font-semibold text-green">· {t.wholesaleApplied}</span>}
              </p>
            )}
          </div>

          <div className="space-y-1 text-sm">
            <label className="flex items-center gap-1.5 font-semibold">
              <MapPin className="size-4 text-ink-2" aria-hidden />
              <span>{t.deliverTo}</span>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="ml-1 min-w-0 flex-1 cursor-pointer rounded border border-line bg-white px-1.5 py-1 text-sm font-semibold focus:border-green focus:outline-none"
              >
                {regions.map((x) => (
                  <option key={x.name} value={x.name}>
                    {x.city} ({x.name})
                  </option>
                ))}
              </select>
            </label>
            <p className="flex items-center gap-1.5 pl-[22px] font-semibold text-green">
              <Truck className="size-4" aria-hidden />
              {t.deliveryEta(r.days)}
            </p>
            <p className="tabular pl-[22px] text-ink-2">{t.deliveryFee(formatXAF(r.fee))}</p>
            <p className="pl-[22px] text-xs text-muted">{t.deliverySample}</p>
          </div>

          <p className={`text-sm font-bold ${soldOut ? "text-red" : p.stock <= 5 ? "text-amber" : "text-green"}`}>
            {soldOut ? t.soldOut : p.stock <= 5 ? t.onlyLeft(p.stock) : t.inStock}
          </p>

          {!soldOut && (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">{t.qty}</span>
              <QtyStepper value={qty} onChange={setQty} max={p.stock} />
            </div>
          )}

          <div className="grid gap-2">
            {requestOnly && !soldOut ? (
              <>
                <RequestToBuy
                  product={p}
                  qty={qty}
                  extras={extras}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg bg-ink font-semibold text-white press hover:bg-ink-2"
                />
                <p className="flex items-start gap-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink-2">
                  <WhatsAppIcon className="mt-0.5 size-4 shrink-0 text-green" />
                  {t.requestWhatsAppNote}
                </p>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={soldOut}
                  onClick={() => add(p, sel, qty)}
                  className="flex h-12 items-center justify-center gap-2 rounded-lg bg-green font-semibold text-white press hover:bg-green-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
                >
                  <ShoppingCart className="size-5" aria-hidden />
                  {t.add}
                </button>
                <button
                  type="button"
                  disabled={soldOut}
                  onClick={() => {
                    add(p, sel, qty);
                    // Big-ticket items skip the cart: checkout turns them into a purchase request.
                    const next = request ? "/checkout" : "/cart";
                    startTopLoader(next);
                    router.push(next);
                  }}
                  className="h-12 rounded-lg bg-ink font-semibold text-white press hover:bg-ink-2 disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
                >
                  {request ? t.requestToBuy : t.buyNow}
                </button>
                {request && !soldOut && (
                  <p className="flex items-start gap-2 rounded-lg bg-surface px-3 py-2 text-sm text-ink-2">
                    <PhoneCall className="mt-0.5 size-4 shrink-0 text-green" aria-hidden />
                    {t.requestNote(formatXAF(MAX_ONLINE_PAYMENT))}
                  </p>
                )}
              </>
            )}
            <button
              type="button"
              onClick={() => toggleWish(p.id)}
              aria-pressed={saved}
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-line text-sm font-semibold hover:bg-surface"
            >
              <Heart className={`size-4 ${saved ? "fill-red text-red" : ""}`} aria-hidden />
              {saved ? t.removeWish : t.saveWish}
            </button>
          </div>

          <ul className="space-y-2 border-t border-line pt-4 text-sm text-ink-2">
            <li className="flex gap-2">
              <ShieldCheck className="size-4 shrink-0 text-ink" aria-hidden />
              {t.warranty(p.warrantyMonths)}
            </li>
            <li className="flex gap-2">
              <RotateCcw className="size-4 shrink-0 text-ink" aria-hidden />
              {t.returns}
            </li>
            <li className="flex gap-2">
              <Store className="size-4 shrink-0 text-ink" aria-hidden />
              {t.soldBy}
            </li>
            <li className="space-y-2">
              <span className="flex gap-2 font-semibold text-ink">
                <CreditCard className="size-4 shrink-0" aria-hidden />
                {t.securePay}
              </span>
              <PaymentMarks size="sm" />
            </li>
          </ul>
          {tiers.length > 0 && <p className="text-sm text-muted">{t.quoteCta}</p>}
        </aside>
      </div>

      {/* details */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_minmax(0,1fr)]">
        <section className="rounded-lg border border-line bg-white p-5" aria-labelledby="desc">
          <h2 id="desc" className="mb-3 text-lg font-bold">
            {t.description}
          </h2>
          <p className="max-w-prose text-[15px] leading-relaxed text-ink-2">{p.description}</p>
          <h2 className="mb-2 mt-6 text-lg font-bold">{t.warrantyDelivery}</h2>
          <ul className="space-y-1 text-sm text-ink-2">
            <li>{t.warranty(p.warrantyMonths)}</li>
            <li>{t.returns}</li>
            <li>
              {t.deliveryTo(r.city)}: {t.deliveryEta(r.days).toLowerCase()}, {formatXAF(r.fee)}
            </li>
          </ul>
        </section>
        <section className="rounded-lg border border-line bg-white p-5" aria-labelledby="specs">
          <h2 id="specs" className="mb-3 text-lg font-bold">
            {t.specs}
          </h2>
          <table className="w-full text-sm">
            <tbody>
              {p.specs.map(([k, v]) => (
                <tr key={k} className="border-b border-line last:border-0 odd:bg-surface">
                  <th scope="row" className="w-2/5 px-3 py-2 text-left align-top font-semibold text-ink-2">
                    {k}
                  </th>
                  <td className="px-3 py-2">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="mt-6 rounded-lg border border-line bg-white p-5" aria-labelledby="reviews">
        <h2 id="reviews" className="mb-2 text-lg font-bold">
          {t.reviews}
        </h2>
        <p className="text-sm text-ink-2">{t.reviewsEmpty}</p>
      </section>

      <Related product={p} />

      {/* mobile sticky buy bar */}
      {!soldOut && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_16px_-6px_rgb(17_19_24/0.15)] lg:hidden">
          <span className="min-w-0 flex-1">
            <span className="tabular block text-lg font-bold leading-tight">{formatXAF(unit * qty)}</span>
            <span className="block text-xs text-muted">
              {t.qty}: {qty}
            </span>
          </span>
          {requestOnly ? (
            <RequestToBuy
              product={p}
              qty={qty}
              extras={extras}
              className="flex h-11 items-center gap-2 rounded-lg bg-ink px-5 font-semibold text-white press"
            />
          ) : (
            <button
              type="button"
              onClick={() => add(p, sel, qty)}
              className="flex h-11 items-center gap-2 rounded-lg bg-green px-5 font-semibold text-white press"
            >
              <ShoppingCart className="size-5" aria-hidden />
              {t.add}
            </button>
          )}
        </div>
      )}
      <div className="h-16 lg:hidden" aria-hidden />
    </div>
  );
}

/* ------------------------------------------------------------ gallery */

function Gallery({ product: p }: { product: Product }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const n = p.images.length;
  const img = p.images[i];

  return (
    <div className="flex min-w-0 flex-col-reverse gap-3 self-start sm:flex-row sm:items-start">
      {n > 1 && (
        <ul className="no-scrollbar flex gap-2 overflow-x-auto sm:max-h-[520px] sm:flex-col sm:overflow-y-auto">
          {p.images.map((im, k) => (
            <li key={im.src} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(k)}
                onMouseEnter={() => setI(k)}
                aria-label={im.alt}
                aria-current={k === i}
                className={`relative block size-16 overflow-hidden rounded-md border-2 bg-white ${k === i ? "border-green" : "border-line hover:border-ink-2"}`}
              >
                <Image src={imgUrl(im.src, 128)} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div
        className="relative aspect-square w-full overflow-hidden [@media(pointer:fine)]:cursor-zoom-in rounded-lg bg-white"
        onMouseMove={(e) => {
          if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <Image
          src={imgUrl(img.src, 1000, 1000, 80, "max")}
          alt={img.alt}
          fill
          priority
          sizes="(min-width: 1280px) 520px, (min-width: 1024px) 50vw, 100vw"
          className="object-contain p-2 transition-transform duration-150 ease-out sm:p-4"
          style={zoom ? { transform: "scale(2)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />
        {n > 1 && (
          <>
            <button
              type="button"
              onClick={() => setI((i - 1 + n) % n)}
              aria-label="Previous image"
              className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => setI((i + 1) % n)}
              aria-label="Next image"
              className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
            <span className="tabular absolute bottom-2 right-2 rounded bg-ink/75 px-2 py-0.5 text-xs font-semibold text-white">
              {i + 1} / {n}
            </span>
          </>
        )}
      </div>
    </div>
  );
}

function Related({ product }: { product: Product }) {
  const { t } = useStore();
  const { products } = useCatalog();
  const items = relatedProducts(products, product, 6);
  if (!items.length) return null;
  return (
    <section className="mt-6" aria-labelledby="related">
      <h2 id="related" className="mb-3 text-xl font-extrabold tracking-tight">
        {t.related}
      </h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}
