---
version: 2
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/products/page.tsx", "src/app/products/[slug]/page.tsx", "src/app/cart/page.tsx"]
---

# Storefront (homepage, listing, product, cart)

Scope: the shopping surfaces. Visitor mode: Operate (shopping is a task; marketplace conventions outrank expression).
Audience: shoppers across Cameroon, mostly on mobile, plus resellers and corporate buyers. Job: find a product (browse or search), check price, stock, delivery and variants, then add to cart.
Proof/content: FCFA prices, stock states, delivery estimates by region (sample), MoMo/Orange Money/card marks, wholesale tiers. The catalog and photos are demo placeholders (Unsplash) until the database and real photos exist. No invented reviews, ratings or sales counts.
Constraints: KRC logo supplied (low-res JPG, vector requested). EN/FR. Fast on low-end Android: paginate, don't list the whole catalog on the homepage.
Unresolved: real catalog, photos, delivery fees/ETAs, social URLs, checkout and payments (Fapshi, Flutterwave).

## Direction contract

THESIS: A familiar, high-density electronics marketplace in the Amazon/Alibaba tradition, branded through the logo's black, globe green and ocean blue. Familiarity is the feature.

FORM: White bordered cells on a light grey page. Sticky three-bar header with a prominent green search. Homepage: category sidebar, carousel, promo column, flash-deal rail with countdown, category tiles, best-seller rail, all-products grid with load more, brands. Listing: filter sidebar or drawer, sort, chips, paging. PDP: thumbnail gallery with zoom, variants, wholesale tiers, a buy box with delivery by region, −/qty/+ stepper, specs, reviews empty state, related products, a mobile sticky buy bar. See DESIGN.md.

REFUSES: circular product frames, rotating slogans, the retired Pagne motifs, knock-off product naming, fabricated social proof.
