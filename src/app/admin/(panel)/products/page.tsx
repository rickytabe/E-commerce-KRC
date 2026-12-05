import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ProductRowActions } from "@/components/admin/product-row-actions";
import { Badge, btnPrimary, btnSecondary, Card, EmptyRow, inputCls, PageHeader, td, th } from "@/components/admin/ui";
import { formatXAF, imgUrl } from "@/lib/catalog";
import { listAdminProducts, listCategories } from "@/lib/server/admin-data";

export const metadata = { title: "Products" };

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [rows, cats] = await Promise.all([listAdminProducts({ q: sp.q, category: sp.category, status: sp.status }), listCategories()]);
  const catName = new Map(cats.map((c) => [c.id, c.name]));
  const filtered = Boolean(sp.q || sp.category || sp.status);

  return (
    <>
      <PageHeader
        title="Products"
        description={`${rows.length} product${rows.length === 1 ? "" : "s"}${filtered ? " match these filters" : ""}`}
        actions={
          <Link href="/admin/products/new" className={btnPrimary}>
            <Plus className="size-4" aria-hidden /> Add product
          </Link>
        }
      />
      {sp.deleted && <p className="mb-4 rounded-md bg-green-tint px-3 py-2 text-sm font-semibold text-green" role="status">Product deleted.</p>}

      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        <input name="q" defaultValue={sp.q} placeholder="Search name, brand or web address" aria-label="Search products" className={`${inputCls} max-w-xs`} />
        <select name="category" defaultValue={sp.category ?? ""} aria-label="Category" className={`${inputCls} w-auto`}>
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} aria-label="Status" className={`${inputCls} w-auto`}>
          <option value="">Any status</option>
          <option value="active">In the shop</option>
          <option value="hidden">Hidden</option>
          <option value="low">Low or sold out</option>
        </select>
        <button className={btnSecondary}>Filter</button>
        {filtered && (
          <Link href="/admin/products" className="px-2 text-sm font-semibold text-blue hover:underline">
            Clear
          </Link>
        )}
      </form>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line">
              <tr>
                <th className={th}>Product</th>
                <th className={th}>Category</th>
                <th className={`${th} text-right`}>Price</th>
                <th className={th}>Stock</th>
                <th className={th}>Status</th>
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 ? (
                <EmptyRow cols={6}>{filtered ? "No products match. Try clearing the filters." : "No products yet. Add your first one."}</EmptyRow>
              ) : (
                rows.map((p) => (
                  <tr key={p.id} className={`hover:bg-surface/60 ${p.active ? "" : "text-muted"}`}>
                    <td className={td}>
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded bg-surface">
                          {p.image && <Image src={imgUrl(p.image, 88)} alt="" fill sizes="44px" className="object-cover" />}
                        </div>
                        <div className="min-w-0">
                          <Link href={`/admin/products/${p.id}`} className="line-clamp-1 font-semibold text-ink hover:text-blue hover:underline">
                            {p.name}
                          </Link>
                          <p className="text-xs text-muted">
                            {p.brand} · {p.condition === "refurbished" ? "Refurbished" : "New"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className={td}>{catName.get(p.categoryId) ?? p.categoryId}</td>
                    <td className={`${td} tabular text-right`}>
                      <span className="font-semibold">{formatXAF(p.price)}</span>
                      {p.was && <p className="text-xs text-muted line-through">{formatXAF(p.was)}</p>}
                    </td>
                    <td className={td}>
                      <ProductRowActions.Stock id={p.id} stock={p.stock} />
                    </td>
                    <td className={td}>{p.active ? <Badge tone="green">In the shop</Badge> : <Badge>Hidden</Badge>}</td>
                    <td className={`${td} text-right`}>
                      <ProductRowActions.Toggle id={p.id} active={p.active} slug={p.slug} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
