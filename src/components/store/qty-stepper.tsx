"use client";

import { Minus, Plus, Trash2 } from "lucide-react";
import { useStore } from "./store-context";

type Props = {
  value: number;
  onChange: (next: number) => void;
  max: number;
  /** Below this the minus button removes (shows a bin) instead of stopping. */
  min?: number;
  size?: "sm" | "md";
  label?: string;
};

/** Classic −/qty/+ stepper. With min 0 the minus turns into a remove button at 1. */
export function QtyStepper({ value, onChange, max, min = 1, size = "md", label }: Props) {
  const { t } = useStore();
  const h = size === "sm" ? "h-9" : "h-11";
  const btn = `grid ${size === "sm" ? "w-9" : "w-11"} place-items-center text-ink transition-colors duration-150 hover:bg-surface active:bg-line disabled:cursor-not-allowed disabled:text-muted/50 disabled:hover:bg-transparent`;
  const removes = min === 0 && value <= 1;

  return (
    <div className={`inline-flex ${h} items-stretch overflow-hidden rounded-lg border border-line bg-white`}>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value - 1)}
        disabled={!removes && value <= min}
        aria-label={removes ? t.remove : t.decrease}
      >
        {removes ? <Trash2 className="size-4" aria-hidden /> : <Minus className="size-4" aria-hidden />}
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={Math.max(min, 1)}
        max={max}
        value={value}
        aria-label={label ?? t.qty}
        onChange={(e) => {
          const n = Math.floor(Number(e.target.value));
          if (Number.isFinite(n)) onChange(Math.min(Math.max(n, Math.max(min, 1)), max));
        }}
        className="tabular w-11 border-x border-line text-center text-sm font-semibold [appearance:textfield] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={value >= max}
        aria-label={t.increase}
      >
        <Plus className="size-4" aria-hidden />
      </button>
    </div>
  );
}
