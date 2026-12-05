"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Eye, EyeOff, ExternalLink } from "lucide-react";
import { setProductActive, setProductStock } from "@/app/admin/(panel)/actions";
import { LOW_STOCK_CLIENT } from "./constants";

function Stock({ id, stock }: { id: string; stock: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(stock));
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  const n = Number(value);
  const dirty = value !== String(stock);

  const save = () => {
    if (!dirty) return;
    if (!Number.isInteger(n) || n < 0) {
      setError(true);
      return;
    }
    setError(false);
    start(async () => {
      await setProductStock(id, n);
      router.refresh();
    });
  };

  return (
    <div className="flex items-center gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/[^\d]/g, ""))}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget as HTMLInputElement).blur()}
        inputMode="numeric"
        aria-label="Units in stock"
        aria-invalid={error || undefined}
        className={`tabular h-8 w-16 rounded border px-2 text-sm focus:border-green focus:outline-none ${error ? "border-red" : "border-line"}`}
      />
      {pending ? (
        <span className="text-xs text-muted">Saving…</span>
      ) : stock === 0 ? (
        <span className="text-xs font-semibold text-red">Sold out</span>
      ) : stock <= LOW_STOCK_CLIENT ? (
        <span className="text-xs font-semibold text-amber">Low</span>
      ) : null}
    </div>
  );
}

function Toggle({ id, active, slug }: { id: string; active: boolean; slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-end gap-1">
      {active && (
        <Link href={`/products/${slug}`} target="_blank" className="grid size-8 place-items-center rounded text-muted hover:bg-surface hover:text-ink" aria-label="Open in the shop" title="Open in the shop">
          <ExternalLink className="size-4" aria-hidden />
        </Link>
      )}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await setProductActive(id, !active);
            router.refresh();
          })
        }
        className="inline-flex h-8 items-center gap-1.5 rounded px-2 text-sm font-semibold text-ink-2 hover:bg-surface hover:text-ink disabled:opacity-60"
      >
        {active ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        {active ? "Hide" : "Show"}
      </button>
    </div>
  );
}

// Named exports: a client module can't be dotted into from a server component.
export { Stock as StockInput, Toggle as VisibilityToggle };
