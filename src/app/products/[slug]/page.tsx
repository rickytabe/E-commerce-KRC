import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetail } from "@/components/store/product-detail";
import { formatXAF } from "@/lib/catalog";
import { getCatalog, getProductBySlug } from "@/lib/server/catalog";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  // The share image comes from ./opengraph-image.tsx (the product's main photo).
  const shareTitle = `${p.name} · ${formatXAF(p.price)}`;
  return {
    title: p.name,
    description: p.description,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: {
      title: shareTitle,
      description: p.description,
      url: `/products/${p.slug}`,
      siteName: "Kerosene Republic",
      type: "website",
      locale: "en_CM",
    },
    twitter: { card: "summary_large_image", title: shareTitle, description: p.description },
  };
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
  const product = await getProductBySlug(slug);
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
