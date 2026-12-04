# Kerosene Republic Company Ltd (KRC): E-Commerce Platform Plan

> Scope: **website + admin dashboard only.** The mobile apps in the original brief are out of scope.
> Stack: **Next.js (App Router) full-stack.** Next.js Route Handlers / Server Actions are the backend.

---

## 1. What we're building

A premium, trustworthy online store selling electronics and accessories that are sourced from China and sold to customers in **Cameroon first**, with international shipping later. It has two faces:

1. **Storefront** (customers): browse, search, cart, checkout with Mobile Money and other methods, accounts, order tracking.
2. **Admin dashboard** (owner and team): products, inventory, orders, deliveries, customers, coupons, campaigns, sales analytics.

Business models supported: **Retail**, **Wholesale/Bulk** (tiered pricing, minimum quantities, quote requests), **Corporate** (business accounts, invoices).

---

## 2. Tech stack (proposed)

| Concern | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router), TypeScript, React Server Components | One codebase for storefront, dashboard and API |
| Styling/UI | Tailwind CSS + shadcn/ui (Radix) + lucide icons | Premium look, accessible, fast to build |
| Database | PostgreSQL (Neon / Supabase / Vercel Postgres) | Relational data: orders, inventory, reports |
| ORM | Prisma (or Drizzle) | Typed schema and migrations |
| Auth | Auth.js (NextAuth v5) or Better Auth: email+password, phone, role-based (CUSTOMER / STAFF / ADMIN) | Customers and staff in one system |
| Validation | Zod (shared between forms and API) | One source of truth |
| Forms | React Hook Form + Zod | |
| Client state | Zustand (cart, guest cart in localStorage), TanStack Query where needed | |
| Images | Cloudinary or UploadThing / Vercel Blob, served with `next/image` | Multiple high-quality product photos |
| Mobile Money | **Fapshi** (MTN MoMo + Orange Money, one API) ✅ decided | Simple KYC instead of direct telco paperwork; 3% per collection |
| Cards | **Flutterwave Cameroon** (Visa/Mastercard, hosted checkout) ✅ decided | Fapshi has no card support; Stripe doesn't support Cameroon |
| Cash on Delivery | Native, flagged per order | Optional per the brief |
| Email | Resend + React Email | Transactional + campaigns |
| SMS | Local Cameroon SMS gateway (e.g. Nexah, Africa's Talking, Twilio as fallback) | Order and delivery SMS |
| Search | Postgres full-text search first; Meilisearch/Algolia later if needed | Keep it simple early |
| Charts | Recharts (dashboard analytics) | |
| PDFs | `@react-pdf/renderer` for invoices | Downloadable invoices |
| Background jobs | Vercel Cron / Inngest / QStash | Campaigns, notifications, payment reconciliation |
| Hosting | Vercel (app) + managed Postgres | SSL, CDN, fast loading |
| Currency | XAF (FCFA) default; multi-currency display later for international | |

See **§2a Payments** for details.

---

## 2a. Payments (decided 2026-12-04)

### Providers

| Method | Provider | Fee | Notes |
|---|---|---|---|
| MTN MoMo, Orange Money | **Fapshi** | 3% per successful collection; 0% payouts | XAF only, min 100 XAF. KYC needs a Cameroonian ID (or a Cameroonian representative). Approval ~48h. |
| Visa / Mastercard | **Flutterwave Cameroon** (Flutterwave Cameroon S.A.) | 4.8% local and international cards | Online signup, hosted checkout, payouts to CM bank (1,500 XAF) or mobile money (1%). |
| Cash on Delivery | in-house | none | Admin marks it paid on delivery. |

**Card alternatives considered:**
- **My-CoolPay:** 4% on cards, plus a 10,000 FCFA annual fee and 5,000 FCFA per bank transfer. Fallback if Flutterwave KYC stalls.
- **Moneroo:** an aggregator that also lists XAF cards; fees weren't published.
- **Notch Pay:** mobile money only, no cards.
- **Stripe:** not available in Cameroon.
- **PayPal:** no merchant card acceptance for CM.
- **CinetPay:** couldn't be verified.

### Fapshi integration notes
- **Environments.** Sandbox `https://sandbox.fapshi.com`, live `https://live.fapshi.com`. Auth uses the `apiuser` and `apikey` headers. Credentials are per service.
- **Flow 1: `POST /initiate-pay`** returns a hosted payment link (valid 24h). Use it at launch; it works on live without any special activation.
- **Flow 2: `POST /direct-pay`** sends the payment prompt straight to the customer's phone, for in-site "approve on your phone" UX. It is **disabled on live by default**, so we request activation from Fapshi once the integration is tested.
- **Confirmation.** The webhook fires on SUCCESSFUL, FAILED or EXPIRED. Verify the static `x-wh-secret` header with a constant-time compare, **then re-check `GET /payment-status/:transId`** before fulfilling.
- **Webhooks are NOT retried.** A cron reconciliation job polls `payment-status` for PENDING payments. That endpoint is rate limited to 6 req/min per transId, so polling has to stay under it.
- **No idempotency.** Store `transId` on the Payment row the moment it is created. Pass our order number as `externalId`. Never blindly retry a timed-out initiate call: look the transaction up first.
- **Refunds.** There is no refund API; refunds are sent as a `POST /payout`. A service with payouts enabled can't collect, so we need a separate payout service (enabling it needs Fapshi support approval).
- **Sandbox test numbers.** Success: MTN `670000000`, Orange `690000000`. Failure: MTN `670000001`, Orange `690000001`.

### Architecture
- `lib/payments/` defines a common `PaymentProvider` interface (`initiate`, `getStatus`, `verifyWebhook`, `refund`). It has two implementations, `FapshiProvider` and `FlutterwaveProvider`, plus a COD handler, so any provider can be swapped (e.g. for My-CoolPay) without touching checkout.
- Webhooks are received at `app/api/webhooks/payments/[provider]/route.ts`. Each one is verified, re-confirmed against the provider's status API, then updates the Payment and Order in a DB transaction. This is idempotent: processing the same event twice is a no-op.
- `app/api/cron/reconcile-payments` sweeps stale PENDING payments, expires abandoned links, and releases reserved stock.
- Stock is reserved when an order is placed (PENDING_PAYMENT) and released on FAILED/EXPIRED or a timeout.
- Secrets live only in env vars: `FAPSHI_API_USER`, `FAPSHI_API_KEY`, `FAPSHI_WEBHOOK_SECRET`, `FAPSHI_BASE_URL`, `FLW_SECRET_KEY`, `FLW_WEBHOOK_HASH`.

---

## 3. Project structure (planned)

```
src/
  app/
    (store)/                 # public storefront (route group)
      page.tsx               # homepage: banners, featured, categories
      products/              # listing + [slug] detail
      categories/[slug]/
      brands/[slug]/
      search/
      cart/
      checkout/
      wishlist/
      account/               # profile, addresses, orders, invoices
      track/[orderNo]/       # public order tracking
      wholesale/             # bulk / corporate quote requests
      (static)/about, contact, faq, shipping, returns, privacy, terms
    (auth)/login, register, forgot-password
    admin/                   # dashboard (STAFF/ADMIN only)
      page.tsx               # overview KPIs
      products/ categories/ brands/ inventory/
      orders/ deliveries/ customers/
      coupons/ banners/ campaigns/ reviews/
      reports/ settings/ staff/
    api/
      webhooks/payments/[provider]/   # MoMo / Orange / aggregator callbacks
      cron/                            # scheduled jobs
      uploads/
      ...                              # REST endpoints where Server Actions don't fit
  components/
    ui/                      # shadcn primitives
    store/                   # storefront components
    admin/                   # dashboard components
  lib/
    db.ts  auth.ts  payments/  notifications/  validators/  utils.ts
  server/                    # data access + business logic (services)
prisma/
  schema.prisma
  seed.ts
```

---

## 4. Data model (first draft)

- **User**: id, name, email (unique, required), phone (unique, required), passwordHash, role (CUSTOMER | STAFF | ADMIN), accountType (RETAIL | WHOLESALE | CORPORATE), companyName?, marketingOptIn, createdAt
- **Address**: userId, label (Home/Office), fullName, phone, street, city, region (Cameroon's 10 regions), country, isDefault
- **Category**: name, slug, parentId?, image (smartphones, laptops, tablets, smartwatches, accessories, chargers, audio, speakers, power banks, computer accessories, networking, home electronics, gaming, gadgets)
- **Brand**: name, slug, logo
- **Product**: name, slug, description, specs (JSON), brandId, categoryId, basePrice, compareAtPrice (discount), warranty, status (DRAFT/ACTIVE/ARCHIVED), featured, ratingAvg, ratingCount
- **ProductVariant**: productId, sku, attributes (color/storage/RAM), price, stock, weight
- **ProductImage**: productId, url, alt, position
- **WholesaleTier**: productId/variantId, minQty, unitPrice
- **InventoryMovement**: variantId, delta, reason (PURCHASE/SALE/ADJUSTMENT/RETURN), note, by
- **Cart / CartItem**: user or guest session
- **WishlistItem**
- **Coupon**: code, type (PERCENT/FIXED/FREE_SHIPPING), value, minSubtotal, usageLimit, perUserLimit, startsAt, endsAt, scope (all/category/product)
- **Order**: orderNumber, userId, status (PENDING_PAYMENT, PAID, PROCESSING, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, REFUNDED), channel (RETAIL/WHOLESALE/CORPORATE), subtotal, discount, deliveryFee, total, currency, address snapshot, deliveryMethod, couponId, notes
- **OrderItem**: snapshot of name, sku, price, qty
- **Payment**: orderId, provider (MTN_MOMO, ORANGE_MONEY, CARD, COD), providerRef, amount, status (PENDING/SUCCESS/FAILED/REFUNDED), rawPayload
- **Shipment**: orderId, method (HOME, OFFICE, BULK, EXPRESS), zone, courier, trackingNo, status, events[] (timestamped status history)
- **DeliveryZone**: city/region, fee, expressFee, ETA days
- **Review**: productId, userId, rating, title, body, verifiedPurchase, status (PENDING/APPROVED)
- **Banner**: image, title, link, position, active window
- **Campaign**: channel (EMAIL/SMS), audience filter, content, scheduledAt, stats
- **Notification log**: user, channel, template, status
- **QuoteRequest** (wholesale/corporate): company, contact, items, status
- **AuditLog**: staff actions in the dashboard

---

## 5. Feature breakdown

### Storefront
- Homepage: hero/promo banners, featured products, categories grid, new arrivals, deals, brands strip, social links
- Catalog: search, filters (category, brand, price range, in-stock), sort (newest, price, popularity, rating), pagination
- Product page: gallery (multiple images, zoom), price + discount badge, stock status, variants, specs table, warranty, reviews + ratings, wholesale tier table, share to Facebook/WhatsApp, related products
- Wishlist
- Cart: update qty, remove, coupon, delivery fee estimate by city/region
- Checkout: registration required (name, phone, email, address, city, region); delivery method; payment method; order summary
- Payment flow: initiate MoMo/Orange push, show "approve on your phone" screen, poll + webhook confirm, then success page
- Account: profile, multiple addresses, order history, tracking timeline, invoice PDF download, wishlist, marketing preferences
- Public order tracking by order number + phone
- Wholesale/Corporate: business account signup, bulk quote request form
- Social: Facebook & Instagram icons in header/footer, optional Instagram feed embed
- Static pages: About, Contact (WhatsApp button), FAQ, Shipping & Returns, Privacy, Terms
- SEO: metadata, Open Graph, sitemap, structured data (Product schema)
- Optional language toggle: **English / French** (Cameroon is bilingual; strongly recommended)

### Admin dashboard
- Overview: revenue today/week/month, orders by status, top products, low-stock alerts, recent orders
- Products: CRUD, multi-image upload with drag reorder, variants, specs, wholesale tiers, draft/publish, bulk CSV import
- Categories & Brands management
- Inventory: stock levels, adjustments with reason, movement history, low-stock threshold
- Orders: list/filter, detail, status transitions, manual payment confirmation (COD), refunds/cancellations, print invoice
- Deliveries: assign courier, update shipment status (each update triggers customer notification), delivery zones & fees
- Customers: list, detail with order history, segments (retail/wholesale/corporate), **CSV/Excel export**
- Coupons & Banners management
- Campaigns: compose email/SMS, choose audience (all, opted-in, segment, bought category X), schedule, send log
- Reviews moderation
- Reports: sales over time, by category/brand/product, by region, payment method split, CSV export
- Staff & roles (Admin vs Staff permissions), audit log
- Settings: store info, social links, delivery fees, payment provider config, notification templates

### Notifications (event-driven)
| Event | Email | SMS |
|---|---|---|
| Order placed | ✅ | ✅ |
| Payment confirmed | ✅ | ✅ |
| Shipped / Out for delivery | ✅ | ✅ |
| Delivered | ✅ | ✅ |
| Promo / New arrivals / Discounts | ✅ (opt-in) | ✅ (opt-in) |

---

## 6. Phased roadmap

**Phase 0: Foundation** *(current)*
- [x] Next.js + TS + Tailwind + ESLint scaffold
- [ ] Git repo, Prettier, env setup, folder structure
- [ ] shadcn/ui, brand tokens (colors, fonts, logo)
- [ ] Postgres + Prisma schema + seed data
- [ ] Auth with roles

**Phase 1: Catalog & Storefront shell**
- Layout (header with search, categories mega-menu, social icons; footer)
- Homepage, product listing with filters/sort, product detail, search
- Admin: product/category/brand CRUD + image upload

**Phase 2: Cart, Checkout & Payments**
- Cart, wishlist, coupons, delivery zones & fees
- Checkout with required customer info
- Payment integration: Fapshi (MoMo/Orange), Flutterwave (cards), COD; webhooks + reconciliation cron
- Order confirmation emails/SMS

**Phase 3: Orders, Delivery & Accounts**
- Admin order processing + shipment tracking updates
- Customer account: orders, tracking timeline, addresses, invoice PDFs
- Public tracking page

**Phase 4: Dashboard intelligence & Marketing**
- Analytics/reports, low-stock alerts
- Customer export, segments
- Email/SMS campaigns, banners, reviews moderation

**Phase 5: Wholesale/Corporate & Polish**
- Tiered pricing, business accounts, quote requests
- i18n (EN/FR), SEO, performance audit, accessibility, security hardening
- Production deploy, domain, monitoring (Sentry), backups

**Later:** international shipping & multi-currency (the "rest of the world" goal), supplier/China sourcing module (purchase orders, landed cost), loyalty program.

---

## 7. Open questions for the client

1. Payments: is the Fapshi account created and KYC-approved yet (needs a Cameroonian ID)? Has the company started Flutterwave Cameroon business onboarding (KYC documents), and is card payment a must at launch or can it follow shortly after?
2. Delivery: in-house riders or a courier partner? Fee structure by city/region? Which cities get express?
3. Brand assets: logo, brand colors, fonts? Domain name?
4. Language: English only, or English + French?
5. Wholesale: how is bulk pricing decided (tiers per product, or manual quotes)? Do corporate clients need credit terms or proforma invoices?
6. Facebook & Instagram page URLs.
7. Roughly how many products at launch? Are product photos and specs ready?
8. International: launch date for shipping outside Cameroon, and which countries?
9. Hosting/budget preferences (Vercel + managed Postgres recommended).
10. Who is on the admin team, and what permission levels do they need?
