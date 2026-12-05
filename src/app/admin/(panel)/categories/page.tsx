import { CategoryEditor } from "@/components/admin/category-editor";
import { Card, PageHeader } from "@/components/admin/ui";
import { getAdmin } from "@/lib/server/admin-auth";
import { listCategories } from "@/lib/server/admin-data";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [cats, admin] = await Promise.all([listCategories(), getAdmin()]);
  const canDelete = admin?.level === "super";
  const nextPosition = cats.length ? Math.max(...cats.map((c) => c.position)) + 1 : 0;
  return (
    <>
      <PageHeader title="Categories" description="Shown on the homepage and in the shop menu, lowest order number first." />
      <div className="space-y-5">
        <Card title={`${cats.length} categor${cats.length === 1 ? "y" : "ies"}`}>
          <div className="divide-y divide-line">
            {cats.map((c) => (
              <CategoryEditor key={`${c.id}-${c.name}-${c.image}-${c.position}`} cat={c} canDelete={canDelete} />
            ))}
          </div>
        </Card>
        <Card title="Add a category">
          <CategoryEditor nextPosition={nextPosition} />
        </Card>
      </div>
    </>
  );
}
