"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, ExternalLink, Eye, EyeOff, GripVertical, Loader2 } from "lucide-react";
import { reorderProducts, setProductActive, setProductStock } from "@/app/admin/(panel)/actions";
import { formatXAF, imgUrl } from "@/lib/catalog";
import { LOW_STOCK_CLIENT } from "./constants";
import { ClickableRow, NumberStepper } from "./controls";
import { safely, useToast } from "./feedback";
import { DragHandle, SortableItem, SortableList } from "./sortable";
import { Badge, btnPrimary, btnSecondary, Card, EmptyRow, td, th } from "./ui";

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  brand: string;
  categoryId: string;
  price: number;
  was: number | null;
  cost: number | null;
  stock: number;
  active: boolean;
  condition: "new" | "refurbished";
  image: string | null;
};

export function ProductsTable({
  rows,
  catNames,
  reorder,
  empty,
}: {
  rows: ProductRow[];
  catNames: Record<string, string>;
  /** Set when the list shows exactly one category in shop order, so dragging makes sense. */
  reorder: { categoryId: string; categoryName: string } | null;
  empty: string;
}) {
  const [sorting, setSorting] = useState(false);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        {reorder ? (
          sorting ? (
            <p className="text-ink-2">
              Drag products into the order they should appear in <span className="font-semibold text-ink">{reorder.categoryName}</span>. Each move saves straight away.
            </p>
          ) : (
            <p className="text-ink-2">
              Showing <span className="font-semibold text-ink">{reorder.categoryName}</span> in shop order.
            </p>
          )
        ) : (
          <p className="text-muted">To change the order products appear in the shop, choose a category above.</p>
        )}
        {reorder && rows.length > 1 && (
          <button type="button" onClick={() => setSorting((s) => !s)} className={sorting ? btnPrimary : btnSecondary}>
            {sorting ? (
              <>
                <Check className="size-4" aria-hidden /> Done
              </>
            ) : (
              <>
                <GripVertical className="size-4" aria-hidden /> Change order
              </>
            )}
          </button>
        )}
      </div>

      {sorting && reorder ? (
        <ReorderList key={rows.map((r) => r.id).join()} rows={rows} categoryId={reorder.categoryId} />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px]">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Product</th>
                  <th className={th}>Category</th>
                  <th className={`${th} text-right`}>Cost price</th>
                  <th className={`${th} text-right`}>Selling price</th>
                  <th className={th}>In stock</th>
                  <th className={th}>Status</th>
                  <th className={th}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.length === 0 ? <EmptyRow cols={7}>{empty}</EmptyRow> : rows.map((p) => <Row key={p.id} p={p} category={catNames[p.categoryId] ?? p.categoryId} />)}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

function Row({ p, category }: { p: ProductRow; category: string }) {
  const router = useRouter();
  const toast = useToast();
  const [active, setActive] = useState(p.active);
  const [busy, start] = useTransition();
  const [lastActive, setLastActive] = useState(p.active);
  if (lastActive !== p.active) {
    setLastActive(p.active);
    setActive(p.active);
  }

  const setVisible = (next: boolean, undoable = true) => {
    setActive(next);
    start(async () => {
      try {
        await setProductActive(p.id, next);
        router.refresh();
        if (undoable)
          toast(next ? `“${p.name}” is back in the shop.` : `“${p.name}” is hidden from the shop.`, {
            action: { label: "Undo", run: () => setVisible(!next, false) },
          });
      } catch {
        setActive(!next);
        toast("Couldn't change that. Check your connection and try again.", { tone: "error" });
      }
    });
  };

  return (
    <ClickableRow href={`/admin/products/${p.id}`} className={active ? "" : "text-muted"}>
      <td className={td}>
        <div className="flex min-w-60 items-center gap-3">
          <div className={`relative size-11 shrink-0 overflow-hidden rounded bg-surface ${active ? "" : "opacity-50"}`}>
            {p.image && <Image src={imgUrl(p.image, 88)} alt="" fill sizes="44px" className="object-cover" />}
          </div>
          <div className="min-w-0">
            <Link href={`/admin/products/${p.id}`} className={`line-clamp-1 font-semibold hover:text-blue hover:underline ${active ? "text-ink" : ""}`}>
              {p.name}
            </Link>
            <p className="text-xs text-muted">
              {p.brand} · {p.condition === "refurbished" ? "Refurbished" : "New"}
            </p>
          </div>
        </div>
      </td>
      <td className={td}>{category}</td>
      <td className={`${td} tabular whitespace-nowrap text-right`}>
        {p.cost == null ? (
          <Link href={`/admin/products/${p.id}#cost`} className="text-xs font-semibold text-blue hover:underline">
            Add cost
          </Link>
        ) : (
          <>
            <span className={active ? "text-ink-2" : ""}>{formatXAF(p.cost)}</span>
            <p className={`text-xs ${p.cost >= p.price ? "font-semibold text-red" : "text-muted"}`}>
              {p.cost >= p.price ? "No profit" : `${Math.round(((p.price - p.cost) / p.price) * 100)}% margin`}
            </p>
          </>
        )}
      </td>
      <td className={`${td} tabular whitespace-nowrap text-right`}>
        <span className="font-semibold">{formatXAF(p.price)}</span>
        {p.was && <p className="text-xs text-muted line-through">{formatXAF(p.was)}</p>}
      </td>
      <td className={td}>
        <StockCell id={p.id} name={p.name} stock={p.stock} />
      </td>
      <td className={`${td} whitespace-nowrap`}>{active ? <Badge tone="green">In the shop</Badge> : <Badge>Hidden</Badge>}</td>
      <td className={`${td} text-right`}>
        <div className="flex items-center justify-end gap-1">
          {active && (
            <Link href={`/products/${p.slug}`} target="_blank" className="grid size-8 place-items-center rounded text-muted hover:bg-surface hover:text-ink" aria-label={`Open ${p.name} in the shop`} title="Open in the shop">
              <ExternalLink className="size-4" aria-hidden />
            </Link>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => setVisible(!active)}
            className="inline-flex h-8 w-20 items-center justify-center gap-1.5 rounded px-2 text-sm font-semibold text-ink-2 hover:bg-surface hover:text-ink disabled:opacity-60"
          >
            {active ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            {active ? "Hide" : "Show"}
          </button>
        </div>
      </td>
    </ClickableRow>
  );
}

/** Stock saves by itself 0.7 s after the last change (or when you leave the box). */
function StockCell({ id, name, stock }: { id: string; name: string; stock: number }) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState(String(stock));
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const saved = useRef(stock);
  const [lastStock, setLastStock] = useState(stock);
  if (lastStock !== stock) {
    setLastStock(stock);
    setValue(String(stock));
  }
  useEffect(() => {
    saved.current = stock;
  }, [stock]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const save = async (v: string) => {
    clearTimeout(timer.current);
    if (v === "" || Number(v) === saved.current) return;
    setStatus("saving");
    try {
      await setProductStock(id, Number(v));
      saved.current = Number(v);
      setStatus("saved");
      setTimeout(() => setStatus((s) => (s === "saved" ? "idle" : s)), 1800);
      router.refresh();
    } catch {
      setStatus("idle");
      setValue(String(saved.current));
      toast(`Couldn't save the stock for “${name}”. Try again.`, { tone: "error" });
    }
  };

  const n = Number(value);
  return (
    <div
      className="flex items-center gap-2"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) save(value);
      }}
    >
      <NumberStepper
        size="sm"
        label={`in stock for ${name}`}
        value={value}
        onChange={(v) => {
          setValue(v);
          setStatus("idle");
          clearTimeout(timer.current);
          timer.current = setTimeout(() => save(v), 700);
        }}
      />
      <span className="w-14 text-xs" aria-live="polite">
        {status === "saving" ? (
          <Loader2 className="size-3.5 animate-spin text-muted" aria-label="Saving" />
        ) : status === "saved" ? (
          <span className="inline-flex items-center gap-0.5 font-semibold text-green">
            <Check className="size-3.5" aria-hidden /> Saved
          </span>
        ) : value !== "" && n === 0 ? (
          <span className="font-semibold text-red">Sold out</span>
        ) : value !== "" && n <= LOW_STOCK_CLIENT ? (
          <span className="font-semibold text-amber">Low</span>
        ) : null}
      </span>
    </div>
  );
}

function ReorderList({ rows, categoryId }: { rows: ProductRow[]; categoryId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState(rows);
  const [, start] = useTransition();

  return (
    <Card>
      <SortableList
        items={items}
        label={(p) => p.name}
        as="ol"
        className="divide-y divide-line"
        onReorder={(next) => {
          const before = items;
          setItems(next);
          start(async () => {
            const res = await safely(() => reorderProducts(categoryId, next.map((p) => p.id)));
            if (res?.error) {
              setItems(before);
              toast(res.error, { tone: "error" });
            } else {
              toast("New order saved. The shop shows it now.");
              router.refresh();
            }
          });
        }}
        render={(p, i) => (
          <SortableItem key={p.id} id={p.id} className="bg-white">
            {(handle) => (
              <div className="flex items-center gap-3 px-3 py-2">
                <DragHandle {...handle} label={`Move ${p.name}`} />
                <span className="tabular w-6 text-right text-sm text-muted">{i + 1}</span>
                <div className="relative size-10 shrink-0 overflow-hidden rounded bg-surface">
                  {p.image && <Image src={imgUrl(p.image, 80)} alt="" fill sizes="40px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{p.name}</p>
                  <p className="text-xs text-muted">{p.active ? "In the shop" : "Hidden"}</p>
                </div>
                <span className="tabular text-sm font-semibold">{formatXAF(p.price)}</span>
              </div>
            )}
          </SortableItem>
        )}
      />
    </Card>
  );
}
