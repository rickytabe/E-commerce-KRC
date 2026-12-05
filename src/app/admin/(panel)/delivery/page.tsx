import { RegionEditor } from "@/components/admin/region-editor";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireSuperPage } from "@/lib/server/admin-auth";
import { listRegions } from "@/lib/server/admin-data";

export const metadata = { title: "Delivery" };

export default async function DeliveryPage() {
  await requireSuperPage();
  const regions = await listRegions();
  return (
    <>
      <PageHeader title="Delivery" description="Fees and delivery times per region, as shown to customers at checkout. Changes go live straight away." />
      <Card title={`${regions.length} regions`}>
        <div className="divide-y divide-line">
          {regions.map((r) => (
            <RegionEditor key={`${r.name}-${r.city}-${r.days}-${r.fee}`} region={r} />
          ))}
        </div>
      </Card>
    </>
  );
}
