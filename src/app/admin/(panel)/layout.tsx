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
      <AdminNav admin={admin} />
      <main className="min-w-0 px-4 py-5 lg:px-8 lg:py-7">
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
