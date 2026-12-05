"use client";

import { createContext, useContext, useMemo } from "react";
import type { Catalog, Product } from "@/lib/catalog";

type CatalogValue = Catalog & {
  byId: (id: string) => Product | undefined;
  categoryName: (id: string) => string;
};

const Ctx = createContext<CatalogValue | null>(null);

/** Hands the cached server catalog to client components (cart, search, wishlist…). */
export function CatalogProvider({ catalog, children }: { catalog: Catalog; children: React.ReactNode }) {
  const value = useMemo<CatalogValue>(() => {
    const ids = new Map(catalog.products.map((p) => [p.id, p]));
    const names = new Map(catalog.categories.map((c) => [c.id, c.name]));
    return { ...catalog, byId: (id) => ids.get(id), categoryName: (id) => names.get(id) ?? id };
  }, [catalog]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCatalog() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCatalog must be used inside <CatalogProvider>");
  return v;
}
