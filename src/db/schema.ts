import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * KRC catalog and orders. Money is whole XAF (FCFA has no minor unit), so
 * every price is an integer. Timestamps are UTC.
 *
 * Migrations: `npm run db:generate` then `npm run db:migrate` (uses the
 * unpooled DATABASE_URL_UNPOOLED). Never hand-edit the live schema.
 */

export const conditionEnum = pgEnum("product_condition", ["new", "refurbished"]);

export const categories = pgTable("categories", {
  id: text("id").primaryKey(), // url slug, e.g. "phones"
  name: text("name").notNull(),
  image: text("image").notNull(),
  position: integer("position").notNull().default(0),
});

export const products = pgTable(
  "products",
  {
    // Stable id. Seeded products reuse their slug so carts saved in
    // browsers keep working; new products get a generated id.
    id: text("id").primaryKey().default(sql`gen_random_uuid()::text`),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    brand: text("brand").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onUpdate: "cascade" }),
    condition: conditionEnum("condition").notNull().default("new"),
    grade: text("grade"),
    price: integer("price").notNull(),
    was: integer("was"),
    stock: integer("stock").notNull().default(0),
    warrantyMonths: integer("warranty_months").notNull().default(0),
    highlights: jsonb("highlights").$type<string[]>().notNull().default([]),
    specs: jsonb("specs").$type<[string, string][]>().notNull().default([]),
    description: text("description").notNull().default(""),
    colors: jsonb("colors").$type<{ name: string; hex: string }[]>(),
    options: jsonb("options").$type<{ name: string; values: { label: string; priceDelta?: number }[] }[]>(),
    dealEndsAt: timestamp("deal_ends_at", { withTimezone: true }),
    bestseller: boolean("bestseller").notNull().default(false),
    // Merchandising order in listings and rails (lower first); admin-editable.
    position: integer("position").notNull().default(0),
    // What KRC paid per unit (FCFA). Staff-only: never sent to the shop.
    cost: integer("cost"),
    // Hidden from the shop when false; never delete products with orders.
    active: boolean("active").notNull().default(true),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("products_category_idx").on(t.categoryId),
    check("products_price_positive", sql`${t.price} > 0`),
    check("products_stock_nonnegative", sql`${t.stock} >= 0`),
    check("products_cost_nonnegative", sql`${t.cost} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: serial("id").primaryKey(),
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade", onUpdate: "cascade" }),
    // A full URL (demo photos) or a key in the public "products" bucket.
    src: text("src").notNull(),
    alt: text("alt").notNull().default(""),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("product_images_product_idx").on(t.productId, t.position)],
);

export const wholesaleTiers = pgTable(
  "wholesale_tiers",
  {
    productId: text("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade", onUpdate: "cascade" }),
    minQty: integer("min_qty").notNull(),
    price: integer("price").notNull(),
  },
  (t) => [primaryKey({ columns: [t.productId, t.minQty] })],
);

export const deliveryRegions = pgTable("delivery_regions", {
  name: text("name").primaryKey(), // e.g. "Littoral"
  city: text("city").notNull(),
  days: integer("days").notNull(),
  fee: integer("fee").notNull(),
  position: integer("position").notNull().default(0),
});

/* ------------------------------------------------------------ orders
 * Guest-friendly: contact details live on the order. user_id links to a
 * customer account once accounts exist. Items copy name and unit price at
 * purchase time, so later price edits never change past orders.
 */

export const orderStatusEnum = pgEnum("order_status", [
  "pending_payment",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
]);

export const paymentMethodEnum = pgEnum("payment_method", ["mtn_momo", "orange_money", "card", "cash_on_delivery"]);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Short human reference for customers and support, e.g. "KRC-7F3K9Q".
    reference: text("reference").notNull().unique(),
    status: orderStatusEnum("status").notNull().default("pending_payment"),
    userId: text("user_id"),
    customerName: text("customer_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    region: text("region")
      .notNull()
      .references(() => deliveryRegions.name, { onUpdate: "cascade" }),
    city: text("city").notNull(),
    address: text("address").notNull(),
    notes: text("notes"),
    subtotal: integer("subtotal").notNull(),
    deliveryFee: integer("delivery_fee").notNull(),
    total: integer("total").notNull(),
    paymentMethod: paymentMethodEnum("payment_method").notNull(),
    // Provider transaction id (Fapshi transId / Flutterwave tx_ref).
    paymentRef: text("payment_ref"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("orders_status_created_idx").on(t.status, t.createdAt),
    index("orders_phone_idx").on(t.phone),
    index("orders_payment_ref_idx").on(t.paymentRef),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").references(() => products.id, { onDelete: "set null", onUpdate: "cascade" }),
    name: text("name").notNull(),
    variant: text("variant"), // e.g. "Blue · 128 GB"
    unitPrice: integer("unit_price").notNull(),
    // The product's cost when it was bought, so profit on past orders stays put.
    unitCost: integer("unit_cost"),
    qty: integer("qty").notNull(),
    lineTotal: integer("line_total").notNull(),
  },
  (t) => [index("order_items_order_idx").on(t.orderId), check("order_items_qty_positive", sql`${t.qty} > 0`)],
);

/**
 * Order tracking history: one row per status change (status set) or update
 * posted for the customer (note only, e.g. "Arrived at our Douala warehouse").
 * The customer's order page shows these as a timeline.
 */
export const orderEvents = pgTable(
  "order_events",
  {
    id: serial("id").primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    status: orderStatusEnum("status"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("order_events_order_idx").on(t.orderId, t.createdAt)],
);

/* ------------------------------------------------------------ staff */

/**
 * Who may use /admin. Accounts live in Neon Auth (neon_auth."user"); a row
 * here is what makes an account staff. Only super admins create staff, from
 * the Team page, so there is no public sign-up for the dashboard.
 *
 * - super: everything, plus Team, delivery fees, deletions and refunds.
 *   Their Neon Auth role is "admin" so they can create and manage accounts.
 * - admin: day-to-day work (products, categories, orders). Their Neon Auth
 *   role stays "user", so they can't reach the account-management API.
 */
export const staffLevelEnum = pgEnum("staff_level", ["super", "admin"]);

export const staff = pgTable("staff", {
  userId: text("user_id").primaryKey(), // neon_auth."user".id
  level: staffLevelEnum("level").notNull().default("admin"),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
