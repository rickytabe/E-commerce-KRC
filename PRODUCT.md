# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Retail shoppers across Cameroon** buy phones, laptops, accessories and gadgets online. They're mostly on mobile and pay with MTN MoMo or Orange Money. They need to trust an online shop before sending money.
- **Wholesale buyers and resellers** (shop owners, market traders) buy in volume and look for the best unit price and reliable stock.
- **Corporate buyers** (companies equipping staff) need bulk orders, invoices and dependable delivery.
- **KRC owner and staff** use the admin dashboard to upload products, manage stock, process orders and deliveries, and track sales.

## Product Purpose

Kerosene Republic Company Ltd (KRC) sells electronic devices and accessories sourced directly from China to customers across Cameroon, with international shipping planned later. The site lets customers browse, order and pay online with mobile money or card, then track delivery to their home or office. Success means customers trust KRC enough to pay upfront, return to buy again, and resellers make it their supply source.

## Positioning

User-confirmed differentiators:
1. **Lower prices.** KRC sources directly from Chinese suppliers, so it can undercut local resellers.
2. **Wholesale / bulk supplier.** A go-to source for resellers and businesses buying in volume, with tiered pricing.
3. **Fast nationwide delivery.** Reliable delivery to every region of Cameroon, with order tracking.

## Operating Context

- Payments: Fapshi (MTN MoMo, Orange Money) and Flutterwave Cameroon (Visa/Mastercard), plus optional cash on delivery. Currency is XAF (FCFA).
- Delivery covers home, office, bulk and express (where available) across Cameroon's 10 regions, with status updates by email and SMS.
- Customers must give full name, phone, email, delivery address, city and region before buying.
- Facebook and Instagram are KRC's official social channels and appear in the header and footer. Products can be shared to social media.
- Customers are mostly on mobile and often on slow or costly data, so page weight matters.

## Capabilities and Constraints

- Web storefront + admin dashboard. **Mobile apps are out of scope.**
- Next.js 16 (App Router) full-stack; Next.js route handlers are the backend. Full plan in `PLAN.md`.
- Catalog categories: smartphones, laptops, tablets, smartwatches, phone accessories, chargers, earphones/headphones, Bluetooth speakers, power banks, computer accessories, networking, home electronics, gaming accessories, other gadgets.
- Product data: multiple images, description, specs, price, discount, stock, warranty, ratings/reviews. Includes wishlist, coupons, delivery fees, order history, invoices.
- Sales channels: retail, wholesale/bulk, corporate.
- **Bilingual: English + French from launch.**

## Brand Commitments

- Name: KEROSENE REPUBLIC COMPANY LTD (short form KRC).
- The brief asks for a modern, premium, professional look that builds trust.
- KRC's **logo** is supplied in `public/brand/` (black head silhouette with a green/blue globe, wordmark "KEROSENE REPUBLIC / CO-LIMITED"). The storefront palette derives from it: black and white, globe green for primary actions, ocean blue for links. The supplied file is a low-resolution JPG; a vector (SVG) or high-resolution transparent master is still needed.
- **Storefront direction (Dec 2026):** the owner asked for a conventional, high-density e-commerce UI in the Amazon/Alibaba tradition (huge browsable catalog, search with filters, multi-image galleries, variants, specs, wholesale price tiers, −/qty/+ steppers). Use proven commerce patterns over novel ones. Never copy obfuscated or knock-off product naming from marketplaces: use honest names plus condition grading.

## Evidence on Hand

- KRC has **real product photos** (user-confirmed). They are not in the repository yet.
- No testimonials, review counts, customer numbers, press or delivery-time figures have been supplied. **Do not fabricate them.** Use clearly marked placeholders until real data exists.

## Product Principles

1. **Trust before transaction.** Customers pay upfront with mobile money, so every screen should earn confidence: clear prices in FCFA, real stock status, visible delivery and warranty terms, reachable support.
2. **Price and value are the hook.** Direct-from-China pricing and wholesale tiers must be visible, never buried.
3. **Mobile-first and light.** Most shoppers are on phones over constrained data, so fast loads beat decoration.
4. **One store, three buyers.** Retail, wholesale and corporate share one catalog; bulk pricing and quotes stay one step away for those who need them.
5. **Bilingual by default.** Every string ships in English and French.

## Accessibility & Inclusion

- English and French parity for all customer-facing copy.
- Target WCAG 2.2 AA (legible on low-end Android screens in bright outdoor light).
