"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ExternalLink, KeyRound, LayoutDashboard, LogOut, Menu, Package, ShoppingBag, Tags, Truck, Users, X } from "lucide-react";
import { authClient } from "@/lib/auth/client";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/delivery", label: "Delivery", icon: Truck, superOnly: true },
  { href: "/admin/team", label: "Team", icon: Users, superOnly: true },
];

export function AdminNav({ admin }: { admin: { name: string; email: string; level: "super" | "admin" } }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Close the mobile menu after moving to another page.
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setOpen(false);
  }

  // The drawer behaves like a dialog: focus moves in, Tab stays inside,
  // Escape closes it, and focus goes back to the menu button afterwards.
  const trigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const panel = drawer.current;
    const opener = trigger.current;
    panel?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const els = [...panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")].filter((el) => el.offsetParent !== null);
      if (els.length === 0) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (!panel.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      // After a page change the menu button is still there; return focus to it.
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5 p-3">
      {items.filter((i) => !i.superOnly || admin.level === "super").map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path === href || path.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex h-10 items-center gap-3 rounded-md px-3 text-sm font-semibold ${
              active ? "bg-green-tint text-green" : "text-ink-2 hover:bg-surface hover:text-ink"
            }`}
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="space-y-1 border-t border-line p-3">
      <Link href="/" target="_blank" className="flex h-9 items-center gap-3 rounded-md px-3 text-sm text-ink-2 hover:bg-surface hover:text-ink">
        <ExternalLink className="size-4" aria-hidden />
        View the shop
      </Link>
      <div className="px-3 pt-2">
        <p className="truncate text-sm font-semibold">{admin.name}</p>
        <p className="truncate text-xs text-muted">{admin.email}</p>
        <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-muted">{admin.level === "super" ? "Super admin" : "Admin"}</p>
      </div>
      <Link href="/admin/account" className="flex h-9 items-center gap-3 rounded-md px-3 text-sm text-ink-2 hover:bg-surface hover:text-ink">
        <KeyRound className="size-4" aria-hidden />
        Change password
      </Link>
      <button
        type="button"
        onClick={async () => {
          await authClient.signOut();
          router.replace("/admin/sign-in");
          router.refresh();
        }}
        className="flex h-9 w-full items-center gap-3 rounded-md px-3 text-sm text-ink-2 hover:bg-surface hover:text-ink"
      >
        <LogOut className="size-4" aria-hidden />
        Sign out
      </button>
    </div>
  );

  const brand = (
    <Link href="/admin" className="flex items-center gap-2">
      <Image src="/brand/krc-mark.png" alt="" width={290} height={416} className="h-8 w-auto" />
      <span className="leading-tight">
        <span className="block text-sm font-extrabold tracking-tight">KEROSENE REPUBLIC</span>
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-muted">Admin</span>
      </span>
    </Link>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white lg:flex">
        <div className="border-b border-line px-4 py-4">{brand}</div>
        <div className="flex-1 overflow-y-auto overscroll-contain">{nav}</div>
        {footer}
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-2.5 lg:hidden">
        {brand}
        <button ref={trigger} type="button" onClick={() => setOpen(true)} aria-expanded={open} className="grid size-10 place-items-center rounded-md hover:bg-surface" aria-label="Open menu">
          <Menu className="size-5" aria-hidden />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="scrim-in absolute inset-0 bg-ink/40" aria-hidden onClick={() => setOpen(false)} />
          <div ref={drawer} className="drawer-in absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white pb-[env(safe-area-inset-bottom,0px)]">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              {brand}
              <button type="button" data-autofocus onClick={() => setOpen(false)} className="grid size-10 place-items-center rounded-md hover:bg-surface" aria-label="Close menu">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">{nav}</div>
            {footer}
          </div>
        </div>
      )}
    </>
  );
}
