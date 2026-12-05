import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, TextLink } from "@/components/admin/ui";
import { getProductFormHints, listCategories } from "@/lib/server/admin-data";
import { emptyProduct } from "../form-values";

export const metadata = { title: "Add product" };

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [cats, hints, sp] = await Promise.all([listCategories(), getProductFormHints(), searchParams]);
  const categoryId = cats.some((c) => c.id === sp.category) ? sp.category! : "";
  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/products">← Products</TextLink>
      </p>
      <PageHeader title="Add product" description="Start with photos, a name and a price. You can fill in the rest now or later." />
      <ProductForm initial={{ ...emptyProduct, categoryId }} categories={cats} hints={hints} />
    </>
  );
}
