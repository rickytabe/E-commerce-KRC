import { track } from "@vercel/analytics";

/**
 * Custom events for Vercel Web Analytics. One typed list so event names and
 * properties stay stable for the dashboard. Page views are tracked
 * automatically by <Analytics /> in the shop frame (not on /admin), grouped by route
 * (e.g. /products/[slug]).
 *
 * Custom events show in Vercel only on Pro and above. Keep properties flat,
 * at most two per event (Pro's limit), and never send personal data
 * (names, phone numbers, emails, addresses).
 */
type Events = {
  add_to_cart: { product: string; category: string };
  whatsapp_request: { product: string };
  wishlist_add: { product: string };
  search: { query: string; results: number };
  newsletter_signup: Record<string, never>;
  set_language: { lang: string; source?: "switch" | "browser" | "prompt" };
};

export function trackEvent<E extends keyof Events>(name: E, props?: Events[E]) {
  track(name, props);
}
