import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, CheckCircle2, ChevronRight } from "lucide-react";
import { formatXAF } from "@/lib/catalog";
import { type getOverview, LOW_STOCK } from "@/lib/server/admin-data";
import { compact, niceTicks } from "./chart-utils";
import { Badge, Card, orderStatusLabel, orderStatusTone, TextLink } from "./ui";
import { DailyBars } from "./visitors-chart";

/* The Overview page's sections. Server components: no client JS beyond the chart. */

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("fr-FR")} ${n === 1 ? one : many}`;

const dot = { blue: "bg-blue", red: "bg-red", amber: "bg-amber", neutral: "bg-muted" } as Record<string, string>;

/** What needs someone today, most urgent first. Only things that need doing are listed. */
export function ToDo({ tasks }: { tasks: { count: number; text: (c: number) => string; href: string; tone: string }[] }) {
  return (
    <Card title="Needs attention">
      {tasks.length === 0 ? (
        <div className="flex items-center gap-3 px-4 py-6">
          <CheckCircle2 className="size-6 shrink-0 text-green" aria-hidden />
          <div>
            <p className="font-semibold">Nothing needs you right now</p>
            <p className="text-sm text-ink-2">No orders waiting and every product is in stock.</p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {tasks.map((t) => (
            <li key={t.href + t.tone}>
              <Link href={t.href} className="group flex items-center gap-3 px-4 py-3 hover:bg-surface/60 focus-visible:bg-surface/60">
                <span className={`size-2 shrink-0 rounded-full ${dot[t.tone]}`} aria-hidden />
                <span className="min-w-0 flex-1 text-sm text-ink-2">
                  <span className="text-base font-bold text-ink">{t.count.toLocaleString("fr-FR")}</span> {t.text(t.count)}
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

type Revenue = Awaited<ReturnType<typeof getOverview>>["revenue"];

export function Sales({ revenue: r }: { revenue: Revenue }) {
  const todayRow = r.days[r.days.length - 1];
  const ticks = niceTicks(Math.max(...r.days.map((d) => d.total)));
  const change = r.prev30 > 0 ? Math.round(((r.last30 - r.prev30) / r.prev30) * 100) : null;

  return (
    <Card title="Sales · last 30 days" actions={<TextLink href="/admin/orders?status=to_ship">Orders to ship</TextLink>}>
      {r.total === 0 ? (
        <div className="px-4 py-6">
          <p className="text-lg font-bold">No sales yet</p>
          <p className="mt-1 max-w-prose text-sm text-ink-2">Paid orders will show here, day by day, once customers can check out. Meanwhile, make sure every product has photos, a price and stock.</p>
        </div>
      ) : (
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <div>
              <p className="text-3xl font-bold tracking-tight sm:text-4xl">{formatXAF(r.last30)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
                {change === null ? (
                  <span>No sales in the 30 days before</span>
                ) : (
                  <span className={`inline-flex items-center gap-0.5 font-semibold ${change >= 0 ? "text-green" : "text-red"}`}>
                    {change >= 0 ? <ArrowUpRight className="size-4" aria-hidden /> : <ArrowDownRight className="size-4" aria-hidden />}
                    {change >= 0 ? "Up" : "Down"} {Math.abs(change)}%
                  </span>
                )}
                {change !== null && <span>on the 30 days before ({formatXAF(r.prev30)})</span>}
              </p>
            </div>
            <dl className="flex gap-8 text-sm">
              <div>
                <dt className="text-muted">Paid orders</dt>
                <dd className="font-semibold">{r.count30.toLocaleString("fr-FR")}</dd>
              </div>
              <div>
                <dt className="text-muted">Average order</dt>
                <dd className="font-semibold">{r.count30 ? formatXAF(Math.round(r.last30 / r.count30)) : "–"}</dd>
              </div>
              <div>
                <dt className="text-muted">Today</dt>
                <dd className="font-semibold">{formatXAF(todayRow?.total ?? 0)}</dd>
              </div>
            </dl>
          </div>
          <DailyBars
            label="Paid sales per day, last 30 days"
            unit="Sales"
            ticks={ticks}
            tickLabels={ticks.map((t) => (t === 0 ? "0" : compact(t)))}
            bars={r.days.map((d) => ({ date: d.date, value: d.total, tip: d.orders ? `${formatXAF(d.total)} · ${plural(d.orders, "order")}` : "No sales" }))}
          />
        </div>
      )}
    </Card>
  );
}

type Recent = Awaited<ReturnType<typeof getOverview>>["recent"];

const ago = (d: Date) => {
  const mins = Math.round((Date.now() - new Date(d).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
};

/** Stacked rows rather than a table, so nothing hides off the side of a phone. */
export function RecentOrders({ rows }: { rows: Recent }) {
  return (
    <Card title="Latest orders" actions={rows.length > 0 && <TextLink href="/admin/orders">All orders</TextLink>}>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-ink-2">No orders yet. Each new order will appear here with its status, so you can see what to pack next.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/orders/${r.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-0.5 px-4 py-2.5 hover:bg-surface/60 focus-visible:bg-surface/60 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{r.customerName}</span>
                  <span className="block text-xs text-muted">
                    {r.reference} · {ago(r.createdAt)}
                  </span>
                </span>
                <span className="text-right text-sm font-semibold whitespace-nowrap sm:order-last">{formatXAF(r.total)}</span>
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

type Low = Awaited<ReturnType<typeof getOverview>>["lowStock"];

export function RunningLow({ rows, stockValue, active, hidden }: { rows: Low; stockValue: number; active: number; hidden: number }) {
  return (
    <Card title="Running low" actions={rows.length > 0 && <TextLink href="/admin/products?status=low&sort=stock">See all</TextLink>}>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-ink-2">Every product in the shop has more than {LOW_STOCK} left.</p>
      ) : (
        <ul className="divide-y divide-line">
          {rows.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/products/${p.id}`} className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-surface/60 focus-visible:bg-surface/60" title={p.name}>
                <span className="min-w-0 truncate text-sm font-semibold">{p.name}</span>
                <span className="shrink-0 whitespace-nowrap">
                  <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</Badge>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
        {plural(active, "product")} in the shop{hidden ? `, ${hidden} hidden` : ""} · stock worth {formatXAF(stockValue)} at selling prices
      </p>
    </Card>
  );
}
