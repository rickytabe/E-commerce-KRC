"use client";

import Link from "next/link";
import { Heart, UserRound } from "lucide-react";
import { MyOrdersList, TrackForm } from "./my-orders";
import { ProductCard } from "./product-card";
import { useCatalog } from "./catalog-context";
import { useStore } from "./store-context";

export function AccountSoon() {
  const { t } = useStore();
  return (
    <div className="mx-auto grid max-w-[1000px] gap-6 px-4 py-6 lg:grid-cols-[1fr_340px] lg:px-6">
      <section aria-labelledby="my-orders-title">
        <h1 id="my-orders-title" className="text-2xl font-bold">
          {t.myOrders}
        </h1>
        <p className="mb-4 mt-1 text-sm text-ink-2">{t.myOrdersNote}</p>
        <MyOrdersList />
        <div className="mt-6 rounded-lg border border-line bg-white p-5">
          <h2 className="mb-1 text-lg font-bold">{t.trackOther}</h2>
          <p className="mb-4 text-sm text-ink-2">{t.trackIntro}</p>
          <TrackForm compact />
        </div>
      </section>
      <aside className="h-fit rounded-lg border border-line bg-white p-5 text-center">
        <UserRound className="mx-auto size-10 text-muted" aria-hidden />
        <h2 className="mt-3 font-bold">{t.accountSoon}</h2>
        <p className="mt-1 text-sm text-ink-2">{t.accountSoonBody}</p>
        <Link href="/products" className="press mt-4 inline-flex h-10 items-center rounded-lg border border-line px-4 text-sm font-semibold hover:bg-surface">
          {t.continueShopping}
        </Link>
      </aside>
    </div>
  );
}

export function WishlistView() {
  const { t, wishlist } = useStore();
  const { products } = useCatalog();
  const items = products.filter((p) => wishlist.includes(p.id));
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
      <h1 className="mb-4 text-2xl font-bold">{t.wishlist}</h1>
      {items.length === 0 ? (
        <div className="rounded-lg border border-line bg-white px-6 py-14 text-center">
          <Heart className="mx-auto size-12 text-muted" aria-hidden />
          <p className="mt-4 text-lg font-bold">{t.wishEmpty}</p>
          <p className="mt-1 text-sm text-ink-2">{t.wishEmptyHint}</p>
          <Link href="/products" className="press mt-5 inline-flex h-11 items-center rounded-lg bg-green px-6 font-semibold text-white hover:bg-green-hover">
            {t.continueShopping}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {items.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
