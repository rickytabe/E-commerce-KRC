import type { Metadata } from "next";
import { Suspense } from "react";
import { Listing } from "@/components/store/listing";

export const metadata: Metadata = { title: "All products" };

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto min-h-[60vh] max-w-[1440px] px-4 py-4 lg:px-6" />}>
      <Listing />
    </Suspense>
  );
}
