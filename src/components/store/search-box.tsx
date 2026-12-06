"use client";

import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, Clock, Search, TrendingUp, X } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { categoryName, foldText, formatXAF, imgUrl, type Product } from "@/lib/catalog";
import { createPersistentStore } from "@/lib/persistent-store";
import { startTopLoader } from "@/components/top-loader";
import { useCatalog } from "./catalog-context";
import { useStore } from "./store-context";

const EMPTY: string[] = [];
const recentStore = createPersistentStore<string[]>("krc-recent-searches", EMPTY);

function remember(q: string) {
  const query = q.trim().replace(/\s+/g, " ").slice(0, 80);
  if (!query) return;
  recentStore.set((prev) => [query, ...prev.filter((x) => x.toLowerCase() !== query.toLowerCase())].slice(0, 6));
}

type Option =
  | { kind: "recent"; id: string; query: string }
  | { kind: "query"; id: string; query: string; category?: string; categoryLabel?: string }
  | { kind: "product"; id: string; product: Product };

/**
 * Score how well a product matches the typed words. Every word must appear somewhere;
 * name prefixes beat word prefixes beat substrings, and in-stock bestsellers break ties.
 */
function score(p: Product, words: string[], catLabel: string) {
  const name = foldText(p.name);
  const hay = `${name} ${foldText(p.brand)} ${foldText(catLabel)} ${foldText(p.highlights.join(" "))}`;
  let s = 0;
  for (const w of words) {
    if (!hay.includes(w)) return -1;
    if (name.startsWith(w)) s += 6;
    else if (new RegExp(`(^|[\\s(-])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(name)) s += 4;
    else if (name.includes(w)) s += 2;
    else s += 1;
  }
  if (p.stock > 0) s += 1;
  if (p.bestseller) s += 0.5;
  return s;
}

/** Bold the parts of `text` the visitor typed, the way big stores highlight suggestions. */
function Highlight({ text, words }: { text: string; words: string[] }) {
  const folded = foldText(text);
  const marks = new Array(text.length).fill(false);
  for (const w of words) {
    let i = folded.indexOf(w);
    while (w && i !== -1) {
      for (let k = i; k < i + w.length; k++) marks[k] = true;
      i = folded.indexOf(w, i + w.length);
    }
  }
  const out: React.ReactNode[] = [];
  let start = 0;
  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || marks[i] !== marks[start]) {
      const part = text.slice(start, i);
      out.push(
        marks[start] ? (
          <b key={start} className="font-bold text-ink">
            {part}
          </b>
        ) : (
          part
        ),
      );
      start = i;
    }
  }
  return <>{out}</>;
}

export function SearchBox({ className }: { className: string }) {
  const { t } = useStore();
  const { products, categories } = useCatalog();
  const router = useRouter();
  const recent = recentStore.useValue();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  const words = useMemo(() => foldText(q).split(/\s+/).filter(Boolean), [q]);

  const { options, total, popular } = useMemo(() => {
    const label = (id: string) => categoryName(categories, id);
    if (!words.length) {
      const popular = products.filter((p) => p.bestseller && p.stock > 0).slice(0, 4);
      const opts: Option[] = [
        ...recent.map((r, i) => ({ kind: "recent" as const, id: `r${i}`, query: r })),
        ...popular.map((p) => ({ kind: "product" as const, id: `p-${p.id}`, product: p })),
      ];
      return { options: opts, total: 0, popular };
    }
    const scored = products
      .filter((p) => !category || p.category === category)
      .map((p) => ({ p, s: score(p, words, label(p.category)) }))
      .filter((x) => x.s >= 0)
      .sort((a, b) => b.s - a.s);

    // "iphone in Phones": the categories most of the matches sit in.
    const counts = new Map<string, number>();
    for (const { p } of scored) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    const topCats = category ? [] : [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2);

    const query = q.trim();
    const opts: Option[] = [
      { kind: "query", id: "q", query, category: category || undefined },
      ...topCats.map(([c]) => ({ kind: "query" as const, id: `q-${c}`, query, category: c, categoryLabel: label(c) })),
      ...scored.slice(0, 6).map(({ p }) => ({ kind: "product" as const, id: `p-${p.id}`, product: p })),
    ];
    return { options: opts, total: scored.length, popular: [] as Product[] };
  }, [words, q, category, products, categories, recent]);

  const hrefFor = (o: Option) => {
    if (o.kind === "product") return `/products/${o.product.slug}`;
    const params = new URLSearchParams({ q: o.query });
    if (o.kind === "query" && o.category) params.set("category", o.category);
    return `/products?${params}`;
  };

  const go = (o: Option) => {
    if (o.kind !== "product") remember(o.query);
    else if (q.trim()) remember(q);
    setOpen(false);
    setActive(-1);
    input.current?.blur();
    const href = hrefFor(o);
    startTopLoader(href);
    router.push(href);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      if (!options.length) return;
      // Positions run -1 (the text box itself) to the last option, wrapping both ways.
      const n = options.length + 1;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => ((i + 1 + step + n) % n) - 1);
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      }
    } else if (e.key === "Enter" && open && active >= 0 && options[active]) {
      e.preventDefault();
      go(options[active]);
    }
  };

  const showPanel = open && options.length > 0 && (words.length > 0 || recent.length > 0 || popular.length > 0);
  const activeId = active >= 0 && options[active] ? `${listId}-${options[active].id}` : undefined;

  const row = (o: Option, i: number, body: React.ReactNode, extra = "") => (
    <li key={o.id} id={`${listId}-${o.id}`} role="option" aria-selected={i === active} className="list-none">
      <Link
        href={hrefFor(o)}
        tabIndex={-1}
        onMouseDown={(e) => e.preventDefault()}
        onMouseEnter={() => setActive(i)}
        onClick={(e) => {
          e.preventDefault();
          go(o);
        }}
        className={`flex items-center gap-3 px-3 ${extra} ${i === active ? "bg-surface" : ""}`}
      >
        {body}
      </Link>
    </li>
  );

  let index = -1;
  const recentRows = options.filter((o) => o.kind === "recent");
  const queryRows = options.filter((o) => o.kind === "query");
  const productRows = options.filter((o) => o.kind === "product");

  return (
    <div className={`relative ${className}`}>
      <Form
        action="/products"
        role="search"
        onSubmit={() => {
          remember(q);
          setOpen(false);
          input.current?.blur();
        }}
        className="flex h-11 w-full items-stretch overflow-hidden rounded-lg border-2 border-green bg-white focus-within:ring-2 focus-within:ring-green/25"
      >
        <div className="relative hidden border-r border-line bg-surface sm:block">
          <select
            name={category ? "category" : undefined}
            aria-label={t.category}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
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
          ref={input}
          type="search"
          name="q"
          role="combobox"
          aria-expanded={showPanel}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showPanel ? activeId : undefined}
          enterKeyHint="search"
          placeholder={t.searchPlaceholder}
          aria-label={t.search}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 px-3 text-[15px] placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {q && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQ("");
              setActive(-1);
              input.current?.focus();
            }}
            className="grid w-9 shrink-0 place-items-center text-muted hover:text-ink"
            aria-label={t.clearSearch}
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
        <button
          type="submit"
          className="flex items-center gap-2 bg-green px-4 font-semibold text-white press hover:bg-green-hover sm:px-6"
          aria-label={t.search}
        >
          <Search className="size-5" aria-hidden />
          <span className="hidden sm:inline">{t.search}</span>
        </button>
      </Form>

      {showPanel && (
        <div
          className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-[min(560px,calc(100dvh-140px))] overflow-y-auto overscroll-contain rounded-lg border border-line bg-white py-1.5 shadow-[0_12px_32px_-8px_rgb(17_19_24/0.25)]"
          onMouseDown={(e) => e.preventDefault()}
        >
          <ul id={listId} role="listbox" aria-label={t.searchSuggestions}>
            {recentRows.length > 0 && (
              <li role="presentation" className="flex items-center justify-between px-3 pb-1 pt-1.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">{t.recentSearches}</span>
                <button type="button" onClick={() => recentStore.set([])} className="text-xs font-semibold text-blue hover:underline">
                  {t.clearRecent}
                </button>
              </li>
            )}
            {recentRows.map((o) => {
              index++;
              return row(
                o,
                index,
                <>
                  <Clock className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="truncate text-[15px]">{o.kind === "recent" && o.query}</span>
                </>,
                "h-10",
              );
            })}

            {queryRows.map((o) => {
              index++;
              if (o.kind !== "query") return null;
              return row(
                o,
                index,
                <>
                  <Search className="size-4 shrink-0 text-muted" aria-hidden />
                  <span className="min-w-0 truncate text-[15px] text-ink-2">
                    <b className="font-bold text-ink">{o.query}</b>
                    {o.categoryLabel && <span className="text-blue"> {t.inCategory(o.categoryLabel)}</span>}
                  </span>
                </>,
                "h-10",
              );
            })}

            {productRows.length > 0 && (
              <li
                role="presentation"
                className="mt-1 flex items-center gap-1.5 border-t border-line px-3 pb-1 pt-2.5 text-xs font-semibold uppercase tracking-wide text-muted"
              >
                {!words.length && <TrendingUp className="size-3.5" aria-hidden />}
                {words.length ? t.productsLabel : t.popularNow}
              </li>
            )}
            {productRows.map((o) => {
              index++;
              if (o.kind !== "product") return null;
              const p = o.product;
              return row(
                o,
                index,
                <>
                  <span className="relative size-12 shrink-0 overflow-hidden rounded-md bg-surface">
                    {p.images[0] && <Image src={imgUrl(p.images[0].src, 96)} alt="" fill sizes="48px" className="object-cover" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-1 text-sm text-ink-2">
                      <Highlight text={p.name} words={words} />
                    </span>
                    <span className="mt-0.5 flex items-baseline gap-2">
                      <span className="tabular text-sm font-bold text-ink">{formatXAF(p.price)}</span>
                      {p.was && p.was > p.price && <span className="tabular text-xs text-muted line-through">{formatXAF(p.was)}</span>}
                      {p.stock === 0 && <span className="text-xs font-semibold text-red">{t.soldOut}</span>}
                    </span>
                  </span>
                </>,
                "py-2",
              );
            })}

            {words.length > 0 && total === 0 && (
              <li role="presentation" className="px-3 py-3 text-sm text-muted">
                {t.noSuggestions(q.trim())}
              </li>
            )}
          </ul>
          {words.length > 0 && total > 0 && (
            <Link
              href={hrefFor({ kind: "query", id: "all", query: q.trim(), category: category || undefined })}
              tabIndex={-1}
              onClick={(e) => {
                e.preventDefault();
                go({ kind: "query", id: "all", query: q.trim(), category: category || undefined });
              }}
              className="mt-1 block border-t border-line px-3 pb-1 pt-2.5 text-sm font-semibold text-blue hover:underline"
            >
              {t.seeAllResults(total, q.trim())}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
