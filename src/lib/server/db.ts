import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { Pool } from "pg";

/**
 * Neon Postgres over node-postgres, the driver Neon recommends on Vercel
 * Fluid compute. DATABASE_URL is the pooled (-pooler) string; migrations
 * must use DATABASE_URL_UNPOOLED instead.
 *
 * One pool per server instance (kept on globalThis so dev hot reloads don't
 * leak pools). attachDatabasePool lets Vercel close idle clients before a
 * function instance is suspended.
 */
const globalForDb = globalThis as unknown as { krcPool?: Pool };

export const pool =
  globalForDb.krcPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 5_000,
  });

if (!globalForDb.krcPool) {
  globalForDb.krcPool = pool;
  attachDatabasePool(pool);
}
