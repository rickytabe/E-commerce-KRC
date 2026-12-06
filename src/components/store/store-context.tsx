"use client";

import Image from "next/image";
import Link from "next/link";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { dict, type Dict, type Lang } from "@/lib/i18n";
import { createPersistentStore } from "@/lib/persistent-store";
import { trackEvent } from "@/lib/analytics";
import { imgUrl, unitPriceFor, type Product } from "@/lib/catalog";
import { useCatalog } from "./catalog-context";

/* ------------------------------------------------------------ types */

export type CartLine = {
  key: string; // product + variant
  productId: string;
  color?: string;
  options: Record<string, string>;
  qty: number;
};

export type Selection = { color?: string; options: Record<string, string> };

const EMPTY_CART: CartLine[] = [];
const EMPTY_LIST: string[] = [];

const cartStore = createPersistentStore<CartLine[]>("krc-cart", EMPTY_CART);
const wishStore = createPersistentStore<string[]>("krc-wishlist", EMPTY_LIST);
const langStore = createPersistentStore<Lang>("krc-lang", "en");
const regionStore = createPersistentStore<string>("krc-region", "Littoral");

export const lineKey = (productId: string, sel: Selection) =>
  [productId, sel.color ?? "", ...Object.entries(sel.options).sort().map(([k, v]) => `${k}=${v}`)].join("|");

/** Price delta of the selected options. */
export function optionDelta(p: Product, options: Record<string, string>) {
  return (p.options ?? []).reduce((sum, g) => {
    const v = g.values.find((x) => x.label === options[g.name]);
    return sum + (v?.priceDelta ?? 0);
  }, 0);
}

/** Default selection: first colour and first value of each option group. */
export function defaultSelection(p: Product): Selection {
  return {
    color: p.colors?.[0]?.name,
    options: Object.fromEntries((p.options ?? []).map((g) => [g.name, g.values[0].label])),
  };
}

export function lineUnitPrice(p: Product, line: Pick<CartLine, "options" | "qty">) {
  return unitPriceFor(p.price, line.qty, p.wholesale, optionDelta(p, line.options));
}

/* ------------------------------------------------------------ context */

type StoreState = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Dict;
  region: string;
  setRegion: (r: string) => void;
  cart: CartLine[];
  cartCount: number;
  add: (p: Product, sel: Selection, qty?: number) => void;
  setQty: (key: string, qty: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  qtyOf: (key: string) => number;
  wishlist: string[];
  toggleWish: (id: string) => void;
};

const StoreContext = createContext<StoreState | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const { byId } = useCatalog();
  const lang = langStore.useValue();
  const region = regionStore.useValue();
  const cart = cartStore.useValue();
  const wishlist = wishStore.useValue();
  const [toast, setToast] = useState<{ product: Product; leaving: boolean } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hovering = useRef(false);

  /* Toast lifecycle: 3.5s visible, paused while hovered or the tab is hidden, 160ms exit. */
  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setToast((tt) => (tt ? { ...tt, leaving: true } : tt));
    timer.current = setTimeout(() => setToast(null), 160);
  }, []);
  const arm = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    if (hovering.current || document.hidden) return;
    timer.current = setTimeout(dismiss, 3500);
  }, [dismiss]);

  useEffect(() => {
    const onVis = () => (document.hidden ? timer.current && clearTimeout(timer.current) : arm());
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [arm]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const add = useCallback((p: Product, sel: Selection, qty = 1) => {
    const key = lineKey(p.id, sel);
    cartStore.set((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) => (l.key === key ? { ...l, qty: Math.min(l.qty + qty, p.stock) } : l));
      }
      return [...prev, { key, productId: p.id, color: sel.color, options: sel.options, qty: Math.min(qty, p.stock) }];
    });
    trackEvent("add_to_cart", { product: p.slug, category: p.category });
    // Same element updates in place on repeat adds, so it doesn't replay its entrance.
    setToast({ product: p, leaving: false });
    arm();
  }, [arm]);

  const setQty = useCallback((key: string, qty: number) => {
    cartStore.set((prev) =>
      qty <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, qty } : l)),
    );
  }, []);

  const remove = useCallback((key: string) => cartStore.set((prev) => prev.filter((l) => l.key !== key)), []);

  const toggleWish = useCallback(
    (id: string) => {
      const adding = !wishStore.read().includes(id);
      wishStore.set((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
      if (adding) trackEvent("wishlist_add", { product: byId(id)?.slug ?? id });
    },
    [byId],
  );

  const value = useMemo<StoreState>(
    () => ({
      lang,
      setLang: (l) => {
        langStore.set(l);
        trackEvent("set_language", { lang: l });
      },
      t: dict[lang],
      region,
      setRegion: (r) => regionStore.set(r),
      cart,
      cartCount: cart.reduce((n, l) => n + l.qty, 0),
      add,
      setQty,
      remove,
      clear: () => cartStore.set(EMPTY_CART),
      qtyOf: (key) => cart.find((l) => l.key === key)?.qty ?? 0,
      wishlist,
      toggleWish,
    }),
    [lang, region, cart, wishlist, add, setQty, remove, toggleWish],
  );

  const t = dict[lang];

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] z-[60] flex justify-center px-4 sm:justify-end sm:pr-6">
        {toast && (
          <div
            onMouseEnter={() => {
              hovering.current = true;
              if (timer.current) clearTimeout(timer.current);
            }}
            onMouseLeave={() => {
              hovering.current = false;
              arm();
            }}
            className={`${toast.leaving ? "toast-out" : "toast-in"} pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border border-line bg-white p-3 shadow-[0_12px_32px_-8px_rgb(17_19_24/0.28)]`}
          >
            <span className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-surface">
              <Image src={imgUrl(toast.product.images[0].src, 120)} alt="" fill sizes="56px" className="object-cover" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-green">
                <Check className="size-4" strokeWidth={3} aria-hidden />
                {t.added}
              </p>
              <p className="truncate text-sm text-ink">{toast.product.name}</p>
              <Link href="/cart" className="text-sm font-semibold text-blue hover:underline">
                {t.viewCart}
              </Link>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label={t.close}
              className="grid size-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}

/** Cart lines joined with their products (skips lines whose product vanished). */
export function useCartItems() {
  const { cart } = useStore();
  const { byId } = useCatalog();
  return cart.flatMap((line) => {
    const product = byId(line.productId);
    if (!product) return [];
    const unit = lineUnitPrice(product, line);
    return [{ line, product, unit, total: unit * line.qty }];
  });
}
