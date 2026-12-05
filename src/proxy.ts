import { NextResponse, type NextRequest } from "next/server";
import { isProductSlug } from "@/lib/server/product-slugs";

/**
 * Real 404s for unknown product URLs.
 *
 * With Cache Components the page shell streams first, so notFound() inside the
 * page can no longer change the status from 200 (see Next docs, loading.md
 * "Status codes"). The docs' fix: check the slug here, before rendering.
 * Unknown slugs are rewritten to an unmatched path, which Next serves as the
 * not-found page with a 404 status. If the database is unreachable we let the
 * request through: the page still shows its not-found UI.
 */
export async function proxy(request: NextRequest) {
  const slug = decodeURIComponent(request.nextUrl.pathname.split("/")[2] ?? "");
  if ((await isProductSlug(slug)) === false) {
    return NextResponse.rewrite(new URL("/_product-not-found", request.url));
  }
}

export const config = {
  matcher: "/products/:slug",
};
