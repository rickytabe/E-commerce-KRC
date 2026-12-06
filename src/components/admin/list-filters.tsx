"use client";

import { startTopLoader } from "@/components/top-loader";

import { Loader2, Search, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { inputAuto, inputCls } from "./ui";

type Select = { name: string; label: string; options: { value: string; label: string }[] };

/**
 * Search box and dropdown filters that update the list as you go: typing
 * waits 0.3 s after the last key, dropdowns apply at once. The address bar
 * keeps the filters, so a refresh or a shared link shows the same list.
 */
export function ListFilters({
  search,
  selects,
  values,
}: {
  search: { placeholder: string; label: string };
  selects: Select[];
  values: Record<string, string | undefined>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, start] = useTransition();
  const [state, setState] = useState<Record<string, string>>(() => {
    const s: Record<string, string> = { q: values.q ?? "" };
    for (const sel of selects) s[sel.name] = values[sel.name] ?? "";
    return s;
  });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const apply = (next: Record<string, string>) => {
    // Keep anything else in the address; only the filters' own keys change.
    const p = new URLSearchParams(window.location.search);
    for (const [k, v] of Object.entries(next)) {
      if (v.trim()) p.set(k, v.trim());
      else p.delete(k);
    }
    const qs = p.toString();
    const href = qs ? `${pathname}?${qs}` : pathname;
    startTopLoader(href);
    start(() => router.replace(href, { scroll: false }));
  };

  const set = (name: string, value: string, wait = 0) => {
    const next = { ...state, [name]: value };
    setState(next);
    clearTimeout(timer.current);
    if (wait) timer.current = setTimeout(() => apply(next), wait);
    else apply(next);
  };

  const active = Object.values(state).some((v) => v.trim());

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" role="search">
      <div className="relative w-full sm:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={state.q}
          onChange={(e) => set("q", e.target.value, 300)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              clearTimeout(timer.current);
              apply(state);
            }
          }}
          placeholder={search.placeholder}
          aria-label={search.label}
          className={`${inputCls} pl-9 pr-9`}
        />
        {pending && <Loader2 className="absolute right-3 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted" aria-label="Loading" />}
      </div>
      {selects.map((sel) => (
        <select
          key={sel.name}
          value={state[sel.name]}
          onChange={(e) => set(sel.name, e.target.value)}
          aria-label={sel.label}
          className={`${inputAuto} ${state[sel.name] ? "border-green bg-green-tint/40 font-semibold" : ""}`}
        >
          {sel.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ))}
      {active && (
        <button
          type="button"
          onClick={() => {
            clearTimeout(timer.current);
            const cleared = Object.fromEntries(Object.keys(state).map((k) => [k, ""]));
            setState(cleared);
            apply(cleared);
          }}
          className="inline-flex h-10 items-center gap-1 rounded-md px-2 text-sm font-semibold text-blue hover:bg-blue-tint"
        >
          <X className="size-4" aria-hidden /> Clear
        </button>
      )}
      <span aria-live="polite" className="sr-only">
        {pending ? "Updating the list" : ""}
      </span>
    </div>
  );
}
