import { getCatalog } from "@/lib/server/catalog";
import { CatalogProvider } from "./catalog-context";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { StoreProvider } from "./store-context";

/** Storefront chrome: catalog + cart providers, header, footer. Not used by /admin. */
export async function ShopFrame({ children }: { children: React.ReactNode }) {
  const catalog = await getCatalog();
  return (
    <CatalogProvider catalog={catalog}>
      <StoreProvider>
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </StoreProvider>
    </CatalogProvider>
  );
}
