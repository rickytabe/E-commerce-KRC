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

OWN-WORLD: White bordered cells (8px radius, 1px #e2e4e8) on a cool light-grey page (#f3f4f6). Ink #111318 text and bars, globe green #2f7a1f as the single action color, ocean blue #1768aa for links and the refurbished state, red only for discounts, amber only for low stock. Archivo throughout, tabular FCFA figures. Square product photography contained on white. Payment acceptance marks (MoMo yellow, Orange, Visa, Mastercard) as the trust device.

STORY: The shopper sees that KRC sells electronics direct from China for less, delivered to every region of Cameroon and payable by MoMo, Orange Money or card. They believe it from visible FCFA prices, struck prices, stock, region delivery estimates (marked sample), wholesale tiers and payment marks. They search or browse, compare in a dense grid, open a product, pick its variant and quantity, and add it to the cart.

FIRST VIEWPORT: Desktop 1440: utility strip, a header with logo, deliver-to, a green category search, account, wishlist and cart, then the category nav. Below that, the category sidebar, the promo carousel and the sign-in/promo column, with the flash-deal heading at the fold. Mobile 390: header with search, nav strip, a compact banner (about 200px), then the flash-deal rail. The first priced product row must land inside 844px.

FORM: Conventional marketplace grammar, pinned by the user: "Use Traditional E-commerce UI , where Users can Browse a Huge Catalog of Different Products , then Can Search to specific results". seed: none (pinned). Sticky three-bar header. Homepage: category sidebar, carousel, promo column, flash-deal rail with countdown, category tiles, best-seller rail, all-products grid with load more, brands. Listing: filter sidebar or drawer, sort, chips, paging. PDP: thumbnail gallery with zoom (product contained, not cropped), variants, wholesale tiers, a buy box with delivery by region and payment marks, −/qty/+ stepper, specs, reviews empty state, related products, a mobile sticky buy bar. See DESIGN.md.

REFUSES: circular product frames, rotating slogans, the retired Pagne motifs, knock-off product naming, fabricated social proof, unbacked policy claims (returns, warranty and delivery stay marked as samples until KRC confirms them), controls that link nowhere.
