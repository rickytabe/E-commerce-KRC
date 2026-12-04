import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/store/product-detail";
import { getProduct, products } from "@/lib/demo-catalog";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProduct(slug);
  return p ? { title: p.name, description: p.description } : {};
}

/* params are per-URL data: read them behind Suspense so the shared App Shell stays instant. */
export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <Product params={params} />
    </Suspense>
  );
}

async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  return <ProductDetail product={product} />;
}

function ProductSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 py-4 lg:px-6" aria-busy="true">
      <div className="mb-3 h-4 w-64 rounded bg-line" />
      <div className="grid gap-6 rounded-lg border border-line bg-white p-6 lg:grid-cols-2">
        <div className="aspect-square animate-pulse rounded-lg bg-surface" />
        <div className="space-y-3">
          <div className="h-4 w-20 rounded bg-line" />
          <div className="h-7 w-3/4 rounded bg-line" />
          <div className="h-9 w-40 rounded bg-line" />
        </div>
      </div>
    </div>
  );
}
