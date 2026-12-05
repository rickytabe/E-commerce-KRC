import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronRight } from "lucide-react";
import { formatXAF } from "@/lib/catalog";
import type { getOverview } from "@/lib/server/admin-data";
import { compact, niceTicks } from "./chart-utils";
import { Badge, Card, orderStatusLabel, orderStatusTone, TextLink } from "./ui";
import { DailyBars } from "./visitors-chart";

/* The Overview page's sections. Server components: no client JS beyond the chart. */

type O = Awaited<ReturnType<typeof getOverview>>;

const num = (n: number) => n.toLocaleString("fr-FR");
const plural = (n: number, one: string, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

/* ------------------------------------------------------------ money strip */

function Figure({ label, value, children, tone }: { label: string; value: string; children?: React.ReactNode; tone?: "red" }) {
  return (
    <div className="min-w-0 bg-white px-4 py-4 sm:px-5">
      <p className="text-sm text-ink-2">{label}</p>
      <p className={`mt-1 truncate text-2xl font-bold tracking-tight xl:text-[28px] ${tone === "red" ? "text-red" : "text-ink"}`}>{value}</p>
      <div className="mt-1 space-y-0.5 text-xs text-ink-2">{children}</div>
    </div>
  );
}

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return <p className="text-muted">{now ? "No paid orders in the 30 days before" : "No paid orders yet"}</p>;
  const c = Math.round(((now - before) / before) * 100);
  const up = c >= 0;
  return (
    <p className="flex flex-wrap items-center gap-x-1">
      <span className={`inline-flex items-center font-semibold ${up ? "text-green" : "text-red"}`}>
        {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
        {up ? "Up" : "Down"} {Math.abs(c)}%
      </span>
      <span>on the 30 days before</span>
    </p>
  );
}

/**
 * The business at a glance: money in, profit, orders and what the stock is
 * worth. One card split by hairlines, so it reads as one statement, not four tiles.
 */
export function MoneyStrip({ o }: { o: O }) {
  const r = o.revenue;
  const pr = o.profit;
  const s = o.products;
  const toShip = (o.orders.paid ?? 0) + (o.orders.packed ?? 0);
  const stockProfit = s.stockCostedValue - s.stockCost;

  return (
    <section aria-label="Business summary, last 30 days" className="grid min-w-0 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-2 xl:grid-cols-4">
      <Figure label="Money in · 30 days" value={formatXAF(r.last30)}>
        <Change now={r.last30} before={r.prev30} />
        <p className="text-muted">{r.delivery30 ? `Includes ${formatXAF(r.delivery30)} delivery fees` : "Paid orders, delivery fees included"}</p>
      </Figure>

      <Figure label="Profit · 30 days" value={formatXAF(pr.profit)} tone={pr.profit < 0 ? "red" : undefined}>
        {pr.costedSales ? (
          <p>
            <span className="font-semibold text-ink">{pct(pr.profit, pr.costedSales)}% margin</span> on {formatXAF(pr.costedSales)} of products sold
          </p>
        ) : (
          <p className="text-muted">Selling price minus cost price, once orders are paid</p>
        )}
        {pr.missing > 0 ? (
          <p className="font-semibold text-amber">{plural(pr.missing, "item")} sold without a cost price, not counted</p>
        ) : s.missingCost > 0 ? (
          <p>
            <Link href="/admin/products?status=no-cost" className="font-semibold text-blue hover:underline">
              Add cost prices
            </Link>{" "}
            <span className="text-muted">to {plural(s.missingCost, "product")}</span>
          </p>
        ) : null}
      </Figure>

      <Figure label="Paid orders · 30 days" value={num(r.count30)}>
        <p>{r.count30 ? `${formatXAF(Math.round(r.last30 / r.count30))} per order on average` : "No paid orders yet"}</p>
        <p>
          {toShip ? (
            <Link href="/admin/orders?status=to_ship" className="font-semibold text-blue hover:underline">
              {plural(toShip, "order")} to ship
            </Link>
          ) : (
            <span className="text-muted">Nothing waiting to ship</span>
          )}
        </p>
      </Figure>

      <Figure label="Stock on hand" value={formatXAF(s.stockValue)}>
        <p>
          {plural(s.units, "unit")} at selling prices
        </p>
        {s.stockCost ? (
          <p>
            Cost you {formatXAF(s.stockCost)} · <span className="font-semibold text-ink">{formatXAF(stockProfit)} profit</span> if it all sells
            {s.missingCost ? <span className="text-muted"> ({plural(s.missingCost, "product")} without a cost)</span> : null}
          </p>
        ) : (
          <p className="text-muted">Add cost prices to see what this stock cost you</p>
        )}
      </Figure>
    </section>
  );
}

/* ------------------------------------------------------------ sales chart */

export function SalesChart({ revenue: r }: { revenue: O["revenue"] }) {
  const max = Math.max(...r.days.map((d) => d.total));
  // With no sales yet, draw only the baseline: 0/1/2 ticks would suggest a scale that means nothing.
  const ticks = max ? niceTicks(max) : [0];
  const best = r.days.reduce((a, d) => (d.total > a.total ? d : a), r.days[0]);
  const activeDays = r.days.filter((d) => d.total > 0).length;
  const today = r.days[r.days.length - 1];

  return (
    <Card title="Money in per day · last 30 days" className="flex flex-col lg:col-span-2" actions={<span className="text-xs text-muted">All time: {formatXAF(r.total)} from {plural(r.orders, "paid order")}</span>}>
      <div className="relative flex flex-1 flex-col gap-3 p-4">
        <DailyBars
          label="Paid sales per day, last 30 days"
          unit="Sales"
          height="fill"
          ticks={ticks}
          tickLabels={ticks.map((t) => (t === 0 ? "0" : compact(t)))}
          bars={r.days.map((d) => ({ date: d.date, value: d.total, tip: d.orders ? `${formatXAF(d.total)} · ${plural(d.orders, "order")}` : "No sales" }))}
        />
        {max === 0 && (
          <p className="pointer-events-none absolute inset-x-4 top-1/3 text-center text-sm text-muted">No paid orders in the last 30 days yet. Each day&apos;s takings will show here.</p>
        )}
        <dl className="flex flex-wrap gap-x-8 gap-y-2 border-t border-line pt-3 text-sm">
          <div>
            <dt className="text-muted">Today</dt>
            <dd className="font-semibold">{formatXAF(today?.total ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-muted">Best day</dt>
            <dd className="font-semibold">{best && best.total ? `${formatXAF(best.total)}` : "–"}</dd>
          </div>
          <div>
            <dt className="text-muted">Days with a sale</dt>
            <dd className="font-semibold">
              {activeDays} of {r.days.length}
            </dd>
          </div>
        </dl>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------ needs attention */

const dot = { blue: "bg-blue", red: "bg-red", amber: "bg-amber", neutral: "bg-muted" } as Record<string, string>;
export type Task = { count: number; text: string; href: string; tone: "blue" | "red" | "amber" | "neutral" };

/** What needs someone today, most urgent first, then the products closest to running out. */
export function NeedsAttention({ tasks, low }: { tasks: Task[]; low: O["lowStock"] }) {
  return (
    <Card title="Needs attention" className="flex flex-col">
      {tasks.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-5">
          <CheckCircle2 className="size-6 shrink-0 text-green" aria-hidden />
          <div>
            <p className="font-semibold">Nothing needs you right now</p>
            <p className="text-sm text-ink-2">No orders waiting and every product is in stock.</p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((t) => (
            <li key={t.text}>
              <Link href={t.href} className="group flex items-center gap-3 px-4 py-3 hover:bg-surface/60 focus-visible:bg-surface/60">
                <span className={`size-2 shrink-0 rounded-full ${dot[t.tone]}`} aria-hidden />
                <span className="min-w-0 flex-1 text-sm text-ink-2">
                  <span className="text-base font-bold text-ink">{num(t.count)}</span> {t.text}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {low.length > 0 && (
        <div className="mt-auto border-t border-line">
          <div className="flex items-center justify-between px-4 pb-1 pt-3">
            <h3 className="text-xs font-semibold text-muted">Lowest stock</h3>
            <span className="text-sm">
              <TextLink href="/admin/products?status=low&sort=stock">See all</TextLink>
            </span>
          </div>
          <ul className="pb-2">
            {low.slice(0, 5).map((p) => (
              <li key={p.id}>
                <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-1.5 hover:bg-surface/60" title={p.name}>
                  <span className="min-w-0 truncate text-sm">{p.name}</span>
                  <span className="shrink-0 whitespace-nowrap">
                    <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</Badge>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ orders */

const pipeline = [
  { status: "pending_payment", label: "Awaiting payment" },
  { status: "paid", label: "To pack" },
  { status: "packed", label: "Packed" },
  { status: "shipped", label: "On the way" },
  { status: "delivered", label: "Delivered" },
  { status: "cancelled", label: "Cancelled" },
];

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - new Date(d).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
};

/** Where every order stands, then the latest ones as stacked rows (nothing hides off a phone). */
export function Orders({ counts, rows }: { counts: Record<string, number>; rows: O["recent"] }) {
  return (
    <Card title="Orders" className="flex flex-col lg:col-span-2" actions={<TextLink href="/admin/orders">All orders</TextLink>}>
      <ul className="grid grid-cols-3 border-b border-line sm:grid-cols-6">
        {pipeline.map((p, i) => {
          const n = (counts[p.status] ?? 0) + (p.status === "cancelled" ? (counts.refunded ?? 0) : 0);
          const urgent = n > 0 && (p.status === "paid" || p.status === "packed");
          return (
            <li key={p.status} className={`border-line ${i % 3 ? "border-l" : ""} ${i >= 3 ? "border-t sm:border-t-0" : ""} sm:border-l sm:first:border-l-0`}>
              <Link href={`/admin/orders?status=${p.status}`} className="block px-3 py-3 hover:bg-surface/60 focus-visible:bg-surface/60 sm:px-4">
                <span className={`block text-xl font-bold ${urgent ? "text-blue" : n ? "text-ink" : "text-muted"}`}>{num(n)}</span>
                <span className="block truncate text-xs text-ink-2">{p.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 ? (
        <p className="flex flex-1 items-center px-4 py-6 text-sm text-ink-2">No orders yet. Each new order will appear here with its status, so you can see what to pack next.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.slice(0, 6).map((r) => (
            <li key={r.id}>
              <Link
                href={`/admin/orders/${r.id}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 px-4 py-2.5 hover:bg-surface/60 focus-visible:bg-surface/60 sm:grid-cols-[minmax(0,1fr)_auto_auto]"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{r.customerName}</span>
                  <span className="block text-xs text-muted">
                    {r.reference} · {ago(r.createdAt)}
                  </span>
                </span>
                <span className="whitespace-nowrap text-right text-sm font-semibold sm:order-last">{formatXAF(r.total)}</span>
                <span className="col-span-2 sm:col-span-1">
                  <Badge tone={orderStatusTone[r.status]}>{orderStatusLabel[r.status]}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ best sellers */

export function BestSellers({ rows, units }: { rows: O["topSellers"]; units: number }) {
  const max = Math.max(1, ...rows.map((r) => r.revenue));
  return (
    <Card title="Best sellers · 30 days" className="flex flex-col" actions={units > 0 && <span className="text-xs text-muted">{plural(units, "item")} sold</span>}>
      {rows.length === 0 ? (
        <p className="flex flex-1 items-center px-4 py-6 text-sm text-ink-2">The products that bring in the most money will be ranked here once orders are paid.</p>
      ) : (
        <ol className="space-y-3 p-4">
          {rows.map((r) => (
            <li key={r.id ?? r.name} className="text-sm">
              <span className="flex items-baseline justify-between gap-3">
                {r.id ? (
                  <Link href={`/admin/products/${r.id}`} className="truncate font-semibold hover:text-blue hover:underline">
                    {r.name}
                  </Link>
                ) : (
                  <span className="truncate font-semibold">{r.name}</span>
                )}
                <span className="shrink-0 whitespace-nowrap font-semibold">{formatXAF(r.revenue)}</span>
              </span>
              <span className="mt-1 flex items-center gap-3">
                <span className="block h-1.5 flex-1 rounded-full bg-surface" aria-hidden>
                  <span className="block h-1.5 rounded-full bg-green" style={{ width: `${(r.revenue / max) * 100}%` }} />
                </span>
                <span className="shrink-0 text-xs text-ink-2">{plural(r.qty, "sold", "sold")}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

