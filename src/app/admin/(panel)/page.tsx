import Link from "next/link";
import { AlertTriangle, Banknote, Package, ShoppingBag } from "lucide-react";
import { Badge, Card, EmptyRow, fmtDate, orderStatusLabel, orderStatusTone, PageHeader, td, TextLink, th } from "@/components/admin/ui";
import { formatXAF } from "@/lib/catalog";
import { getOverview, LOW_STOCK } from "@/lib/server/admin-data";

export const metadata = { title: "Overview" };

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [o, sp] = await Promise.all([getOverview(), searchParams]);
  const toShip = (o.orders.paid ?? 0) + (o.orders.packed ?? 0);

  const stats = [
    { label: "Sales, last 30 days", value: formatXAF(o.revenue.last30), sub: `${o.revenue.count30} paid order${o.revenue.count30 === 1 ? "" : "s"}`, icon: Banknote },
    { label: "Orders to ship", value: String(toShip), sub: `${o.orders.pending_payment ?? 0} awaiting payment`, icon: ShoppingBag, href: "/admin/orders?status=paid" },
    { label: "Products in the shop", value: String(o.products.active), sub: `${o.products.hidden} hidden`, icon: Package, href: "/admin/products" },
    {
      label: "Stock alerts",
      value: String(o.products.outOfStock + o.products.lowStock),
      sub: `${o.products.outOfStock} sold out · ${o.products.lowStock} low (≤${LOW_STOCK})`,
      icon: AlertTriangle,
      href: "/admin/products?status=low",
      warn: o.products.outOfStock + o.products.lowStock > 0,
    },
  ];

  return (
    <>
      {sp.error === "super-only" && (
        <p role="alert" className="mb-4 rounded-md bg-[#fff4e0] px-3 py-2 text-sm font-semibold text-ink">
          That page is for super admins only.
        </p>
      )}
      <PageHeader title="Overview" description={`Stock value at shop prices: ${formatXAF(o.products.stockValue)}`} />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, sub, icon: Icon, href, warn }) => {
          const body = (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink-2">{label}</span>
                <Icon className={`size-[18px] ${warn ? "text-amber" : "text-muted"}`} aria-hidden />
              </div>
              <p className="tabular mt-2 text-2xl font-bold tracking-tight">{value}</p>
              <p className="mt-0.5 text-xs text-muted">{sub}</p>
            </>
          );
          return href ? (
            <Link key={label} href={href} className="rounded-lg border border-line bg-white p-4 hover:border-ink/20">
              {body}
            </Link>
          ) : (
            <div key={label} className="rounded-lg border border-line bg-white p-4">
              {body}
            </div>
          );
        })}
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card title="Recent orders" actions={<TextLink href="/admin/orders">All orders</TextLink>}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px]">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Order</th>
                  <th className={th}>Customer</th>
                  <th className={th}>Status</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.recent.length === 0 ? (
                  <EmptyRow cols={4}>No orders yet. They'll appear here as soon as checkout goes live.</EmptyRow>
                ) : (
                  o.recent.map((r) => (
                    <tr key={r.id} className="hover:bg-surface/60">
                      <td className={td}>
                        <TextLink href={`/admin/orders/${r.id}`}>{r.reference}</TextLink>
                        <p className="text-xs text-muted">{fmtDate(r.createdAt)}</p>
                      </td>
                      <td className={td}>{r.customerName}</td>
                      <td className={td}>
                        <Badge tone={orderStatusTone[r.status]}>{orderStatusLabel[r.status]}</Badge>
                      </td>
                      <td className={`${td} tabular text-right font-semibold`}>{formatXAF(r.total)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Running low" actions={<TextLink href="/admin/products?status=low">See all</TextLink>}>
          <ul className="divide-y divide-line">
            {o.lowStock.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-muted">Every product has more than {LOW_STOCK} in stock.</li>
            ) : (
              o.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <Link href={`/admin/products/${p.id}`} className="truncate text-sm font-semibold hover:text-blue hover:underline">
                    {p.name}
                  </Link>
                  <Badge tone={p.stock === 0 ? "red" : "amber"}>{p.stock === 0 ? "Sold out" : `${p.stock} left`}</Badge>
                </li>
              ))
            )}
          </ul>
        </Card>
      </div>

      <Card title="Traffic" className="mt-5">
        <p className="px-4 py-4 text-sm text-ink-2">
          Page views, top products and searches come from Vercel Web Analytics. To show them here, add a Vercel access token
          (<code className="rounded bg-surface px-1">VERCEL_ANALYTICS_TOKEN</code>) to the project. Until then, see them in the{" "}
          <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer" className="font-semibold text-blue hover:underline">
            Vercel dashboard
          </a>{" "}
          under Analytics.
        </p>
      </Card>
    </>
  );
}
