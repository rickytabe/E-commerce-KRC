"use client";

import { trackEvent } from "@/lib/analytics";
import type { Product } from "@/lib/catalog";
import { requestMessage, whatsappHref } from "@/lib/contact";
import { useStore } from "./store-context";

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3Zm0 16.4a7.4 7.4 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4Zm4-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 0 1-3-2.6c-.2-.4.2-.4.6-1.2.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3 2.5 2.5 0 0 0-.8 1.9 4.4 4.4 0 0 0 .9 2.3 10 10 0 0 0 3.9 3.4c1.4.6 2 .7 2.7.6.4-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.5-.2Z" />
    </svg>
  );
}

/**
 * "Request to buy" for big-ticket products: opens a WhatsApp chat with KRC support with the
 * product, chosen variant and link already typed. Replaces Add to cart for these products.
 */
export function RequestToBuy({
  product: p,
  extras,
  qty,
  className,
  iconClassName = "size-5",
}: {
  product: Product;
  extras?: string;
  qty?: number;
  className: string;
  iconClassName?: string;
}) {
  const { t, lang } = useStore();
  // Same on server and client (no origin) so hydration matches; the click fills in the full link.
  const href = whatsappHref(requestMessage(p, { lang, origin: "", qty, extras }));
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        // Build the link at click time so it carries this page's real origin.
        e.currentTarget.href = whatsappHref(requestMessage(p, { lang, origin: window.location.origin, qty, extras })) ?? href;
        trackEvent("whatsapp_request", { product: p.slug });
      }}
      className={className}
    >
      <WhatsAppIcon className={iconClassName} />
      {t.requestToBuy}
    </a>
  );
}
