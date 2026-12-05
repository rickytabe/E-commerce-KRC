/**
 * Fill in sample cost prices (what KRC paid per unit) so the admin Overview
 * can show profit and margins before real costs are entered.
 *
 *   npm run db:seed-costs            only products with no cost yet
 *   npm run db:seed-costs -- --force overwrite every product's cost
 *
 * Cost = selling price × a typical cost share for the category and condition,
 * nudged ±4% per product (the same every run) and rounded to 500 FCFA.
 * These are estimates: replace them with real costs in the product form.
 */
import { eq, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as s from "../src/db/schema";

const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED });
const db = drizzle(pool, { schema: s });

// Share of the selling price that is cost. Thin margins on phones and
// consoles, wider on accessories; refurbished stock is bought cheaper.
const share: Record<string, { new: number; refurbished: number }> = {
  phones: { new: 0.82, refurbished: 0.7 },
  laptops: { new: 0.8, refurbished: 0.72 },
  tablets: { new: 0.8, refurbished: 0.7 },
  gaming: { new: 0.84, refurbished: 0.72 },
  watches: { new: 0.66, refurbished: 0.6 },
  audio: { new: 0.62, refurbished: 0.55 },
  speakers: { new: 0.62, refurbished: 0.55 },
  computer: { new: 0.56, refurbished: 0.5 },
  power: { new: 0.55, refurbished: 0.5 },
  home: { new: 0.65, refurbished: 0.58 },
  clothing: { new: 0.5, refurbished: 0.45 },
};
const fallback = { new: 0.7, refurbished: 0.62 };

/** A stable number in [-1, 1] from the product id, so reruns give the same cost. */
function jitter(id: string) {
  let h = 2166136261;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h >>> 0) % 2001) / 1000 - 1;
}

async function main() {
  const force = process.argv.includes("--force");
  const rows = await db
    .select({ id: s.products.id, name: s.products.name, category: s.products.categoryId, condition: s.products.condition, price: s.products.price })
    .from(s.products)
    .where(force ? undefined : isNull(s.products.cost));

  if (rows.length === 0) {
    console.log("Every product already has a cost price. Use --force to overwrite.");
    return;
  }

  let totalPrice = 0;
  let totalCost = 0;
  for (const p of rows) {
    const base = (share[p.category] ?? fallback)[p.condition];
    const ratio = Math.min(0.95, Math.max(0.3, base + jitter(p.id) * 0.04));
    const cost = Math.min(p.price - 500, Math.max(500, Math.round((p.price * ratio) / 500) * 500));
    await db.update(s.products).set({ cost }).where(eq(s.products.id, p.id));
    totalPrice += p.price;
    totalCost += cost;
    console.log(`${p.name.padEnd(52).slice(0, 52)} price ${String(p.price).padStart(8)}  cost ${String(cost).padStart(8)}  (${Math.round((1 - cost / p.price) * 100)}% margin)`);
  }
  console.log(`\nSet ${rows.length} cost prices. Average margin ${Math.round((1 - totalCost / totalPrice) * 100)}% of the selling price.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
