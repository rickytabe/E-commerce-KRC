"use client";

import { startTopLoader } from "@/components/top-loader";

import { Check, Minus, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState } from "react";
import { inputCls } from "./ui";

/** A table row that opens `href` when clicked anywhere, except on its own links, buttons and inputs. */
export function ClickableRow({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <tr
      onClick={(e) => {
        if ((e.target as Element).closest("a,button,input,select,textarea,label")) return;
        if (window.getSelection()?.toString()) return; // selecting text, not opening
        if (e.metaKey || e.ctrlKey) window.open(href, "_blank");
        else {
          startTopLoader(href);
          router.push(href);
        }
      }}
      className={`cursor-pointer hover:bg-surface/60 ${className}`}
    >
      {children}
    </tr>
  );
}

const group = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Whole-FCFA amount, grouped as you type ("238 000"). The form receives plain digits. */
export function MoneyInput({
  id,
  name,
  value,
  onChange,
  invalid,
  placeholder,
  describedBy,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (digits: string) => void;
  invalid?: boolean;
  placeholder?: string;
  describedBy?: string;
}) {
  return (
    <div className={`flex items-center rounded-md border bg-white focus-within:border-green focus-within:ring-2 focus-within:ring-green/25 ${invalid ? "border-red" : "border-line"}`}>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={value ? group(Number(value)) : ""}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 10))}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="tabular h-10 min-w-0 flex-1 rounded-l-md bg-transparent px-3 text-sm text-ink placeholder:text-muted focus:outline-none"
      />
      <span className="pr-3 text-xs font-semibold text-muted">FCFA</span>
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}

/**
 * Pick from a list or type something new. Matching is case-insensitive, and
 * typing a different spelling of an existing choice ("apple") snaps to it
 * ("Apple") when you leave the box, so the list doesn't fill with duplicates.
 */
export function Combobox({
  id,
  value,
  onChange,
  options,
  placeholder,
  invalid,
  addLabel = "Add",
  describedBy,
  className = "",
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
  invalid?: boolean;
  addLabel?: string;
  describedBy?: string;
  className?: string;
}) {
  const auto = useId();
  const inputId = id ?? auto;
  const listId = `${inputId}-list`;
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const blurTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const q = value.trim().toLowerCase();
  const matches = useMemo(() => {
    const uniq = [...new Set(options.filter(Boolean))];
    const list = q ? uniq.filter((o) => o.toLowerCase().includes(q)) : uniq;
    return list.slice(0, 50);
  }, [options, q]);
  const exact = options.find((o) => o.toLowerCase() === q);
  const items: { label: string; value: string; isNew?: boolean }[] = [
    ...matches.map((m) => ({ label: m, value: m })),
    ...(q && !exact ? [{ label: `${addLabel} “${value.trim()}”`, value: value.trim(), isNew: true }] : []),
  ];

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <input
        id={inputId}
        role="combobox"
        aria-expanded={open && items.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          blurTimer.current = setTimeout(() => {
            setOpen(false);
            if (exact && exact !== value) onChange(exact);
            else if (value !== value.trim()) onChange(value.trim());
          }, 120);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, items.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && open && items[active]) {
            e.preventDefault();
            pick(items[active].value);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`${inputCls}${invalid ? " border-red" : ""}`}
      />
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-auto overscroll-contain rounded-md border border-line bg-white py-1 shadow-lg"
          onMouseDown={(e) => e.preventDefault()}
        >
          {items.map((it, i) => (
            <li
              key={`${it.value}-${it.isNew ? "new" : ""}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onClick={() => {
                clearTimeout(blurTimer.current);
                pick(it.value);
              }}
              className={`flex cursor-pointer items-center gap-2 px-3 py-2 text-sm ${i === active ? "bg-surface" : ""} ${it.isNew ? "border-t border-line font-semibold text-green" : ""}`}
            >
              {it.isNew ? <Plus className="size-4" aria-hidden /> : <Check className={`size-4 ${it.value === value ? "text-green" : "invisible"}`} aria-hidden />}
              {it.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A whole number with − and + buttons either side, for counts like stock. */
export function NumberStepper({
  id,
  value,
  onChange,
  min = 0,
  max = 1_000_000,
  invalid,
  size = "md",
  label,
  describedBy,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  min?: number;
  max?: number;
  invalid?: boolean;
  size?: "sm" | "md";
  label?: string;
  describedBy?: string;
}) {
  const n = value === "" ? NaN : Number(value);
  const step = (d: number) => onChange(String(Math.min(max, Math.max(min, (Number.isNaN(n) ? min : n) + d))));
  const h = size === "sm" ? "h-8" : "h-10";
  const btn = `press grid ${size === "sm" ? "w-7" : "w-10"} place-items-center text-ink-2 hover:bg-surface hover:text-ink disabled:opacity-30`;
  return (
    <div className={`inline-flex ${h} items-stretch overflow-hidden rounded-md border bg-white focus-within:border-green ${invalid ? "border-red" : "border-line"}`}>
      <button type="button" tabIndex={-1} aria-label={`One less${label ? ` ${label}` : ""}`} disabled={!Number.isNaN(n) && n <= min} onClick={() => step(-1)} className={btn}>
        <Minus className="size-3.5" aria-hidden />
      </button>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        aria-label={id ? undefined : label}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 7))}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp") {
            e.preventDefault();
            step(1);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            step(-1);
          }
        }}
        className={`tabular ${size === "sm" ? "w-10" : "w-16"} border-x border-line bg-transparent text-center text-sm text-ink focus:outline-none`}
      />
      <button type="button" tabIndex={-1} aria-label={`One more${label ? ` ${label}` : ""}`} disabled={!Number.isNaN(n) && n >= max} onClick={() => step(1)} className={btn}>
        <Plus className="size-3.5" aria-hidden />
      </button>
    </div>
  );
}

/** Two or three choices shown side by side (radio buttons underneath). */
export function Segmented<T extends string>({
  name,
  value,
  onChange,
  options,
  label,
}: {
  name: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line bg-surface p-0.5">
      {options.map((o) => (
        <label
          key={o.value}
          className={`cursor-pointer rounded px-4 py-2 text-sm font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue ${value === o.value ? "bg-white text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
        >
          <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
          {o.label}
        </label>
      ))}
    </div>
  );
}

/** An on/off switch with a title and a line of explanation. */
export function Toggle({ name, checked, onChange, title, description }: { name: string; checked: boolean; onChange: (v: boolean) => void; title: string; description: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span className="text-sm">
        <span className="font-semibold">{title}</span>
        <span className="block text-xs text-muted">{description}</span>
      </span>
      <input type="checkbox" role="switch" name={name} checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span
        aria-hidden
        className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-green peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-4"
      />
    </label>
  );
}
