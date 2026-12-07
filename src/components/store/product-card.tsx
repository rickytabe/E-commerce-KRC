"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, ShoppingCart } from "lucide-react";
import { discountPct, formatXAF, imgUrl, type Product } from "@/lib/catalog";
import { isRequestOnly } from "@/lib/contact";
import { QtyStepper } from "./qty-stepper";
import { RequestToBuy } from "./request-to-buy";
import { defaultSelection, lineKey, useStore } from "./store-context";

/** Grid tile: photo, wishlist, badges, title, price, wholesale hint, add → −/qty/+ stepper. */
export function ProductCard({ product: p, priority = false }: { product: Product; priority?: boolean }) {
  const { t, add, setQty, qtyOf, wishlist, toggleWish } = useStore();
  const sel = defaultSelection(p);
  const key = lineKey(p.id, sel);
  const inCart = qtyOf(key);
  const pct = discountPct(p);
  const saved = wishlist.includes(p.id);
  const href = `/products/${p.slug}`;
  const tier = p.wholesale?.[0];

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-lg border border-line bg-white transition-shadow duration-200 hover:shadow-[0_6px_20px_-6px_rgb(17_19_24/0.18)]">
      <Link href={href} className="relative block aspect-square overflow-hidden bg-white" tabIndex={-1} aria-hidden>
        <Image
          src={imgUrl(p.images[0].src, 480)}
          alt=""
          fill
          sizes="(min-width: 1280px) 240px, (min-width: 768px) 30vw, 50vw"
          priority={priority}
          className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        {p.images[1] && (
          <Image
            src={imgUrl(p.images[1].src, 480)}
            alt=""
            fill
            sizes="(min-width: 1280px) 240px, (min-width: 768px) 30vw, 50vw"
            className="object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        )}
        {p.stock === 0 && (
          <span className="absolute inset-0 grid place-items-center bg-white/70 text-sm font-bold text-ink-2">{t.soldOut}</span>
        )}
      </Link>

      <div className="pointer-events-none absolute left-2 top-2 flex flex-col items-start gap-1">
        {pct > 0 && <span className="rounded bg-red px-1.5 py-0.5 text-xs font-bold text-white">{t.off(pct)}</span>}
        {p.condition === "refurbished" && (
          <span className="rounded bg-blue-tint px-1.5 py-0.5 text-xs font-semibold text-blue">{t.condition.refurbished}</span>
        )}
      </div>

      <button
        type="button"
        onClick={() => toggleWish(p.id)}
        aria-pressed={saved}
        aria-label={saved ? t.removeWish : t.saveWish}
        className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-white/90 text-ink-2 shadow-sm press hover:text-red"
      >
        <Heart className={`size-[18px] ${saved ? "fill-red text-red" : ""}`} aria-hidden />
      </button>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="text-xs text-muted">{p.brand}</p>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm leading-5 text-ink">
          <Link href={href} className="hover:text-blue hover:underline">
            {p.name}
          </Link>
        </h3>
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2">
          <span className="tabular text-lg font-bold text-ink">{formatXAF(p.price)}</span>
          {p.was && <span className="tabular text-xs text-muted line-through">{formatXAF(p.was)}</span>}
        </div>
        <p className="min-h-4 text-xs">
          {tier ? (
            <span className="text-green">{t.wholesaleFrom(formatXAF(tier.price), tier.minQty)}</span>
          ) : p.stock > 0 && p.stock <= 5 ? (
            <span className="font-semibold text-amber">{t.onlyLeft(p.stock)}</span>
          ) : (
            <span className="text-muted">{t.warranty(p.warrantyMonths)}</span>
          )}
        </p>

        <div className="mt-1.5">
          {isRequestOnly(p) && p.stock > 0 ? (
            <RequestToBuy
              product={p}
              iconClassName="size-4"
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-ink text-sm font-semibold text-white press hover:bg-ink-2"
            />
          ) : inCart > 0 ? (
            <QtyStepper size="sm" min={0} value={inCart} max={p.stock} onChange={(n) => setQty(key, n)} label={`${t.qty}: ${p.name}`} />
          ) : (
            <button
              type="button"
              disabled={p.stock === 0}
              onClick={() => add(p, sel)}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-green text-sm font-semibold text-white press hover:bg-green-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
            >
              <ShoppingCart className="size-4" aria-hidden />
              {p.stock === 0 ? t.soldOut : t.add}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
