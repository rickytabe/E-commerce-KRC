import { RecentOrders, RunningLow, Sales, ToDo } from "@/components/admin/overview";
import { TrafficPanel } from "@/components/admin/traffic-panel";
import { getOverview, getProductNamesBySlug, LOW_STOCK, SHOP_TZ } from "@/lib/server/admin-data";
import { getTraffic } from "@/lib/server/traffic";

export const metadata = { title: "Overview" };

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("fr-FR")} ${n === 1 ? one : many}`;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [o, sp, traffic] = await Promise.all([getOverview(), searchParams, getTraffic()]);
  const productNames = traffic.status === "ok" ? await getProductNamesBySlug(traffic.data.products.map((p) => p.key)) : new Map();

  const now = new Date();
  const today = new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TZ, weekday: "long", day: "numeric", month: "long" }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TZ, hour: "2-digit", minute: "2-digit" }).format(now);

  const n = (s: string) => o.orders[s] ?? 0;
  const tasks = [
    { count: n("paid"), text: (c: number) => `${c === 1 ? "order is" : "orders are"} paid and waiting to be packed`, href: "/admin/orders?status=paid", tone: "blue" },
    { count: n("packed"), text: (c: number) => `packed ${c === 1 ? "order is" : "orders are"} ready to hand to delivery`, href: "/admin/orders?status=packed", tone: "blue" },
    { count: o.products.outOfStock, text: (c: number) => `${c === 1 ? "product is" : "products are"} sold out and can't be bought`, href: "/admin/products?status=low&sort=stock", tone: "red" },
    { count: o.products.lowStock, text: (c: number) => `${c === 1 ? "product has" : "products have"} ${LOW_STOCK} or fewer left`, href: "/admin/products?status=low&sort=stock", tone: "amber" },
    { count: n("pending_payment"), text: (c: number) => `${c === 1 ? "order is" : "orders are"} waiting for the customer to pay`, href: "/admin/orders?status=pending_payment", tone: "neutral" },
  ].filter((t) => t.count > 0);
  const urgent = n("paid") + n("packed");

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
          {today} · {urgent ? <span className="font-semibold text-ink">{plural(urgent, "order")} to ship</span> : "no orders to ship"} · <span className="text-muted">updated {time}</span>
        </p>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <ToDo tasks={tasks} />
        <Sales revenue={o.revenue} />
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <RecentOrders rows={o.recent} />
        <RunningLow rows={o.lowStock} stockValue={o.products.stockValue} active={o.products.active} hidden={o.products.hidden} />
      </div>

      <TrafficPanel result={traffic} productNames={productNames} />
    </>
  );
}
