import { NextResponse, type NextRequest } from "next/server";
import { products } from "@/lib/demo-catalog";

/**
 * Real 404s for unknown product URLs.
 *
 * With Cache Components the page shell streams first, so notFound() inside the
 * page can no longer change the status from 200 (see Next docs, loading.md
 * "Status codes"). The docs' fix: check the slug here, before rendering.
 * Unknown slugs are rewritten to an unmatched path, which Next serves as the
 * not-found page with a 404 status.
 *
 * When the catalog moves to the database, replace this Set with a fast
 * cached slug lookup. Don't fetch full products here.
 */
const slugs = new Set(products.map((p) => p.slug));

export function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split("/")[2] ?? "");
  if (!slugs.has(slug)) {
    return NextResponse.rewrite(new URL("/_product-not-found", request.url));
  }
}

export const config = {
  matcher: "/products/:slug",
};
