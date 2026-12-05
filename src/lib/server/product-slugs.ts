import { Pool } from "pg";

/**
 * Active product slugs for the Proxy's 404 check. Proxy code isn't part of
 * the React server bundle (no "use cache", no server-only), so it keeps its
 * own tiny pool and an in-memory set:
 *
 * - known slug: answered from memory, no database call
 * - unknown slug: re-reads the set at most every 10 s before answering 404,
 *   so a product added in the admin is reachable within seconds
 */
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, idleTimeoutMillis: 5_000 });

let slugs: Set<string> | null = null;
let loadedAt = 0;
let inflight: Promise<Set<string>> | null = null;
const MIN_REFRESH_MS = 10_000;

async function load() {
  inflight ??= pool
    .query<{ slug: string }>("select slug from products where active")
    .then(({ rows }) => {
      slugs = new Set(rows.map((r) => r.slug));
      loadedAt = Date.now();
      return slugs;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** true / false, or null when the database can't be reached (caller fails open). */
export async function isProductSlug(slug: string): Promise<boolean | null> {
  try {
    if (slugs?.has(slug)) return true;
    if (!slugs || Date.now() - loadedAt > MIN_REFRESH_MS) return (await load()).has(slug);
    return false;
  } catch {
    return null;
  }
}
