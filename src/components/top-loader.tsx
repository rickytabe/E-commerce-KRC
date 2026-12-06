"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Thin progress bar at the top of the window while a page is loading, so a
 * click never feels like nothing happened.
 *
 * Starts on: clicks on internal links, GET form submits (search), back/forward,
 * and startTopLoader() for navigations made in code (router.push).
 * Finishes when the URL actually changes. Only appears if loading takes over
 * 120 ms, so instant (prefetched) pages don't flash.
 */

const START = "krc:nav-start";
const DONE = "krc:nav-done";

/** Call right before router.push/replace so the bar shows for code-driven navigations too. */
export function startTopLoader(href?: string) {
  if (href && sameUrl(href)) return;
  window.dispatchEvent(new Event(START));
}

/** For flows that end without a URL change (e.g. an error was shown instead). */
export function stopTopLoader() {
  window.dispatchEvent(new Event(DONE));
}

function sameUrl(href: string) {
  try {
    const next = new URL(href, location.href);
    return next.origin === location.origin && next.pathname === location.pathname && next.search === location.search;
  } catch {
    return true;
  }
}

function isInternalNavClick(e: MouseEvent) {
  // Runs in the capture phase, before <Link> calls preventDefault() for its client-side navigation.
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a || !a.href || a.hasAttribute("download")) return false;
  if (a.target && a.target !== "_self") return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname && url.search === location.search) return false; // same page or #hash
  return true;
}

export function TopLoader() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [progress, setProgress] = useState<number | null>(null); // null = hidden
  const [leaving, setLeaving] = useState(false);
  const timers = useRef<{ show?: ReturnType<typeof setTimeout>; trickle?: ReturnType<typeof setInterval>; hide?: ReturnType<typeof setTimeout>; cap?: ReturnType<typeof setTimeout> }>({});
  const active = useRef(false);
  const shown = useRef(false);

  useEffect(() => {
    const t = timers.current;
    const clear = () => {
      clearTimeout(t.show);
      clearInterval(t.trickle);
      clearTimeout(t.hide);
      clearTimeout(t.cap);
    };

    const start = () => {
      if (active.current) return;
      active.current = true;
      clear();
      shown.current = false;
      setProgress(null);
      setLeaving(false);
      t.show = setTimeout(() => {
        shown.current = true;
        setProgress(0.08);
        // Ease towards 90% and wait there for the page.
        t.trickle = setInterval(() => setProgress((p) => (p == null ? p : p + (0.9 - p) * 0.08)), 200);
      }, 120);
      // Never leave a bar stuck if a navigation is abandoned.
      t.cap = setTimeout(done, 15_000);
    };

    const done = () => {
      if (!active.current) return;
      active.current = false;
      clear();
      if (!shown.current) return; // finished before it was ever shown
      shown.current = false;
      setProgress(1);
      setLeaving(true);
      t.hide = setTimeout(() => {
        setProgress(null);
        setLeaving(false);
      }, 320);
    };

    const onClick = (e: MouseEvent) => isInternalNavClick(e) && start();
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (!e.defaultPrevented && form.method.toLowerCase() === "get" && !form.target) start();
    };

    window.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener("popstate", start);
    window.addEventListener(START, start);
    window.addEventListener(DONE, done);
    return () => {
      clear();
      window.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener("popstate", start);
      window.removeEventListener(START, start);
      window.removeEventListener(DONE, done);
    };
  }, []);

  // The new page is in: finish.
  useEffect(() => {
    stopTopLoader();
  }, [pathname, search]);

  if (progress == null) return null;
  return (
    <div
      role="progressbar"
      aria-label="Loading page"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      className={`pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] transition-opacity duration-300 ${leaving ? "opacity-0" : "opacity-100"}`}
    >
      <div
        className="h-full origin-left bg-green shadow-[0_0_8px_var(--color-green)] transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
