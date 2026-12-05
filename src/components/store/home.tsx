"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Smartphone, Package, Zap } from "lucide-react";
import { imgUrl, type Product } from "@/lib/catalog";
import { useCatalog } from "./catalog-context";
import { ProductCard } from "./product-card";
import { useStore } from "./store-context";

/* ------------------------------------------------------------ hero row */

const slideLinks = ["/products?category=phones", "/products?category=laptops", "/products?sort=discount"];
const slideBg = ["bg-[#e9f2e3]", "bg-[#e6eff8]", "bg-[#f1efe8]"];

export function HeroRow() {
  const { t } = useStore();
  const { categories } = useCatalog();
  const catImage = (id: string) => categories.find((c) => c.id === id)?.image ?? categories[0]?.image ?? "";
  const slideImages = [catImage("phones"), catImage("laptops"), catImage("power")];
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = t.heroSlides.length;

  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), 6000);
    return () => clearInterval(id);
  }, [paused, n]);

  return (
    <section className="mx-auto grid max-w-[1440px] gap-4 px-4 pt-4 lg:grid-cols-[220px_1fr] lg:px-6 xl:grid-cols-[220px_1fr_260px]">
      {/* category sidebar */}
      <nav aria-label={t.browseAll} className="hidden rounded-lg border border-line bg-white py-2 lg:block">
        <p className="px-4 pb-1.5 pt-1 text-sm font-bold">{t.browseAll}</p>
        <ul>
          {categories.map((c) => (
            <li key={c.id}>
              <Link
                href={`/products?category=${c.id}`}
                className="flex items-center justify-between px-4 py-[7px] text-sm text-ink-2 hover:bg-surface hover:text-ink"
              >
                {c.name}
                <ChevronRight className="size-3.5 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* carousel: every slide stays mounted, so images preload and slides crossfade (interruptible) */}
      <div
        className={`relative min-h-[200px] overflow-hidden rounded-lg sm:min-h-[340px] ${slideBg[i]} transition-colors duration-500`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        aria-roledescription="carousel"
      >
        <h1 className="sr-only">Kerosene Republic: electronics direct from China, delivered across Cameroon</h1>
        {t.heroSlides.map((slide, k) => {
          const on = k === i;
          return (
            <div
              key={slide.title}
              aria-hidden={!on}
              inert={!on}
              className={`absolute inset-0 grid grid-cols-[1.25fr_1fr] items-center transition-opacity duration-500 ease-out sm:grid-cols-[1.1fr_1fr] ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
            >
              <div className="z-10 space-y-2 p-4 pb-9 sm:space-y-3 sm:py-10 sm:pl-16 sm:pr-8">
                <h2 id={on ? "hero-title" : undefined} className="text-balance text-lg font-extrabold leading-tight tracking-tight sm:text-4xl">
                  {slide.title}
                </h2>
                <p className="hidden max-w-sm text-ink-2 sm:block sm:text-base">{slide.body}</p>
                <Link
                  id={on ? "hero-cta" : undefined}
                  href={slideLinks[k]}
                  className="inline-flex h-9 items-center whitespace-nowrap rounded-lg bg-green px-3.5 text-sm font-semibold text-white press hover:bg-green-hover sm:h-11 sm:px-5 sm:text-base"
                >
                  {slide.cta}
                </Link>
              </div>
              <div className="relative h-full min-h-[200px] sm:min-h-[340px]">
                <Image
                  src={imgUrl(slideImages[k], 720, 640, 75)}
                  alt=""
                  fill
                  priority={k === 0}
                  loading={k === 0 ? undefined : "eager"}
                  sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setI((i - 1 + n) % n)}
          aria-label={t.prev}
          className="press absolute left-3 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white sm:grid"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setI((i + 1) % n)}
          aria-label={t.next}
          className="press absolute right-3 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow hover:bg-white sm:grid"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-white/85 px-2 py-1.5 shadow-sm">
          {t.heroSlides.map((x, k) => (
            <button
              key={x.title}
              type="button"
              onClick={() => setI(k)}
              aria-label={`${k + 1} / ${n}`}
              aria-current={k === i}
              className={`h-2 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease-out)] ${k === i ? "w-6 bg-ink" : "w-2 bg-ink/30 hover:bg-ink/50"}`}
            />
          ))}
        </div>
      </div>

      {/* right column */}
      <div className="hidden flex-col gap-4 xl:flex">
        <div className="rounded-lg border border-line bg-white p-4">
          <p className="text-sm text-ink-2">{t.signInBox}</p>
          <div className="mt-3 grid gap-2">
            <Link href="/account" className="press grid h-10 place-items-center rounded-lg bg-ink text-sm font-semibold text-white hover:bg-ink-2">
              {t.signIn}
            </Link>
            <Link href="/account" className="press grid h-10 place-items-center rounded-lg border border-line text-sm font-semibold hover:bg-surface">
              {t.register}
            </Link>
          </div>
        </div>
        <PromoBox icon={Smartphone} title={t.promoMomo} body={t.promoMomoBody} tone="bg-[#fff6d6]" />
        <PromoBox icon={Package} title={t.promoWholesale} body={t.promoWholesaleBody} tone="bg-green-tint" href="/products?sort=discount" />
      </div>
    </section>
  );
}

function PromoBox({
  icon: Icon,
  title,
  body,
  tone,
  href,
}: {
  icon: typeof Zap;
  title: string;
  body: string;
  tone: string;
  href?: string;
}) {
  const inner = (
    <>
      <Icon className="size-6" aria-hidden />
      <span className="mt-2 block text-sm font-bold">{title}</span>
      <span className="text-xs text-ink-2">{body}</span>
    </>
  );
  return href ? (
    <Link href={href} className={`flex-1 rounded-lg p-4 hover:brightness-[0.98] ${tone}`}>
      {inner}
    </Link>
  ) : (
    <div className={`flex-1 rounded-lg p-4 ${tone}`}>{inner}</div>
  );
}

/* ------------------------------------------------------------ section shell */

function Section({
  title,
  href,
  extra,
  children,
}: {
  title: string;
  href?: string;
  extra?: React.ReactNode;
  children: React.ReactNode;
}) {
  const { t } = useStore();
  return (
    <section className="mx-auto mt-6 max-w-[1440px] px-4 lg:px-6">
      <div className="rounded-lg border border-line bg-white p-4 sm:p-5">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
            {extra}
          </div>
          {href && (
            <Link href={href} className="shrink-0 pt-1 text-sm font-semibold text-blue hover:underline">
              {t.seeAll}
            </Link>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}

/** Horizontal scroller with arrow buttons (desktop) and swipe (touch). */
function Rail({ items }: { items: Product[] }) {
  const { t } = useStore();
  const ref = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  const measure = () => {
    const el = ref.current;
    if (!el) return;
    setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 });
  };
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.9, behavior: "smooth" });
  const arrow =
    "press absolute top-[30%] hidden size-10 place-items-center rounded-full border border-line bg-white shadow-md transition-opacity duration-200 hover:bg-surface md:grid";
  return (
    <div className="relative">
      <div ref={ref} onScroll={measure} className="no-scrollbar -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1">
        {items.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] md:w-[23%] lg:w-[18.5%] xl:w-[15.6%]">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => scroll(-1)}
        aria-label={t.prev}
        tabIndex={ends.start ? -1 : 0}
        className={`${arrow} -left-3 ${ends.start ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={() => scroll(1)}
        aria-label={t.next}
        tabIndex={ends.end ? -1 : 0}
        className={`${arrow} -right-3 ${ends.end ? "pointer-events-none opacity-0" : "opacity-100"}`}
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------ flash deals */


function Countdown({ to }: { to: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const left = now == null ? null : Math.max(0, new Date(to).getTime() - now);
  const parts =
    left == null
      ? ["--", "--", "--"]
      : [Math.floor(left / 3.6e6), Math.floor(left / 6e4) % 60, Math.floor(left / 1000) % 60].map((v) =>
          String(v).padStart(2, "0"),
        );
  return (
    <span className="tabular flex items-center gap-1" role="timer">
      {parts.map((v, k) => (
        <span key={k} className="flex items-center gap-1">
          <span className="rounded bg-ink px-1.5 py-0.5 text-sm font-bold text-white">{v}</span>
          {k < 2 && <span className="font-bold">:</span>}
        </span>
      ))}
    </span>
  );
}

export function FlashDeals() {
  const { t } = useStore();
  const { products } = useCatalog();
  const deals = products.filter((p) => p.dealEndsAt).sort((a, b) => a.dealEndsAt!.localeCompare(b.dealEndsAt!));
  if (!deals.length) return null;
  return (
    <Section
      title={t.flashDeals}
      href="/products?sort=discount"
      extra={
        <span className="flex items-center gap-2 text-sm text-ink-2">
          <Zap className="size-4 fill-star text-star" aria-hidden />
          {t.endsIn}
          <Countdown to={deals[0].dealEndsAt!} />
        </span>
      }
    >
      <Rail items={deals} />
    </Section>
  );
}

/* ------------------------------------------------------------ categories, rails, brands */

export function CategoryTiles() {
  const { t } = useStore();
  const { categories } = useCatalog();
  return (
    <Section title={t.shopByCategory}>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={`/products?category=${c.id}`} className="group flex flex-col items-center gap-2 text-center">
              <span className="relative aspect-square w-full overflow-hidden rounded-lg bg-surface">
                <Image
                  src={imgUrl(c.image, 200)}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 110px, 30vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </span>
              <span className="text-xs font-medium leading-tight text-ink-2 group-hover:text-blue">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function BestSellers() {
  const { t } = useStore();
  const { products } = useCatalog();
  return (
    <Section title={t.bestsellers} href="/products">
      <Rail items={products.filter((p) => p.bestseller)} />
    </Section>
  );
}

export function TopBrands() {
  const { t } = useStore();
  const { brands } = useCatalog();
  return (
    <Section title={t.topBrands}>
      <ul className="flex flex-wrap gap-2">
        {brands.map((b) => (
          <li key={b}>
            <Link
              href={`/products?brand=${encodeURIComponent(b)}`}
              className="inline-flex h-10 items-center rounded-full border border-line px-4 text-sm font-semibold text-ink-2 hover:border-ink hover:text-ink"
            >
              {b}
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/* ------------------------------------------------------------ explore all */

const PAGE = 18;

export function ExploreAll() {
  const { t } = useStore();
  const { products } = useCatalog();
  const [shown, setShown] = useState(PAGE);
  const list = products.slice(0, shown);
  return (
    <section className="mx-auto mt-8 max-w-[1440px] px-4 lg:px-6" aria-labelledby="explore-all">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id="explore-all" className="text-xl font-extrabold tracking-tight">
          {t.exploreAll}
        </h2>
        <Link href="/products" className="text-sm font-semibold text-blue hover:underline">
          {t.seeAll}
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
        {list.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      <div className="mt-6 flex flex-col items-center gap-3">
        <p className="text-sm text-muted">{t.showing(list.length, products.length)}</p>
        {shown < products.length && (
          <button
            type="button"
            onClick={() => setShown((s) => s + PAGE)}
            className="press h-11 rounded-lg border border-ink bg-white px-8 text-sm font-semibold hover:bg-ink hover:text-white"
          >
            {t.loadMore}
          </button>
        )}
      </div>
    </section>
  );
}
