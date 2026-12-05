import Link from "next/link";
import { Badge, btnSecondary, Card, EmptyRow, fmtDate, inputCls, orderStatusLabel, orderStatusTone, PageHeader, paymentLabel, td, TextLink, th } from "@/components/admin/ui";
import { formatXAF } from "@/lib/catalog";
import { listOrders } from "@/lib/server/admin-data";

export const metadata = { title: "Orders" };

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const rows = await listOrders(sp);
  const filtered = Boolean(sp.status || sp.q);

  return (
    <>
      <PageHeader title="Orders" description={filtered ? `${rows.length} matching order${rows.length === 1 ? "" : "s"}` : "Newest first"} />
      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Order number, name or phone" aria-label="Search orders" className={`${inputCls} max-w-xs`} />
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={`${inputCls} w-auto`}>
          <option value="">Any status</option>
          {Object.entries(orderStatusLabel).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button className={btnSecondary}>Filter</button>
        {filtered && (
          <Link href="/admin/orders" className="px-2 text-sm font-semibold text-blue hover:underline">
            Clear
          </Link>
        )}
      </form>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Order</th>
                <th className={th}>Customer</th>
                <th className={th}>Delivery</th>
                <th className={th}>Payment</th>
                <th className={th}>Status</th>
                <th className={`${th} text-right`}>Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 ? (
                <EmptyRow cols={6}>{filtered ? "No orders match these filters." : "No orders yet. They'll appear here as soon as checkout goes live."}</EmptyRow>
              ) : (
                rows.map((o) => (
                  <tr key={o.id} className="hover:bg-surface/60">
                    <td className={td}>
                      <TextLink href={`/admin/orders/${o.id}`}>{o.reference}</TextLink>
                      <p className="text-xs text-muted">{fmtDate(o.createdAt)}</p>
                    </td>
                    <td className={td}>
                      {o.customerName}
                      <p className="text-xs text-muted">{o.phone}</p>
                    </td>
                    <td className={td}>{o.region}</td>
                    <td className={td}>{paymentLabel[o.paymentMethod]}</td>
                    <td className={td}>
                      <Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge>
                    </td>
                    <td className={`${td} tabular text-right`}>
                      <span className="font-semibold">{formatXAF(o.total)}</span>
                      <p className="text-xs text-muted">
                        {o.items} item{o.items === 1 ? "" : "s"}
                      </p>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
