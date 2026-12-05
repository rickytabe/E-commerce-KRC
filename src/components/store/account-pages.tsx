"use client";

import Link from "next/link";
import { Heart, UserRound } from "lucide-react";
import { ProductCard } from "./product-card";
import { useCatalog } from "./catalog-context";
import { useStore } from "./store-context";

export function AccountSoon() {
  const { t } = useStore();
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 lg:px-6">
      <div className="rounded-lg border border-line bg-white px-6 py-14 text-center">
        <UserRound className="mx-auto size-12 text-muted" aria-hidden />
        <h1 className="mt-4 text-xl font-bold">{t.accountSoon}</h1>
        <p className="mx-auto mt-1 max-w-md text-sm text-ink-2">{t.accountSoonBody}</p>
        <Link href="/products" className="press mt-5 inline-flex h-11 items-center rounded-lg bg-green px-6 font-semibold text-white hover:bg-green-hover">
          {t.continueShopping}
        </Link>
      </div>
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
