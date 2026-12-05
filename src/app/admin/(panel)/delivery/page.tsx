import { RegionsEditor } from "@/components/admin/region-editor";
import { PageHeader } from "@/components/admin/ui";
import { requireSuperPage } from "@/lib/server/admin-auth";
import { listRegions } from "@/lib/server/admin-data";

export const metadata = { title: "Delivery" };

export default async function DeliveryPage() {
  await requireSuperPage();
  const regions = await listRegions();
  return (
    <>
      <PageHeader title="Delivery" description="Fees and delivery times per region, as customers see them at checkout. Change what you need, then save once." />
      <RegionsEditor regions={regions.map((r) => ({ name: r.name, city: r.city, days: r.days, fee: r.fee }))} />
    </>
  );
}
