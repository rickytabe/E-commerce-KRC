import { ProductForm } from "@/components/admin/product-form";
import { PageHeader, TextLink } from "@/components/admin/ui";
import { listCategories } from "@/lib/server/admin-data";
import { emptyProduct } from "../form-values";

export const metadata = { title: "Add product" };

export default async function NewProductPage() {
  const cats = await listCategories();
  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/products">← Products</TextLink>
      </p>
      <PageHeader title="Add product" />
      <ProductForm initial={emptyProduct} categories={cats} />
    </>
  );
}
