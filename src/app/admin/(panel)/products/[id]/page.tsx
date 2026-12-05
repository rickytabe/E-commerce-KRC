import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { DeleteProduct } from "@/components/admin/delete-product";
import { ProductForm } from "@/components/admin/product-form";
import {
  Badge,
  btnSecondary,
  Card,
  PageHeader,
  TextLink,
} from "@/components/admin/ui";
import { getAdmin } from "@/lib/server/admin-auth";
import { getAdminProduct, listCategories } from "@/lib/server/admin-data";
import { toFormValues } from "../form-values";

export const metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [p, cats, admin] = await Promise.all([
    getAdminProduct(decodeURIComponent(id)),
    listCategories(),
    getAdmin(),
  ]);
  if (!p) notFound();

  return (
    <>
      <p className="mb-2 text-sm">
        <TextLink href="/admin/products">← Products</TextLink>
      </p>
      <PageHeader
        title={p.name}
        description={p.active ? undefined : "Hidden from the shop"}
        actions={
          p.active && (
            <Link
              href={`/products/${p.slug}`}
              target="_blank"
              className={btnSecondary}
            >
              <ExternalLink className="size-4" aria-hidden /> View in shop
            </Link>
          )
        }
      />
      {sp.saved && (
        <p
          className="mb-4 flex items-center gap-2 rounded-md bg-green-tint px-3 py-2 text-sm font-semibold text-green"
          role="status"
        >
          Saved.{" "}
          {p.active ? (
            "The shop shows the change now."
          ) : (
            <Badge>Hidden from the shop</Badge>
          )}
        </p>
      )}
      <ProductForm
        key={p.updatedAt.toISOString()}
        initial={toFormValues(p)}
        categories={cats}
      />
      {admin?.level === "super" && (
        <Card title="Danger zone" className="mt-8">
          <div className="p-4">
            <DeleteProduct id={p.id} name={p.name} orderCount={p.orderCount} />
          </div>
        </Card>
      )}
    </>
  );
}
