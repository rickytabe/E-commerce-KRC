import Link from "next/link";
import { ShopFrame } from "@/components/store/shop-frame";

export default function NotFound() {
  return (
    <ShopFrame>
    <div className="mx-auto max-w-[1440px] px-4 py-10 lg:px-6">
      <div className="rounded-lg border border-line bg-white px-6 py-16 text-center">
        <p className="text-sm font-semibold text-muted">404</p>
        <h1 className="mt-2 text-2xl font-bold">This page or product could not be found</h1>
        <p className="mt-2 text-sm text-ink-2">It may have sold out and been removed, or the link is mistyped.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className="inline-flex h-11 items-center rounded-lg bg-green px-6 font-semibold text-white hover:bg-green-hover">
            Back to the store
          </Link>
          <Link href="/products" className="inline-flex h-11 items-center rounded-lg border border-line px-6 font-semibold hover:bg-surface">
            Browse all products
          </Link>
        </div>
      </div>
    </div>
    </ShopFrame>
  );
}
