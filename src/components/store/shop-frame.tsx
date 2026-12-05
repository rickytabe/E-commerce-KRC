import { Analytics } from "@vercel/analytics/next";
import { getCatalog } from "@/lib/server/catalog";
import { CatalogProvider } from "./catalog-context";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { StoreProvider } from "./store-context";

/** Storefront chrome: catalog + cart providers, header, footer, and Web Analytics. Not used by /admin, so staff aren't counted as shoppers. */
export async function ShopFrame({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider catalog={catalog}>
      <StoreProvider>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </StoreProvider>
      <Analytics />
    </CatalogProvider>
  );
}
