import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · KRC Admin" },
  robots: { index: false, follow: false },
};

/** The admin header is white, so the phone status bar should be too. */
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-full flex-1 bg-surface">{children}</div>;
}
