"use client";

import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Combobox, MoneyInput, NumberStepper } from "./controls";
import { DragHandle, SortableItem, SortableList } from "./sortable";
import { inputAuto, inputCls } from "./ui";

/* The list editors of the product form. Each one is rows of plain boxes with
   an "Add" button, so nobody has to learn a text format. */

export type Option = { name: string; values: { label: string; priceDelta?: number }[] };
export type Tier = { minQty: number; price: number };
export type Color = { name: string; hex: string };

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** A card whose body opens and closes. Opens by itself when it holds an error. */
export function Section({
  title,
  summary,
  defaultOpen,
  forceOpen,
  children,
}: {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  forceOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(Boolean(defaultOpen));
  const id = useId();
  const shown = open || forceOpen;
  return (
    <section className="rounded-lg border border-line bg-white">
      <h2>
        <button
          type="button"
          aria-expanded={shown}
          aria-controls={id}
          onClick={() => setOpen(!shown)}
          className="flex w-full items-center justify-between gap-3 rounded-lg px-4 py-3 text-left hover:bg-surface/60"
        >
          <span>
            <span className="block text-sm font-bold">
              {title} <span className="text-xs font-normal text-muted">(optional)</span>
            </span>
            {summary && !shown && <span className="mt-0.5 block text-xs text-muted">{summary}</span>}
          </span>
          <ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${shown ? "rotate-180" : ""}`} aria-hidden />
        </button>
      </h2>
      <div id={id} hidden={!shown} className="border-t border-line p-4">
        {children}
      </div>
    </section>
  );
}

function RemoveBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-10 shrink-0 place-items-center rounded-md text-muted hover:bg-red/5 hover:text-red">
      <Trash2 className="size-4" aria-hidden />
    </button>
  );
}

export function AddBtn({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-line px-3 text-sm font-semibold text-ink-2 hover:border-green hover:text-green">
      <Plus className="size-4" aria-hidden /> {children}
    </button>
  );
}

function Chips({ label, items, onPick }: { label: string; items: { key: string; text: React.ReactNode }[]; onPick: (key: string) => void }) {
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted">{label}</span>
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onPick(it.key)}
          className="press inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-white px-2.5 text-xs font-semibold text-ink-2 hover:border-green hover:text-green"
        >
          <Plus className="size-3" aria-hidden /> {it.text}
        </button>
      ))}
    </div>
  );
}

/** Focuses the newest row's first box after "Add" (by data-row index). */
function useFocusRow() {
  const box = useRef<HTMLDivElement>(null);
  return {
    box,
    focus: (index: number, nth = 0) =>
      requestAnimationFrame(() => box.current?.querySelectorAll<HTMLElement>(`[data-row="${index}"] input`)[nth]?.focus()),
  };
}

/* ---------------------------------------------------------------- key points */

export function PointsEditor({ value, onChange }: { value: { id: string; text: string }[]; onChange: (v: { id: string; text: string }[]) => void }) {
  const { box, focus } = useFocusRow();
  const add = () => {
    onChange([...value, { id: crypto.randomUUID(), text: "" }]);
    focus(value.length);
  };
  return (
    <div ref={box} className="space-y-2">
      <SortableList
        items={value}
        onReorder={onChange}
        label={(p) => p.text || "empty point"}
        className="space-y-2"
        render={(p, i) => (
          <SortableItem key={p.id} id={p.id}>
            {(handle) => (
              <div data-row={i} className="flex items-center gap-1 bg-white">
                <DragHandle {...handle} label={`Move point ${i + 1}`} />
                <input
                  value={p.text}
                  maxLength={200}
                  aria-label={`Key point ${i + 1}`}
                  placeholder={["e.g. 6.1-inch OLED screen", "e.g. Works on 5G", "e.g. Battery health 85% or more"][i % 3]}
                  onChange={(e) => onChange(value.map((x) => (x.id === p.id ? { ...x, text: e.target.value } : x)))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      add();
                    }
                  }}
                  className={inputCls}
                />
                <RemoveBtn label={`Remove point ${i + 1}`} onClick={() => onChange(value.filter((x) => x.id !== p.id))} />
              </div>
            )}
          </SortableItem>
        )}
      />
      {value.length < 20 && <AddBtn onClick={add}>Add a key point</AddBtn>}
    </div>
  );
}

/* ---------------------------------------------------------------- specifications */

export function SpecsEditor({
  value,
  onChange,
  suggestions,
  allNames,
}: {
  value: [string, string][];
  onChange: (v: [string, string][]) => void;
  suggestions: string[];
  allNames: string[];
}) {
  const { box, focus } = useFocusRow();
  const used = new Set(value.map(([k]) => k.toLowerCase()));
  const quick = suggestions.filter((s) => !used.has(s.toLowerCase())).slice(0, 8);
  const set = (i: number, k: 0 | 1, v: string) => onChange(value.map((row, j) => (j === i ? (k === 0 ? [v, row[1]] : [row[0], v]) : row)));

  return (
    <div ref={box} className="space-y-3">
      {value.length > 0 && (
        <div className="space-y-2">
          <div className="hidden grid-cols-[1fr_1.4fr_40px] gap-2 text-xs font-semibold text-ink-2 sm:grid">
            <span>Name</span>
            <span>Value</span>
          </div>
          {value.map(([k, v], i) => (
            <div key={i} data-row={i} className="grid grid-cols-[1fr_40px] gap-2 rounded-md border border-line p-2 sm:grid-cols-[1fr_1.4fr_40px] sm:border-0 sm:p-0">
              <Combobox value={k} onChange={(x) => set(i, 0, x)} options={allNames} placeholder="e.g. Screen" addLabel="Use" className="col-start-1" />
              <input value={v} onChange={(e) => set(i, 1, e.target.value)} aria-label={`Value for ${k || `specification ${i + 1}`}`} placeholder="e.g. 6.1 inch" maxLength={200} className={`${inputCls} col-start-1 sm:col-start-2`} />
              <div className="col-start-2 row-start-1 sm:col-start-3">
                <RemoveBtn label={`Remove ${k || `specification ${i + 1}`}`} onClick={() => onChange(value.filter((_, j) => j !== i))} />
              </div>
            </div>
          ))}
        </div>
      )}
      <Chips
        label="Common:"
        items={quick.map((q) => ({ key: q, text: q }))}
        onPick={(q) => {
          onChange([...value, [q, ""]]);
          focus(value.length, 1);
        }}
      />
      <AddBtn
        onClick={() => {
          onChange([...value, ["", ""]]);
          focus(value.length);
        }}
      >
        Add a specification
      </AddBtn>
    </div>
  );
}

/* ---------------------------------------------------------------- colours */

const COMMON_COLOURS: Color[] = [
  { name: "Black", hex: "#1c1c1c" },
  { name: "White", hex: "#f2f2ef" },
  { name: "Silver", hex: "#d9dadc" },
  { name: "Space Gray", hex: "#535150" },
  { name: "Gold", hex: "#e3cdb4" },
  { name: "Blue", hex: "#1f5fa8" },
  { name: "Red", hex: "#c8102e" },
  { name: "Green", hex: "#4e5851" },
  { name: "Pink", hex: "#f3c6cf" },
  { name: "Purple", hex: "#a79bc6" },
];

export function ColorsEditor({ value, onChange, known }: { value: Color[]; onChange: (v: Color[]) => void; known: Color[] }) {
  const { box, focus } = useFocusRow();
  const used = new Set(value.map((c) => c.name.toLowerCase()));
  const quick = COMMON_COLOURS.filter((c) => !used.has(c.name.toLowerCase()));
  const byName = new Map([...COMMON_COLOURS, ...known].map((c) => [c.name.toLowerCase(), c.hex]));
  const set = (i: number, patch: Partial<Color>) => onChange(value.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  return (
    <div ref={box} className="space-y-3">
      <p className="text-xs text-muted">Only add colours if customers can choose between them. Leave empty for a single colour.</p>
      {value.map((c, i) => (
        <div key={i} data-row={i} className="flex items-center gap-2">
          <label className="relative size-10 shrink-0 cursor-pointer overflow-hidden rounded-md border border-line" style={{ background: c.hex }} title="Pick the colour">
            <span className="sr-only">Colour swatch for {c.name || `colour ${i + 1}`}</span>
            <input type="color" value={c.hex} onChange={(e) => set(i, { hex: e.target.value })} className="absolute inset-0 size-full cursor-pointer opacity-0" />
          </label>
          <input
            value={c.name}
            maxLength={60}
            aria-label={`Name of colour ${i + 1}`}
            placeholder="e.g. Midnight Black"
            onChange={(e) => {
              const hex = byName.get(e.target.value.trim().toLowerCase());
              set(i, hex ? { name: e.target.value, hex } : { name: e.target.value });
            }}
            className={inputCls}
          />
          <RemoveBtn label={`Remove ${c.name || `colour ${i + 1}`}`} onClick={() => onChange(value.filter((_, j) => j !== i))} />
        </div>
      ))}
      <Chips
        label="Add:"
        items={quick.map((c) => ({
          key: c.name,
          text: (
            <>
              <span className="size-3 rounded-full border border-black/10" style={{ background: c.hex }} aria-hidden />
              {c.name}
            </>
          ),
        }))}
        onPick={(name) => onChange([...value, COMMON_COLOURS.find((c) => c.name === name)!])}
      />
      <AddBtn
        onClick={() => {
          onChange([...value, { name: "", hex: "#888888" }]);
          focus(value.length, 1);
        }}
      >
        Add another colour
      </AddBtn>
    </div>
  );
}

/* ---------------------------------------------------------------- options */

const OPTION_TYPES: Record<string, string[]> = {
  Storage: ["64 GB", "128 GB", "256 GB", "512 GB", "1 TB"],
  RAM: ["4 GB", "8 GB", "16 GB", "32 GB"],
  Size: ["Small", "Medium", "Large"],
  Configuration: [],
  Edition: [],
  Version: [],
};

export function OptionsEditor({ value, onChange, known }: { value: Option[]; onChange: (v: Option[]) => void; known: Record<string, string[]> }) {
  const { box, focus } = useFocusRow();
  const types = [...new Set([...Object.keys(OPTION_TYPES), ...Object.keys(known)])];
  const setGroup = (gi: number, patch: Partial<Option>) => onChange(value.map((g, j) => (j === gi ? { ...g, ...patch } : g)));

  return (
    <div ref={box} className="space-y-4">
      <p className="text-xs text-muted">For choices like storage size. Add an extra price if a choice costs more than the selling price.</p>
      {value.map((g, gi) => {
        const presets = [...new Set([...(OPTION_TYPES[g.name] ?? []), ...(known[g.name] ?? [])])].filter((p) => !g.values.some((v) => v.label.toLowerCase() === p.toLowerCase()));
        const setValue = (vi: number, patch: Partial<Option["values"][number]>) =>
          setGroup(gi, { values: g.values.map((v, j) => (j === vi ? { ...v, ...patch } : v)) });
        return (
          <div key={gi} data-row={gi} className="space-y-3 rounded-md border border-line p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1 space-y-1">
                <span className="block text-xs font-semibold text-ink-2">Type of choice</span>
                <Combobox value={g.name} onChange={(name) => setGroup(gi, { name })} options={types} placeholder="e.g. Storage" addLabel="Use" />
              </div>
              <RemoveBtn label={`Remove ${g.name || "this option"}`} onClick={() => onChange(value.filter((_, j) => j !== gi))} />
            </div>
            {g.values.length > 0 && (
              <div className="space-y-2">
                <div className="grid grid-cols-[1fr_1fr_40px] gap-2 text-xs font-semibold text-ink-2">
                  <span>Choice</span>
                  <span>Extra price</span>
                </div>
                {g.values.map((v, vi) => (
                  <div key={vi} className="grid grid-cols-[1fr_1fr_40px] items-center gap-2">
                    <input value={v.label} maxLength={60} onChange={(e) => setValue(vi, { label: e.target.value })} aria-label={`${g.name || "Option"} choice ${vi + 1}`} placeholder="e.g. 128 GB" className={inputCls} />
                    <MoneyInput
                      id={`opt-${gi}-${vi}`}
                      value={v.priceDelta ? String(v.priceDelta) : ""}
                      onChange={(d) => setValue(vi, { priceDelta: d ? Number(d) : undefined })}
                      placeholder={vi === 0 ? "Included" : "No extra"}
                    />
                    <RemoveBtn label={`Remove ${v.label || `choice ${vi + 1}`}`} onClick={() => setGroup(gi, { values: g.values.filter((_, j) => j !== vi) })} />
                  </div>
                ))}
              </div>
            )}
            <Chips label="Add:" items={presets.slice(0, 8).map((p) => ({ key: p, text: p }))} onPick={(p) => setGroup(gi, { values: [...g.values, { label: p }] })} />
            <AddBtn onClick={() => setGroup(gi, { values: [...g.values, { label: "" }] })}>Add a choice</AddBtn>
          </div>
        );
      })}
      {value.length < 8 && (
        <AddBtn
          onClick={() => {
            onChange([...value, { name: "", values: [] }]);
            focus(value.length);
          }}
        >
          Add an option
        </AddBtn>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- wholesale */

export function TiersEditor({ value, onChange, price }: { value: Tier[]; onChange: (v: Tier[]) => void; price: number }) {
  const set = (i: number, patch: Partial<Tier>) => onChange(value.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">A lower price per unit when someone buys several at once.</p>
      {value.map((t, i) => {
        const off = price && t.price && t.price < price ? Math.round((1 - t.price / price) * 100) : null;
        return (
          <div key={i} className="flex flex-wrap items-center gap-2 rounded-md border border-line p-2 sm:border-0 sm:p-0">
            <span className="text-sm text-ink-2">From</span>
            <NumberStepper value={t.minQty ? String(t.minQty) : ""} onChange={(v) => set(i, { minQty: Number(v) || 0 })} min={2} label="units" />
            <span className="text-sm text-ink-2">units,</span>
            <div className="w-44">
              <MoneyInput id={`tier-${i}`} value={t.price ? String(t.price) : ""} onChange={(v) => set(i, { price: Number(v) || 0 })} placeholder="Price each" />
            </div>
            <span className="text-sm text-ink-2">each</span>
            {off !== null && <span className="rounded bg-green-tint px-1.5 py-0.5 text-xs font-semibold text-green">−{off}%</span>}
            {price > 0 && t.price >= price && <span className="text-xs font-semibold text-red">Must be below {fmt(price)} FCFA</span>}
            <RemoveBtn label={`Remove wholesale price ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))} />
          </div>
        );
      })}
      {value.length < 12 && (
        <AddBtn
          onClick={() => {
            const last = value.at(-1);
            onChange([...value, { minQty: last ? last.minQty * 2 : 5, price: 0 }]);
          }}
        >
          Add a wholesale price
        </AddBtn>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- flash deal */

const watNow = (plusMs = 0) => new Date(Date.now() + plusMs + 3_600_000).toISOString().slice(0, 16);
const DEALS = [
  { key: "24h", label: "24 hours", ms: 86_400_000 },
  { key: "3d", label: "3 days", ms: 3 * 86_400_000 },
  { key: "7d", label: "1 week", ms: 7 * 86_400_000 },
] as const;

export function DealPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [mode, setMode] = useState<"none" | "24h" | "3d" | "7d" | "custom">(value ? "custom" : "none");
  const past = value && value < watNow();
  const pretty = value
    ? new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(`${value}:00Z`))
    : "";
  const choice = (key: typeof mode, label: string, on: () => void) => (
    <button
      key={key}
      type="button"
      aria-pressed={mode === key}
      onClick={() => {
        setMode(key);
        on();
      }}
      className={`press h-9 rounded-md border px-3 text-sm font-semibold ${mode === key ? "border-green bg-green-tint text-green" : "border-line bg-white text-ink-2 hover:border-ink/30"}`}
    >
      {label}
    </button>
  );
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted">Puts the product in Flash deals on the home page with a countdown. Use it with an old price so the discount shows.</p>
      <div className="flex flex-wrap gap-2">
        {choice("none", "No deal", () => onChange(""))}
        {DEALS.map((d) => choice(d.key, d.label, () => onChange(watNow(d.ms))))}
        {choice("custom", "Pick a date", () => onChange(value || watNow(2 * 86_400_000)))}
      </div>
      {mode === "custom" && (
        <input type="datetime-local" aria-label="Deal ends (Cameroon time)" value={value} min={watNow()} onChange={(e) => onChange(e.target.value)} className={`${inputAuto}`} />
      )}
      {value && (
        <p className={`text-sm ${past ? "font-semibold text-red" : "text-ink-2"}`}>
          {past ? `This deal ended on ${pretty}, so it isn't showing. Pick a new end date or choose No deal.` : `Ends ${pretty} (Cameroon time).`}
        </p>
      )}
    </div>
  );
}
