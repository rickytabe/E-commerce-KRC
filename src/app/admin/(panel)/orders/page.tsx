import { ClickableRow } from "@/components/admin/controls";
import { ListFilters } from "@/components/admin/list-filters";
import { Badge, Card, EmptyRow, fmtDate, orderStatusLabel, orderStatusTone, PageHeader, paymentLabel, td, TextLink, th } from "@/components/admin/ui";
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
      <ListFilters
        values={sp}
        search={{ placeholder: "Order number, name or phone", label: "Search orders" }}
        selects={[{ name: "status", label: "Status", options: [{ value: "", label: "Any status" }, { value: "to_ship", label: "To ship (paid or packed)" }, ...Object.entries(orderStatusLabel).map(([value, label]) => ({ value, label }))] }]}
      />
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
                  <ClickableRow key={o.id} href={`/admin/orders/${o.id}`}>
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
                    <td className={`${td} tabular whitespace-nowrap text-right`}>
                      <span className="font-semibold">{formatXAF(o.total)}</span>
                      <p className="text-xs text-muted">
                        {o.items} item{o.items === 1 ? "" : "s"}
                      </p>
                    </td>
                  </ClickableRow>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
