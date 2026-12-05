import { BestSellers, MoneyStrip, NeedsAttention, Orders, SalesChart, type Task } from "@/components/admin/overview";
import { TrafficPanel } from "@/components/admin/traffic-panel";
import { getOverview, getProductNamesBySlug, LOW_STOCK, SHOP_TZ } from "@/lib/server/admin-data";
import { getTraffic } from "@/lib/server/traffic";

export const metadata = { title: "Overview" };

const many = (c: number, one: string, more: string) => (c === 1 ? one : more);

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [o, sp, traffic] = await Promise.all([getOverview(), searchParams, getTraffic()]);
  const productNames = traffic.status === "ok" ? await getProductNamesBySlug(traffic.data.products.map((p) => p.key)) : new Map();

  const now = new Date();
  const today = new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TZ, weekday: "long", day: "numeric", month: "long" }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TZ, hour: "2-digit", minute: "2-digit" }).format(now);

  const n = (s: string) => o.orders[s] ?? 0;
  const tasks = (
    [
      { count: n("paid"), text: many(n("paid"), "order is paid and waiting to be packed", "orders are paid and waiting to be packed"), href: "/admin/orders?status=paid", tone: "blue" },
      { count: n("packed"), text: many(n("packed"), "packed order is ready to hand to delivery", "packed orders are ready to hand to delivery"), href: "/admin/orders?status=packed", tone: "blue" },
      { count: o.products.outOfStock, text: many(o.products.outOfStock, "product is sold out and can't be bought", "products are sold out and can't be bought"), href: "/admin/products?status=low&sort=stock", tone: "red" },
      { count: o.products.lowStock, text: `${many(o.products.lowStock, "product has", "products have")} ${LOW_STOCK} or fewer left`, href: "/admin/products?status=low&sort=stock", tone: "amber" },
      { count: n("pending_payment"), text: many(n("pending_payment"), "order is waiting for the customer to pay", "orders are waiting for the customer to pay"), href: "/admin/orders?status=pending_payment", tone: "neutral" },
    ] satisfies Task[]
  ).filter((t) => t.count > 0);

  return (
    <>
      {sp.error === "super-only" && (
        <p role="alert" className="mb-4 rounded-md bg-amber-tint px-3 py-2 text-sm font-semibold text-ink">
          That page is for super admins only.
        </p>
      )}

      <div className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight">Overview</h1>
        <p className="mt-1 text-sm text-ink-2">
          {today} · <span className="text-muted">updated {time}</span>
        </p>
      </div>

      <MoneyStrip o={o} />

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <SalesChart revenue={o.revenue} />
        <NeedsAttention tasks={tasks} low={o.lowStock} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Orders counts={o.orders} rows={o.recent} />
        <BestSellers rows={o.topSellers} units={o.profit.units} />
      </div>

      <TrafficPanel result={traffic} productNames={productNames} />
    </>
  );
}
