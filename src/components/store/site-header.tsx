"use client";

import Form from "next/form";
import Link from "next/link";
import { ChevronDown, Heart, MapPin, Menu, Package, Search, ShoppingCart, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCatalog } from "./catalog-context";
import { Logo } from "./logo";
import { useStore } from "./store-context";

export function SiteHeader() {
  const { t, lang, setLang, region, setRegion, cartCount, wishlist } = useStore();
  const { categories, regions } = useCatalog();
  const city = regions.find((r) => r.name === region)?.city ?? region;

  const nav = [
    { href: "/products?sort=discount", label: t.deals },
    { href: "/products?sort=newest", label: t.newArrivals },
    { href: "/products?condition=refurbished", label: t.refurbished },
    ...categories.slice(0, 6).map((c) => ({ href: `/products?category=${c.id}`, label: c.name })),
    { href: "/products", label: `${t.moreCategories} ›` },
  ];

  const { header, mobileSearch, compact, collapseBy } = useCompactHeader();

  return (
    <header
      ref={header}
      data-compact={compact || undefined}
      style={{ "--collapse": `-${collapseBy}px` } as React.CSSProperties}
      className="sticky top-0 z-50 bg-white shadow-[0_1px_0_var(--krc-line)] transition-transform duration-200 ease-[var(--ease-out)] motion-reduce:transition-none max-lg:data-compact:translate-y-(--collapse)"
    >
      {/* utility bar */}
      <div className="bg-ink text-[13px] text-white/80">
        <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-between gap-4 max-sm:justify-end px-4 lg:px-6">
          <p className="hidden truncate sm:block">{t.topbar}</p>
          <div className="flex shrink-0 items-center gap-4">
            <Link href="/track" className="flex items-center gap-1.5 font-semibold text-white hover:text-white sm:font-normal sm:text-white/80">
              <Package className="size-3.5 sm:hidden" aria-hidden />
              {t.track}
            </Link>
            <Link href="/products" className="hidden hover:text-white sm:inline">
              {t.help}
            </Link>
            <div className="flex items-center overflow-hidden rounded border border-white/25" role="group" aria-label="Language">
              {(["en", "fr"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLang(l)}
                  aria-pressed={lang === l}
                  className={`px-2 py-0.5 text-xs font-semibold uppercase ${lang === l ? "bg-white text-ink" : "hover:text-white"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* main bar */}
      <div className="mx-auto flex max-w-[1440px] items-center gap-x-5 px-4 py-2 lg:px-6 lg:py-3">
        <Logo />

        <label className="relative hidden shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 hover:bg-surface xl:flex">
          <MapPin className="size-5 text-ink" aria-hidden />
          <span className="flex flex-col leading-tight">
            <span className="text-xs text-muted">{t.deliverTo}</span>
            <span className="text-sm font-bold">{city}</span>
          </span>
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            aria-label={t.deliverTo}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {regions.map((r) => (
              <option key={r.name} value={r.name}>
                {r.city} ({r.name})
              </option>
            ))}
          </select>
        </label>

        {/* search: inline from lg up; its own row below the category strip on smaller screens */}
        <SearchForm className="hidden lg:flex lg:flex-1" />

        <nav className="ml-auto flex items-center gap-1 lg:ml-0" aria-label={t.account}>
          <Link href="/account" className="grid size-11 place-items-center rounded-md hover:bg-surface md:hidden" aria-label={t.account}>
            <User className="size-6" aria-hidden />
          </Link>
          <Link href="/account" className="hidden items-center gap-2 rounded-md px-2 py-1 hover:bg-surface md:flex">
            <User className="size-6" aria-hidden />
            <span className="flex flex-col leading-tight">
              <span className="text-xs text-muted">{t.hello}</span>
              <span className="text-sm font-bold">{t.account}</span>
            </span>
          </Link>
          <Link
            href="/wishlist"
            className="relative grid size-11 place-items-center rounded-md hover:bg-surface"
            aria-label={`${t.wishlist} (${wishlist.length})`}
          >
            <Heart className="size-6" aria-hidden />
            {wishlist.length > 0 && <Badge n={wishlist.length} />}
          </Link>
          <Link
            href="/cart"
            className="relative flex h-11 items-center gap-2 rounded-md px-2 hover:bg-surface"
            aria-label={`${t.cart} (${cartCount})`}
          >
            <span className="relative">
              <ShoppingCart className="size-6" aria-hidden />
              {cartCount > 0 && <Badge n={cartCount} />}
            </span>
            <span className="hidden text-sm font-bold sm:inline">{t.cart}</span>
          </Link>
        </nav>
      </div>

      {/* category nav */}
      <nav className="bg-[#22262d] text-white" aria-label={t.browseAll}>
        <div className="no-scrollbar mx-auto flex h-10 max-w-[1440px] items-center gap-1 overflow-x-auto px-2 lg:px-4">
          <Link
            href="/products"
            className="flex shrink-0 items-center gap-1.5 rounded px-3 py-1.5 text-sm font-bold hover:bg-white/10"
          >
            <Menu className="size-4" aria-hidden />
            {t.browseAll}
          </Link>
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 rounded px-3 py-1.5 text-sm text-white/90 hover:bg-white/10 hover:text-white">
              {n.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* phone/tablet search row: the only part left on screen when the header compacts */}
      <div ref={mobileSearch} className="px-3 py-2 lg:hidden">
        <SearchForm className="flex" />
      </div>
    </header>
  );
}

function SearchForm({ className }: { className: string }) {
  const { t } = useStore();
  const { categories } = useCatalog();
  return (
    <Form
      action="/products"
      role="search"
      className={`h-11 items-stretch overflow-hidden rounded-lg border-2 border-green bg-white focus-within:ring-2 focus-within:ring-green/25 ${className}`}
    >
      <div className="relative hidden border-r border-line bg-surface sm:block">
        <select
          name="category"
          aria-label={t.category}
          defaultValue=""
          className="h-full max-w-36 cursor-pointer appearance-none bg-transparent py-0 pl-3 pr-7 text-sm text-ink-2 focus:outline-none"
        >
          <option value="">{t.allCategories}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
      <input
        type="search"
        name="q"
        enterKeyHint="search"
        placeholder={t.searchPlaceholder}
        aria-label={t.search}
        autoComplete="off"
        className="min-w-0 flex-1 px-3 text-[15px] placeholder:text-muted focus:outline-none"
      />
      <button type="submit" className="flex items-center gap-2 bg-green px-4 font-semibold text-white press hover:bg-green-hover sm:px-6" aria-label={t.search}>
        <Search className="size-5" aria-hidden />
        <span className="hidden sm:inline">{t.search}</span>
      </button>
    </Form>
  );
}

/**
 * Below lg the header is ~190px tall. Once the visitor scrolls past it and keeps scrolling
 * down, slide everything above the search row out of view (the header stays sticky, so it
 * is a transform, not a layout change). Any upward scroll brings it all back. Search stays
 * one tap away the whole time.
 */
function useCompactHeader() {
  const header = useRef<HTMLElement>(null);
  const mobileSearch = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);
  const [collapseBy, setCollapseBy] = useState(0);

  useEffect(() => {
    const el = header.current;
    const row = mobileSearch.current;
    if (!el || !row) return;
    const measure = () => setCollapseBy(row.offsetTop);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);

    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        const dy = y - lastY;
        if (y <= el.offsetHeight) setCompact(false);
        else if (dy > 6 && !el.contains(document.activeElement)) setCompact(true);
        else if (dy < -6) setCompact(false);
        if (Math.abs(dy) > 6) lastY = y;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  return { header, mobileSearch, compact, collapseBy };
}

function Badge({ n }: { n: number }) {
  return (
    <span className="tabular absolute -right-2 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-green px-1 text-[11px] font-bold text-white ring-2 ring-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}
