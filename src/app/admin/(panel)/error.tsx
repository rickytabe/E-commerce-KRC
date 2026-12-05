"use client";

import { useEffect, useState, useTransition } from "react";
import { RefreshCw, WifiOff } from "lucide-react";
import { btnPrimary } from "@/components/admin/ui";

/**
 * Shown inside the admin layout (menu stays usable) when a page fails to load,
 * almost always the database connection dropping on a weak network.
 */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const [pending, start] = useTransition();
  const [online, setOnline] = useState(true);
  const digest = error instanceof Error ? (error as Error & { digest?: string }).digest : undefined;

  useEffect(() => {
    console.error(error);
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [error]);

  return (
    <div role="alert" className="mx-auto max-w-lg rounded-lg border border-line bg-white px-6 py-10 text-center">
      <WifiOff className="mx-auto size-10 text-muted" aria-hidden />
      <h1 className="mt-4 text-xl font-bold">Couldn&apos;t load this page</h1>
      <p className="mt-2 text-ink-2">
        {online
          ? "The connection to the shop's database dropped. This usually fixes itself in a few seconds."
          : "You're offline. Check your internet connection, then try again."}
      </p>
      <button type="button" onClick={() => start(() => retry())} disabled={pending} className={`${btnPrimary} mt-6 inline-flex items-center gap-2`}>
        <RefreshCw className={`size-4 ${pending ? "animate-spin" : ""}`} aria-hidden />
        {pending ? "Trying again…" : "Try again"}
      </button>
      {digest && <p className="mt-4 text-xs text-muted">Error code for support: {digest}</p>}
    </div>
  );
}
