import { MAX_ONLINE_PAYMENT, formatXAF } from "./catalog";

/**
 * KRC customer support on WhatsApp, as digits with the country code and no "+",
 * e.g. 2376XXXXXXXX. Set NEXT_PUBLIC_WHATSAPP_NUMBER on Vercel (and in .env.local).
 */
export const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");

/** A wa.me link that opens a chat with KRC support, with `text` already typed. */
export function whatsappHref(text?: string) {
  if (!WHATSAPP_NUMBER) return null;
  return `https://wa.me/${WHATSAPP_NUMBER}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/**
 * Products priced above what Mobile Money accepts in one payment are not sold through the
 * cart: the customer asks KRC on WhatsApp and the team arranges payment and delivery.
 * Until a WhatsApp number is configured they fall back to checkout's purchase request.
 */
export function isRequestOnly(p: { price: number }) {
  return Boolean(WHATSAPP_NUMBER) && p.price > MAX_ONLINE_PAYMENT;
}

/** The message a customer sends KRC when asking to buy a big-ticket product. */
export function requestMessage(
  p: { name: string; price: number; slug: string },
  opts: { lang: "en" | "fr"; origin: string; qty?: number; extras?: string },
) {
  const what = [p.name, opts.extras].filter(Boolean).join(" · ");
  const qty = opts.qty && opts.qty > 1 ? ` × ${opts.qty}` : "";
  const link = `${opts.origin}/products/${p.slug}`;
  return opts.lang === "fr"
    ? `Bonjour KRC, je souhaite acheter : ${what}${qty} (${formatXAF(p.price)}).\n${link}`
    : `Hello KRC, I'd like to buy: ${what}${qty} (${formatXAF(p.price)}).\n${link}`;
}
