import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { isProductSlug } from "@/lib/server/product-slugs";

/**
 * Two jobs, before any page renders:
 *
 * 1. /admin: Neon Auth's middleware refreshes the session and sends signed-out
 *    visitors to /admin/sign-in. The admin pages and every server action
 *    still check the admin role themselves; this is only the first gate.
 *
 * 2. /products/<slug>: real 404s for unknown products. With Cache Components
 *    the page shell streams first, so notFound() inside the page can no longer
 *    change the status from 200 (Next docs, loading.md "Status codes").
 *    Unknown slugs are rewritten to an unmatched path, which Next serves as
 *    the not-found page with a 404. If the database is unreachable we let
 *    the request through: the page still shows its not-found UI.
 */
const adminGate = auth.middleware({ loginUrl: "/admin/sign-in", publicRoutes: ["/admin/sign-in"] });

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return adminGate(request);

  const slug = decodeURIComponent(pathname.split("/")[2] ?? "");
  if ((await isProductSlug(slug)) === false) {
    return NextResponse.rewrite(new URL("/_product-not-found", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/products/:slug", "/admin", "/admin/:path*"],
};
