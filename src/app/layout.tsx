import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { SiteFooter } from "@/components/store/site-footer";
import { SiteHeader } from "@/components/store/site-header";
import { StoreProvider } from "@/components/store/store-context";
import "./globals.css";

const sans = Archivo({
  variable: "--font-ui",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: {
    default: "Kerosene Republic: electronics direct from China, delivered across Cameroon",
    template: "%s · Kerosene Republic",
  },
  description:
    "Phones, laptops, audio, gaming and accessories at direct-from-China prices. Pay with MTN MoMo, Orange Money or card. Delivered to every region of Cameroon.",
  icons: { icon: "/brand/krc-mark.png" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <StoreProvider>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </StoreProvider>
      </body>
    </html>
  );
}
