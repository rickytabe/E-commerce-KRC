import { Suspense } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { AdminFeedback } from "@/components/admin/feedback";
import { requireAdminPage } from "@/lib/server/admin-auth";

/** Every page in here requires an admin; the session check needs request cookies, so it streams behind Suspense. */
export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: React.ReactNode }) {
  const admin = await requireAdminPage();
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[232px_1fr]">
      <a href="#content" className="sr-only z-50 rounded-md bg-white px-3 py-2 text-sm font-semibold text-ink shadow focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <AdminNav admin={admin} />
      <main id="content" tabIndex={-1} className="min-w-0 outline-none px-4 py-5 lg:px-8 lg:py-7">
        <AdminFeedback>{children}</AdminFeedback>
      </main>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="lg:grid lg:min-h-screen lg:grid-cols-[232px_1fr]" aria-busy="true">
      <div className="hidden border-r border-line bg-white lg:block" />
      <div className="space-y-4 px-4 py-5 lg:px-8 lg:py-7">
        <div className="h-8 w-48 rounded bg-line" />
        <div className="h-40 rounded-lg bg-white" />
      </div>
    </div>
  );
}
