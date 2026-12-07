import { notFound } from "next/navigation";
import { OrderStatusControl } from "@/components/admin/order-status";
import { Badge, Card, fmtDate, orderStatusLabel, orderStatusTone, PageHeader, paymentLabel, td, TextLink, th } from "@/components/admin/ui";
import { formatXAF } from "@/lib/catalog";
import { getAdmin } from "@/lib/server/admin-auth";
import { getOrder } from "@/lib/server/admin-data";
import { getOrderEvents } from "@/lib/server/orders";

export const metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [o, admin, events] = await Promise.all([getOrder(id), getAdmin(), getOrderEvents(id)]);
  if (!o) notFound();

  const rows: [string, React.ReactNode][] = [
    ["Name", o.customerName],
    ["Phone", <a key="p" href={`tel:${o.phone}`} className="font-semibold text-blue hover:underline">{o.phone}</a>],
    ["Email", o.email ?? "—"],
    ["Region", o.region],
    ["City", o.city],
    ["Address", o.address],
    ["Notes", o.notes ?? "—"],
  ];

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/orders">← Orders</TextLink>
      </p>
      <PageHeader title={`Order ${o.reference}`} description={`Placed ${fmtDate(o.createdAt)}`} actions={<Badge tone={orderStatusTone[o.status]}>{orderStatusLabel[o.status]}</Badge>} />
      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card title="Items">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px]">
              <thead className="border-b border-line">
                <tr>
                  <th className={th}>Product</th>
                  <th className={`${th} text-right`}>Unit price</th>
                  <th className={`${th} text-right`}>Qty</th>
                  <th className={`${th} text-right`}>Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td className={td}>
                      {i.productId ? <TextLink href={`/admin/products/${i.productId}`}>{i.name}</TextLink> : i.name}
                      {i.variant && <p className="text-xs text-muted">{i.variant}</p>}
                    </td>
                    <td className={`${td} tabular whitespace-nowrap text-right`}>{formatXAF(i.unitPrice)}</td>
                    <td className={`${td} tabular whitespace-nowrap text-right`}>{i.qty}</td>
                    <td className={`${td} tabular whitespace-nowrap text-right font-semibold`}>{formatXAF(i.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-line text-sm">
                <tr>
                  <td colSpan={3} className="px-4 pt-3 text-right text-ink-2">Subtotal</td>
                  <td className="tabular px-4 pt-3 text-right">{formatXAF(o.subtotal)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="px-4 pt-1 text-right text-ink-2">Delivery</td>
                  <td className="tabular px-4 pt-1 text-right">{formatXAF(o.deliveryFee)}</td>
                </tr>
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-right font-bold">Total</td>
                  <td className="tabular px-4 py-3 text-right text-base font-bold">{formatXAF(o.total)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Progress">
            <div className="space-y-4 p-4">
              <OrderStatusControl
                id={o.id}
                reference={o.reference}
                status={o.status}
                canRefund={admin?.level === "super"}
                createdAt={o.createdAt.toISOString()}
                paidAt={o.paidAt ? o.paidAt.toISOString() : null}
                updatedAt={o.updatedAt.toISOString()}
                events={events.map((e) => ({ ...e, createdAt: e.createdAt.toISOString() }))}
              />
              <dl className="space-y-1 border-t border-line pt-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-2">Payment</dt>
                  <dd className="font-semibold">{paymentLabel[o.paymentMethod]}</dd>
                </div>
                {o.paymentRef && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-2">Reference</dt>
                    <dd className="font-mono text-xs">{o.paymentRef}</dd>
                  </div>
                )}
                {o.paidAt && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-2">Paid</dt>
                    <dd>{fmtDate(o.paidAt)}</dd>
                  </div>
                )}
              </dl>
            </div>
          </Card>
          <Card title="Customer and delivery">
            <dl className="divide-y divide-line text-sm">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[88px_1fr] gap-3 px-4 py-2.5">
                  <dt className="text-ink-2">{k}</dt>
                  <dd className="min-w-0 break-words">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
