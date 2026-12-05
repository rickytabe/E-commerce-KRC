import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "@/db/schema";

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

/**
 * Errors that happen while *opening* a connection: Neon waking from scale-to-zero,
 * or a flaky network dropping the TLS handshake. Nothing was sent yet, so one more
 * try is always safe, even for writes.
 */
const CONNECT_ERRORS = /ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN|ECONNREFUSED|socket disconnected|Connection terminated|timeout exceeded when trying to connect/i;
const isConnectError = (e: unknown) => {
  const err = e as { code?: string; message?: string };
  return CONNECT_ERRORS.test(`${err?.code ?? ""} ${err?.message ?? ""}`);
};

/** A Pool whose promise-style query() retries the connect step once. The query itself is never re-sent. */
class RetryingPool extends Pool {
  async connectWithRetry() {
    try {
      return await this.connect();
    } catch (e) {
      if (!isConnectError(e)) throw e;
      console.warn("[db] connection failed, retrying once:", (e as Error).message);
      await new Promise((r) => setTimeout(r, 400));
      return this.connect();
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query(...args: any[]): any {
    // Callback style (unused by Drizzle): keep pg's own behaviour.
    if (typeof args[args.length - 1] === "function") return (super.query as (...a: unknown[]) => unknown)(...args);
    return this.connectWithRetry().then(async (client) => {
      try {
        return await (client.query as (...a: unknown[]) => Promise<unknown>)(...args);
      } finally {
        client.release();
      }
    });
  }
}

export const pool =
  globalForDb.krcPool ??
  new RetryingPool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 5_000,
    // Give a sleeping Neon compute time to wake, but don't hang forever on a dead network.
    connectionTimeoutMillis: 15_000,
  });

if (!globalForDb.krcPool) {
  globalForDb.krcPool = pool;
  attachDatabasePool(pool);
}

/** Drizzle query builder over the same pool. */
export const db = drizzle(pool, { schema });
