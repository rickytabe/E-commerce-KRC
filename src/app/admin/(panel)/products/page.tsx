import Link from "next/link";
import { Plus } from "lucide-react";
import { FlashToast } from "@/components/admin/feedback";
import { ListFilters } from "@/components/admin/list-filters";
import { ProductsTable } from "@/components/admin/products-table";
import { btnPrimary, PageHeader } from "@/components/admin/ui";
import { listAdminProducts, listBrands, listCategories } from "@/lib/server/admin-data";

export const metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [rows, cats, brands] = await Promise.all([
    listAdminProducts({ q: sp.q, category: sp.category, status: sp.status, brand: sp.brand, sort: sp.sort }),
    listCategories(),
    listBrands(),
  ]);
  const catNames = Object.fromEntries(cats.map((c) => [c.id, c.name]));
  const filtered = Boolean(sp.q || sp.category || sp.status || sp.brand);
  const cat = cats.find((c) => c.id === sp.category);
  const reorder = cat && !sp.q && !sp.status && !sp.brand && (!sp.sort || sp.sort === "shop") ? { categoryId: cat.id, categoryName: cat.name } : null;

  return (
    <>
      {sp.deleted && <FlashToast param="deleted" text="Product deleted." />}
      <PageHeader
        title="Products"
        description={`${rows.length} product${rows.length === 1 ? "" : "s"}${filtered ? " match" : ""}`}
        actions={
          <Link href={cat ? `/admin/products/new?category=${cat.id}` : "/admin/products/new"} className={btnPrimary}>
            <Plus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />

      <ListFilters
        values={sp}
        search={{ placeholder: "Search by name or brand", label: "Search products" }}
        selects={[
          { name: "category", label: "Category", options: [{ value: "", label: "All categories" }, ...cats.map((c) => ({ value: c.id, label: c.name }))] },
          { name: "brand", label: "Brand", options: [{ value: "", label: "All brands" }, ...[...brands].sort().map((b) => ({ value: b, label: b }))] },
          {
            name: "status",
            label: "Status",
            options: [
              { value: "", label: "Any status" },
              { value: "active", label: "In the shop" },
              { value: "hidden", label: "Hidden" },
              { value: "low", label: "Low or sold out" },
              { value: "no-cost", label: "No cost price" },
            ],
          },
          {
            name: "sort",
            label: "Sort by",
            options: [
              { value: "", label: "Sort: shop order" },
              { value: "name", label: "Sort: name A–Z" },
              { value: "price-asc", label: "Sort: selling price, low to high" },
              { value: "price-desc", label: "Sort: selling price, high to low" },
              { value: "margin", label: "Sort: profit margin, lowest first" },
              { value: "stock", label: "Sort: stock, lowest first" },
              { value: "newest", label: "Sort: newest first" },
            ],
          },
        ]}
      />

      <ProductsTable
        rows={rows}
        catNames={catNames}
        reorder={reorder}
        empty={filtered ? "No products match. Try another search or clear the filters." : "No products yet. Add your first one."}
      />
    </>
  );
}
