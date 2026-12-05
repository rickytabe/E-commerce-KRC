import { CategoriesManager } from "@/components/admin/category-editor";
import { PageHeader } from "@/components/admin/ui";
import { getAdmin } from "@/lib/server/admin-auth";
import { listCategories } from "@/lib/server/admin-data";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [cats, admin] = await Promise.all([listCategories(), getAdmin()]);
  return (
    <>
      <PageHeader title="Categories" description={`${cats.length} categor${cats.length === 1 ? "y" : "ies"}, shown on the homepage and in the shop menu.`} />
      <CategoriesManager cats={cats} canDelete={admin?.level === "super"} />
    </>
  );
}
