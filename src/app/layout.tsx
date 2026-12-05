import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { CatalogProvider } from "@/components/store/catalog-context";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { StoreProvider } from "@/components/store/store-context";
import { getCatalog } from "@/lib/server/catalog";
import "./globals.css";

const sans = Archivo({
  variable: "--font-ui",
  subsets: ["latin", "latin-ext"],
});

/** Absolute origin for share images and canonical links. Set NEXT_PUBLIC_SITE_URL once KRC has its own domain. */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Kerosene Republic: electronics direct from China, delivered across Cameroon",
    template: "%s · Kerosene Republic",
  },
  description:
    "Phones, laptops, audio, gaming and accessories at direct-from-China prices. Pay with MTN MoMo, Orange Money or card. Delivered to every region of Cameroon.",
  openGraph: { siteName: "Kerosene Republic", type: "website", locale: "en_CM" },
  twitter: { card: "summary_large_image" },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const catalog = await getCatalog();
  return (
    <html lang="en" className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <CatalogProvider catalog={catalog}>
        <StoreProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </StoreProvider>
        </CatalogProvider>
        <Analytics />
      </body>
    </html>
  );
}
