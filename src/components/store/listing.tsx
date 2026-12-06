"use client";

import { startTopLoader } from "@/components/top-loader";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal, X } from "lucide-react";
import { searchProducts, type CategoryId, type Condition, type SortKey } from "@/lib/catalog";
import { useCatalog } from "./catalog-context";
import { trackEvent } from "@/lib/analytics";
import { ProductCard } from "./product-card";
import { useStore } from "./store-context";

const PER_PAGE = 24;
const SORTS: SortKey[] = ["relevance", "price-asc", "price-desc", "newest", "discount"];

export function Listing() {
  const { t } = useStore();
  const { products, categories, brands, categoryName } = useCatalog();
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);

  // Drawer open: lock page scroll, close on Escape.
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawer(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawer]);

  const q = sp.get("q") ?? "";
  const category = (sp.get("category") || undefined) as CategoryId | undefined;
  const selBrands = sp.getAll("brand");
  const condition = (sp.get("condition") || undefined) as Condition | undefined;
  const min = sp.get("min") ? Number(sp.get("min")) : undefined;
  const max = sp.get("max") ? Number(sp.get("max")) : undefined;
  const inStock = sp.get("stock") === "1";
  const sort = (sp.get("sort") as SortKey) || "relevance";
  const page = Math.max(1, Number(sp.get("page") ?? 1) || 1);

  const results = searchProducts(products, categories, { q, category, brands: selBrands, condition, min, max, inStock, sort });
  const pages = Math.max(1, Math.ceil(results.length / PER_PAGE));

  // One search event per distinct query; zero-result searches show what to stock.
  const resultCount = results.length;
  useEffect(() => {
    const query = q.trim().toLowerCase();
    if (query) trackEvent("search", { query: query.slice(0, 100), results: resultCount });
  }, [q, resultCount]);
  const current = Math.min(page, pages);
  const shown = results.slice((current - 1) * PER_PAGE, current * PER_PAGE);

  /** Write params; any filter change resets to page 1. */
  const update = (fn: (p: URLSearchParams) => void, keepPage = false) => {
    const next = new URLSearchParams(sp.toString());
    fn(next);
    if (!keepPage) next.delete("page");
    const s = next.toString();
    const href = s ? `${pathname}?${s}` : pathname;
    startTopLoader(href);
    router.push(href, { scroll: keepPage });
  };
  const setParam = (k: string, v?: string) => update((p) => (v ? p.set(k, v) : p.delete(k)));
  const toggleBrand = (b: string) =>
    update((p) => {
      const all = p.getAll("brand");
      p.delete("brand");
      (all.includes(b) ? all.filter((x) => x !== b) : [...all, b]).forEach((x) => p.append("brand", x));
    });

  const chips: { label: string; clear: () => void }[] = [
    ...(category ? [{ label: categoryName(category), clear: () => setParam("category") }] : []),
    ...selBrands.map((b) => ({ label: b, clear: () => toggleBrand(b) })),
    ...(condition ? [{ label: t.condition[condition], clear: () => setParam("condition") }] : []),
    ...(min != null || max != null
      ? [
          {
            label: `${min ?? 0} – ${max ?? "∞"} FCFA`,
            clear: () =>
              update((p) => {
                p.delete("min");
                p.delete("max");
              }),
          },
        ]
      : []),
    ...(inStock ? [{ label: t.inStockOnly, clear: () => setParam("stock") }] : []),
  ];

  const filters = (
    <div className="space-y-6">
      <FilterGroup title={t.category}>
        <ul className="space-y-0.5">
          <li>
            <RadioRow checked={!category} onChange={() => setParam("category")} name="category" label={t.any} />
          </li>
          {categories.map((c) => (
            <li key={c.id}>
              <RadioRow checked={category === c.id} onChange={() => setParam("category", c.id)} name="category" label={c.name} />
            </li>
          ))}
        </ul>
      </FilterGroup>

      <FilterGroup title={t.brand}>
        <ul className="max-h-64 space-y-0.5 overflow-y-auto overscroll-contain pr-1">
          {brands.map((b) => (
            <li key={b}>
              <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-surface">
                <input
                  type="checkbox"
                  checked={selBrands.includes(b)}
                  onChange={() => toggleBrand(b)}
                  className="size-4 accent-[var(--krc-green)]"
                />
                {b}
              </label>
            </li>
          ))}
        </ul>
      </FilterGroup>

      <FilterGroup title={t.price}>
        <form
          key={`${min}-${max}`}
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const lo = String(f.get("min") ?? "").trim();
            const hi = String(f.get("max") ?? "").trim();
            update((p) => {
              if (lo) p.set("min", lo);
              else p.delete("min");
              if (hi) p.set("max", hi);
              else p.delete("max");
            });
            setDrawer(false);
          }}
        >
          <input
            name="min"
            type="number"
            min={0}
            step={1000}
            inputMode="numeric"
            defaultValue={min}
            placeholder={t.min}
            aria-label={t.min}
            className="tabular h-9 w-full min-w-0 rounded-md border border-line px-2 text-sm focus:border-green focus:outline-none"
          />
          <span className="text-muted">–</span>
          <input
            name="max"
            type="number"
            min={0}
            step={1000}
            inputMode="numeric"
            enterKeyHint="done"
            defaultValue={max}
            placeholder={t.max}
            aria-label={t.max}
            className="tabular h-9 w-full min-w-0 rounded-md border border-line px-2 text-sm focus:border-green focus:outline-none"
          />
          <button type="submit" className="h-9 shrink-0 rounded-md bg-ink px-3 text-sm font-semibold text-white hover:bg-ink-2">
            {t.apply}
          </button>
        </form>
      </FilterGroup>

      <FilterGroup title={t.conditionLabel}>
        <ul className="space-y-0.5">
          {([undefined, "new", "refurbished"] as const).map((c) => (
            <li key={c ?? "any"}>
              <RadioRow
                checked={condition === c}
                onChange={() => setParam("condition", c)}
                name="condition"
                label={c ? t.condition[c] : t.any}
              />
            </li>
          ))}
        </ul>
      </FilterGroup>

      <FilterGroup title={t.availability}>
        <label className="flex cursor-pointer items-center gap-2 px-1 text-sm">
          <input
            type="checkbox"
            checked={inStock}
            onChange={() => setParam("stock", inStock ? undefined : "1")}
            className="size-4 accent-[var(--krc-green)]"
          />
          {t.inStockOnly}
        </label>
      </FilterGroup>
    </div>
  );

  const heading = q ? (
    <>
      {t.results(results.length)} <span className="font-normal text-ink-2">{t.resultsFor(q)}</span>
    </>
  ) : category ? (
    categoryName(category)
  ) : (
    t.browseAll
  );

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 lg:px-6">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-muted">
        <Link href="/" className="hover:text-blue hover:underline">
          {t.breadcrumbHome}
        </Link>
        <span className="px-1.5">/</span>
        <span className="text-ink-2">{category ? categoryName(category) : t.browseAll}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block" aria-label={t.filters}>
          <div className="sticky top-[150px] rounded-lg border border-line bg-white p-4">{filters}</div>
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white px-4 py-3">
            <h1 className="text-lg font-bold">{heading}</h1>
            {!q && <span className="text-sm text-muted">{t.results(results.length)}</span>}
            <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto sm:items-center">
              <button
                type="button"
                onClick={() => setDrawer(true)}
                className="press flex h-10 items-center justify-center gap-2 rounded-md border border-line px-3 text-sm font-semibold lg:hidden"
              >
                <SlidersHorizontal className="size-4" aria-hidden />
                {t.filters}
                {chips.length > 0 && <span className="tabular rounded-full bg-green px-1.5 text-xs text-white">{chips.length}</span>}
              </button>
              <label className="flex min-w-0 items-center gap-2 text-sm">
                <span className="hidden text-muted sm:inline">{t.sortBy}</span>
                <select
                  value={sort}
                  onChange={(e) => setParam("sort", e.target.value === "relevance" ? undefined : e.target.value)}
                  aria-label={t.sortBy}
                  className="h-10 w-full min-w-0 cursor-pointer rounded-md border border-line bg-white px-2 text-sm font-semibold sm:h-9 sm:w-auto"
                >
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {t.sort[s]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {chips.length > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={c.clear}
                  className="flex h-8 items-center gap-1.5 rounded-full border border-line bg-white pl-3 pr-2 text-sm hover:border-ink"
                >
                  {c.label}
                  <X className="size-3.5 text-muted" aria-hidden />
                </button>
              ))}
              <Link href={q ? `/products?q=${encodeURIComponent(q)}` : "/products"} className="text-sm font-semibold text-blue hover:underline">
                {t.clearAll}
              </Link>
            </div>
          )}

          {shown.length === 0 ? (
            <div className="rounded-lg border border-line bg-white px-6 py-16 text-center">
              <p className="text-lg font-bold">{t.noResults}</p>
              <p className="mt-1 text-sm text-ink-2">{t.noResultsHint}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {categories.slice(0, 6).map((c) => (
                  <Link
                    key={c.id}
                    href={`/products?category=${c.id}`}
                    className="rounded-full border border-line px-3 py-1.5 text-sm hover:border-ink"
                  >
                    {c.name}
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {shown.map((p, k) => (
                <ProductCard key={p.id} product={p} priority={k < 4} />
              ))}
            </div>
          )}

          {pages > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-1" aria-label={t.page}>
              <PageBtn disabled={current === 1} onClick={() => update((p) => p.set("page", String(current - 1)), true)} label={t.prev}>
                <ChevronLeft className="size-4" aria-hidden />
              </PageBtn>
              {Array.from({ length: pages }, (_, k) => k + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => update((p) => p.set("page", String(n)), true)}
                  aria-current={n === current ? "page" : undefined}
                  className={`tabular size-9 rounded-md text-sm font-semibold ${n === current ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"}`}
                >
                  {n}
                </button>
              ))}
              <PageBtn disabled={current === pages} onClick={() => update((p) => p.set("page", String(current + 1)), true)} label={t.next}>
                <ChevronRight className="size-4" aria-hidden />
              </PageBtn>
            </nav>
          )}
        </div>
      </div>

      {/* mobile filter drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label={t.filters}>
          <button type="button" className="scrim-in absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} aria-label={t.close} />
          <div className="drawer-in absolute inset-y-0 left-0 flex w-[min(340px,88vw)] flex-col bg-white">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="font-bold">{t.filters}</p>
              <button type="button" onClick={() => setDrawer(false)} aria-label={t.close} className="grid size-9 place-items-center rounded-full hover:bg-surface">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain p-4">{filters}</div>
            <div className="border-t border-line px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
              <button type="button" onClick={() => setDrawer(false)} className="press h-11 w-full rounded-lg bg-green font-semibold text-white hover:bg-green-hover">
                {t.results(results.length)}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold">{title}</legend>
      {children}
    </fieldset>
  );
}

function RadioRow({ checked, onChange, name, label }: { checked: boolean; onChange: () => void; name: string; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-surface">
      <input type="radio" name={name} checked={checked} onChange={onChange} className="size-4 accent-[var(--krc-green)]" />
      <span className={checked ? "font-semibold" : "text-ink-2"}>{label}</span>
    </label>
  );
}

function PageBtn({ disabled, onClick, label, children }: { disabled: boolean; onClick: () => void; label: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={label}
      className="grid size-9 place-items-center rounded-md border border-line bg-white hover:border-ink disabled:opacity-40 disabled:hover:border-line"
    >
      {children}
    </button>
  );
}
