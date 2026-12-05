import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";

/**
 * Shop traffic from Vercel Web Analytics (REST API), for the admin overview.
 * Needs VERCEL_ANALYTICS_TOKEN: a Vercel access token with read access to
 * the team. Page views work on every plan; custom events (searches,
 * add-to-cart) need Vercel Pro, so they're reported as unavailable on Hobby.
 * Admin pages are excluded so staff browsing doesn't count as traffic.
 */
const API = "https://api.vercel.com/v1/query/web-analytics";
const PROJECT_ID = process.env.VERCEL_ANALYTICS_PROJECT_ID ?? "prj_RoTjMlmqZUiPQ6iS0PkVFIPmXQVh";
const TEAM_ID = process.env.VERCEL_ANALYTICS_TEAM_ID ?? "team_4okZ0CTATAa82XTzDhaUjV9c";
const NOT_ADMIN = "not startswith(requestPath, '/admin')";

type Row = { visitors: number; pageviews: number; count?: number; [dim: string]: string | number | undefined };
export type Ranked = { key: string; visitors: number; pageviews: number };

export type Traffic = {
  days: { date: string; visitors: number; pageviews: number }[];
  visitors: number;
  pageviews: number;
  products: Ranked[]; // key = product slug
  referrers: Ranked[];
  countries: Ranked[];
  devices: Ranked[];
  events: { name: string; count: number }[] | null; // null = needs Vercel Pro
};

export type TrafficResult = { status: "ok"; data: Traffic } | { status: "no-token" } | { status: "error"; message: string };

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function query(kind: "visits" | "events", by: string, opts: { since: string; until: string; filter?: string; limit?: number }) {
  const url = new URL(`${API}/${kind}/aggregate`);
  url.searchParams.set("projectId", PROJECT_ID);
  url.searchParams.set("teamId", TEAM_ID);
  url.searchParams.set("by", by);
  url.searchParams.set("since", opts.since);
  url.searchParams.set("until", opts.until);
  if (opts.limit) url.searchParams.set("limit", String(opts.limit));
  if (opts.filter) url.searchParams.set("filter", opts.filter);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.VERCEL_ANALYTICS_TOKEN}` } });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new ApiError(res.status, body?.error?.message ?? `Vercel Analytics answered ${res.status}`);
  }
  return ((await res.json()) as { data: Row[] }).data;
}

const ranked = (rows: Row[], dim: string): Ranked[] =>
  rows
    .filter((r) => r[dim] && r[dim] !== "Others")
    .map((r) => ({ key: String(r[dim]), visitors: r.visitors, pageviews: r.pageviews }))
    .sort((a, b) => b.pageviews - a.pageviews || b.visitors - a.visitors);

/** Cached for 15 minutes per hour-rounded window; errors aren't cached. */
async function load(since: string, until: string): Promise<Traffic> {
  "use cache";
  cacheTag("traffic");
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });

  const win = { since, until };
  const [days, devices, products, referrers, countries, events] = await Promise.all([
    query("visits", "day", { ...win, filter: NOT_ADMIN }),
    query("visits", "deviceType", { ...win, filter: NOT_ADMIN }),
    query("visits", "requestPath", { ...win, filter: "startswith(requestPath, '/products/')", limit: 8 }),
    query("visits", "referrerHostname", { ...win, filter: NOT_ADMIN, limit: 6 }),
    query("visits", "country", { ...win, filter: NOT_ADMIN, limit: 6 }),
    query("events", "eventName", { ...win, limit: 10 }).catch((e) => {
      if (e instanceof ApiError && e.status === 402) return null; // custom events need Vercel Pro
      throw e;
    }),
  ]);

  const deviceRanks = ranked(devices, "deviceType");
  return {
    days: days.map((d) => ({ date: String(d.timestamp), visitors: d.visitors, pageviews: d.pageviews })),
    // A visitor is almost always on one device type, so the device split sums to the total.
    visitors: deviceRanks.reduce((n, d) => n + d.visitors, 0),
    pageviews: deviceRanks.reduce((n, d) => n + d.pageviews, 0),
    products: ranked(products, "requestPath").map((r) => ({ ...r, key: r.key.replace(/^\/products\//, "") })),
    referrers: ranked(referrers, "referrerHostname"),
    countries: ranked(countries, "country"),
    devices: deviceRanks,
    events: events ? events.filter((e) => e.eventName && e.eventName !== "Others").map((e) => ({ name: String(e.eventName), count: e.count ?? e.pageviews ?? 0 })) : null,
  };
}

/** The last 30 days (UTC days, today included). */
export async function getTraffic(): Promise<TrafficResult> {
  await connection();
  if (!process.env.VERCEL_ANALYTICS_TOKEN) return { status: "no-token" };
  const hour = 3_600_000;
  const until = new Date(Math.ceil(Date.now() / hour) * hour);
  const since = new Date(until);
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 29);
  try {
    return { status: "ok", data: await load(since.toISOString(), until.toISOString()) };
  } catch (e) {
    const message = e instanceof ApiError && (e.status === 401 || e.status === 403) ? "The Vercel token was refused. Check that it's valid and can read this team." : e instanceof Error ? e.message : "Couldn't load traffic.";
    return { status: "error", message };
  }
}
