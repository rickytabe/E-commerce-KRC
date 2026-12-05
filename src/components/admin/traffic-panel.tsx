import Link from "next/link";
import { Card } from "./ui";
import { compact, fmtDay, niceTicks } from "./chart-utils";
import { DailyBars } from "./visitors-chart";
import type { Ranked, TrafficResult } from "@/lib/server/traffic";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
};
const deviceName: Record<string, string> = { mobile: "phone", desktop: "computer", tablet: "tablet" };
const eventName: Record<string, string> = {
  add_to_cart: "Added to cart",
  wishlist_add: "Saved to wishlist",
  search: "Searches",
  newsletter_signup: "Newsletter sign-ups",
  set_language: "Language changes",
};

/** Friendly names for the places KRC's visitors actually come from. */
function sourceName(host: string) {
  const h = host.replace(/^(www|m|l|lm|web)\./, "");
  if (/(^|\.)facebook\.com$|^fb\.me$/.test(h)) return "Facebook";
  if (/(^|\.)instagram\.com$/.test(h)) return "Instagram";
  if (/(^|\.)whatsapp\.(com|net)$|^wa\.me$/.test(h)) return "WhatsApp";
  if (/(^|\.)google\./.test(h)) return "Google search";
  if (/(^|\.)bing\.com$/.test(h)) return "Bing search";
  if (/(^|\.)tiktok\.com$/.test(h)) return "TikTok";
  if (/^t\.co$|(^|\.)(x|twitter)\.com$/.test(h)) return "X (Twitter)";
  return h;
}
/** Vercel's own pages and the shop linking to itself aren't real sources. */
const internalSource = (host: string) => /(^|\.)vercel\.(com|app)$/.test(host) || /krc/i.test(host);

const views = (n: number) => `${n.toLocaleString("fr-FR")} view${n === 1 ? "" : "s"}`;

function RankList({ title, rows, label, empty, href }: { title: string; rows: Ranked[]; label: (r: Ranked) => string; empty: string; href?: (r: Ranked) => string }) {
  const top = rows.slice(0, 5);
  const max = Math.max(1, ...top.map((r) => r.pageviews));
  return (
    <div className="min-w-0">
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {top.length === 0 ? (
        <p className="py-1.5 text-sm text-muted">{empty}</p>
      ) : (
        <ol>
          {top.map((r) => {
            const body = (
              <>
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate">{label(r)}</span>
                  <span className="shrink-0 text-xs text-ink-2">{views(r.pageviews)}</span>
                </span>
                <span className="mt-1 block h-1.5 rounded-full bg-surface" aria-hidden>
                  <span className="block h-1.5 rounded-full bg-green" style={{ width: `${(r.pageviews / max) * 100}%` }} />
                </span>
              </>
            );
            return (
              <li key={r.key} className="text-sm">
                {href ? (
                  <Link href={href(r)} className="-mx-2 block rounded px-2 py-1.5 hover:bg-surface/60">
                    {body}
                  </Link>
                ) : (
                  <div className="py-1.5">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

export function TrafficPanel({ result, productNames }: { result: TrafficResult; productNames: Map<string, { id: string; name: string }> }) {
  if (result.status !== "ok") {
    const detail =
      result.status === "no-token" ? "Add a Vercel access token to the project's environment variables as VERCEL_ANALYTICS_TOKEN, then redeploy." : result.detail;
    return (
      <Card title="Shop visitors" className="mt-5">
        <div className="space-y-2 px-4 py-4 text-sm text-ink-2">
          <p>
            {result.status === "no-token" ? "Visitor numbers aren't switched on yet." : result.message} Sales, orders and stock above are not affected.
            {detail && " If this lasts more than a day, tell whoever looks after the website."}
          </p>
          {detail && (
            <details className="text-xs">
              <summary className="cursor-pointer font-semibold text-blue">Details for whoever looks after the website</summary>
              <p className="mt-1.5 max-w-prose">{detail}</p>
            </details>
          )}
        </div>
      </Card>
    );
  }

  const t = result.data;
  const deviceSplit = t.devices
    .filter((d) => d.visitors > 0)
    .map((d) => `${Math.round((d.visitors / Math.max(1, t.visitors)) * 100)}% on a ${deviceName[d.key] ?? d.key}`)
    .join(", ");
  const sources = t.referrers.filter((r) => !internalSource(r.key));
  const firstDay = t.days.findIndex((d) => d.visitors > 0);
  const daysWithData = t.days.filter((d) => d.visitors > 0).length;
  const ticks = niceTicks(Math.max(...t.days.map((d) => d.visitors)));

  return (
    <Card title="Shop visitors · last 30 days" className="mt-5" actions={<span className="text-xs text-muted">Updates every 15 min</span>}>
      <div className="grid gap-x-8 gap-y-5 p-4 lg:grid-cols-[200px_minmax(0,1fr)]">
        <dl className="flex flex-wrap gap-x-8 gap-y-4 lg:flex-col">
          <div>
            <dt className="text-sm text-muted">Visitors</dt>
            <dd className="text-3xl font-bold tracking-tight">{t.visitors.toLocaleString("fr-FR")}</dd>
            {deviceSplit && <dd className="text-xs text-ink-2">{deviceSplit}</dd>}
          </div>
          <div>
            <dt className="text-sm text-muted">Pages viewed</dt>
            <dd className="text-3xl font-bold tracking-tight">{t.pageviews.toLocaleString("fr-FR")}</dd>
            <dd className="text-xs text-ink-2">{t.visitors ? (t.pageviews / t.visitors).toFixed(1) : "0"} per visitor</dd>
          </div>
        </dl>
        <div className="min-w-0">
          <DailyBars
            label="Visitors per day, last 30 days"
            unit="Visitors"
            ticks={ticks}
            tickLabels={ticks.map((v) => (v === 0 ? "0" : compact(v)))}
            bars={t.days.map((d) => ({
              date: d.date,
              value: d.visitors,
              tip: d.visitors ? `${d.visitors} visitor${d.visitors === 1 ? "" : "s"} · ${views(d.pageviews)}` : "No visitors",
            }))}
          />
          {firstDay >= 0 && daysWithData < 4 && (
            <p className="mt-2 text-xs text-muted">Counting started {fmtDay(t.days[firstDay].date)}. The chart fills in day by day.</p>
          )}
        </div>
      </div>
      <div className="grid gap-x-8 gap-y-5 border-t border-line p-4 md:grid-cols-3">
        <RankList
          title="Most viewed products"
          rows={t.products}
          label={(r) => productNames.get(r.key)?.name ?? r.key}
          href={(r) => {
            const p = productNames.get(r.key);
            return p ? `/admin/products/${encodeURIComponent(p.id)}` : `/products/${r.key}`;
          }}
          empty="No product views yet."
        />
        <RankList title="Where visitors come from" rows={sources} label={(r) => sourceName(r.key)} empty="Mostly people typing the address or using a saved link." />
        <RankList title="Countries" rows={t.countries} label={(r) => countryName(r.key)} empty="No visits yet." />
      </div>
      <div className="border-t border-line px-4 py-3 text-sm">
        {t.events === null ? (
          <p className="text-muted">Searches, add-to-cart and wishlist counts are being recorded. Showing them here needs a paid Vercel plan.</p>
        ) : t.events.length === 0 ? (
          <p className="text-ink-2">No searches or add-to-cart actions yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {t.events.map((e) => (
              <li key={e.name}>
                <span className="text-ink-2">{eventName[e.name] ?? e.name}</span> <span className="font-semibold">{e.count.toLocaleString("fr-FR")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
