/**
 * Loads the demo catalog into Neon. Idempotent: re-running updates rows in
 * place and replaces each product's images and wholesale tiers.
 *
 *   npm run db:seed
 *
 * Uses the unpooled connection (a one-off script, not app traffic).
 */
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { inArray } from "drizzle-orm";
import { Pool } from "pg";
import * as s from "../src/db/schema";
import { seedCategories, seedProducts, seedRegions } from "../src/db/seed-data";

const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED });
const db = drizzle(pool, { schema: s });

async function main() {
  await db.transaction(async (tx) => {
    await tx
      .insert(s.categories)
      .values(seedCategories.map((c, i) => ({ ...c, position: i })))
      .onConflictDoUpdate({
        target: s.categories.id,
        set: { name: sql`excluded.name`, image: sql`excluded.image`, position: sql`excluded.position` },
      });

    await tx
      .insert(s.deliveryRegions)
      .values(seedRegions.map((r, i) => ({ ...r, position: i })))
      .onConflictDoUpdate({
        target: s.deliveryRegions.name,
        set: { city: sql`excluded.city`, days: sql`excluded.days`, fee: sql`excluded.fee`, position: sql`excluded.position` },
      });

    const rows = seedProducts.map((p, i) => ({
      id: p.slug,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      categoryId: p.category,
      condition: p.condition,
      grade: p.grade ?? null,
      price: p.price,
      was: p.was ?? null,
      stock: p.stock,
      warrantyMonths: p.warrantyMonths,
      highlights: p.highlights,
      specs: p.specs,
      description: p.description,
      colors: p.colors ?? null,
      options: p.options ?? null,
      dealEndsAt: p.dealEndsAt ? new Date(p.dealEndsAt) : null,
      bestseller: p.bestseller ?? false,
      position: i,
      addedAt: new Date(p.addedAt),
    }));
    const cols = Object.keys(rows[0]).filter((k) => k !== "id") as (keyof (typeof rows)[number])[];
    await tx
      .insert(s.products)
      .values(rows)
      .onConflictDoUpdate({
        target: s.products.id,
        set: {
          ...Object.fromEntries(cols.map((k) => [k, sql.raw(`excluded."${s.products[k as keyof typeof s.products.$inferInsert].name}"`)])),
          updatedAt: sql`now()`,
        },
      });

    const ids = rows.map((r) => r.id);
    await tx.delete(s.productImages).where(inArray(s.productImages.productId, ids));
    await tx.delete(s.wholesaleTiers).where(inArray(s.wholesaleTiers.productId, ids));
    await tx.insert(s.productImages).values(
      seedProducts.flatMap((p) => p.images.map((img, i) => ({ productId: p.slug, src: img.src, alt: img.alt, position: i }))),
    );
    const tiers = seedProducts.flatMap((p) => (p.wholesale ?? []).map((t) => ({ productId: p.slug, ...t })));
    if (tiers.length) await tx.insert(s.wholesaleTiers).values(tiers);
  });

  const [counts] = (
    await pool.query(`select
      (select count(*) from categories)::int as categories,
      (select count(*) from products)::int as products,
      (select count(*) from product_images)::int as images,
      (select count(*) from wholesale_tiers)::int as tiers,
      (select count(*) from delivery_regions)::int as regions`)
  ).rows;
  console.log("Seeded:", counts);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
