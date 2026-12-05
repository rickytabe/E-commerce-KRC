import { Card, TextLink } from "./ui";
import { VisitorsChart } from "./visitors-chart";
import type { Ranked, TrafficResult } from "@/lib/server/traffic";

const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => {
  try {
    return countryNames.of(code) ?? code;
  } catch {
    return code;
  }
};
const deviceName: Record<string, string> = { mobile: "Phone", desktop: "Computer", tablet: "Tablet" };
const eventName: Record<string, string> = {
  add_to_cart: "Added to cart",
  wishlist_add: "Saved to wishlist",
  search: "Searches",
  newsletter_signup: "Newsletter sign-ups",
  set_language: "Language changes",
};

function RankList({ title, rows, label, empty, href }: { title: string; rows: Ranked[]; label: (r: Ranked) => string; empty: string; href?: (r: Ranked) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.pageviews));
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((r) => (
            <li key={r.key} className="text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate">{href ? <TextLink href={href(r)}>{label(r)}</TextLink> : label(r)}</span>
                <span className="tabular shrink-0 text-ink-2" title={`${r.visitors} visitor${r.visitors === 1 ? "" : "s"}`}>
                  {r.pageviews}
                </span>
              </div>
              <div className="mt-1 h-1 rounded-full bg-surface" aria-hidden>
                <div className="h-1 rounded-full bg-green" style={{ width: `${(r.pageviews / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function TrafficPanel({ result, productNames }: { result: TrafficResult; productNames: Map<string, { id: string; name: string }> }) {
  if (result.status !== "ok") {
    return (
      <Card title="Shop traffic" className="mt-5">
        <p className="px-4 py-4 text-sm text-ink-2">
          {result.status === "no-token" ? (
            <>
              Visitors and page views come from Vercel Web Analytics. Add a Vercel access token as{" "}
              <code className="rounded bg-surface px-1">VERCEL_ANALYTICS_TOKEN</code> to show them here.
            </>
          ) : (
            <>Couldn&apos;t load traffic right now: {result.message}</>
          )}{" "}
          They&apos;re also in the{" "}
          <a href="https://vercel.com/dashboard" target="_blank" rel="noreferrer" className="font-semibold text-blue hover:underline">
            Vercel dashboard
          </a>{" "}
          under Analytics.
        </p>
      </Card>
    );
  }

  const t = result.data;
  const deviceSplit = t.devices
    .filter((d) => d.visitors > 0)
    .map((d) => `${Math.round((d.visitors / Math.max(1, t.visitors)) * 100)}% ${(deviceName[d.key] ?? d.key).toLowerCase()}`)
    .join(" · ");

  return (
    <Card title="Shop traffic · last 30 days" className="mt-5" actions={<span className="text-xs text-muted">Vercel Web Analytics, updated every 15 min</span>}>
      <div className="grid gap-6 p-4 lg:grid-cols-[220px_1fr]">
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-1 lg:content-start">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Visitors</dt>
            <dd className="tabular text-3xl font-bold tracking-tight">{t.visitors.toLocaleString("fr-FR")}</dd>
            {deviceSplit && <dd className="text-xs text-ink-2">{deviceSplit}</dd>}
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">Page views</dt>
            <dd className="tabular text-3xl font-bold tracking-tight">{t.pageviews.toLocaleString("fr-FR")}</dd>
            <dd className="text-xs text-ink-2">{t.visitors ? (t.pageviews / t.visitors).toFixed(1) : "0"} per visitor</dd>
          </div>
        </dl>
        <VisitorsChart days={t.days} />
      </div>
      <div className="grid gap-6 border-t border-line p-4 md:grid-cols-3">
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
        <RankList title="Where visitors come from" rows={t.referrers} label={(r) => r.key.replace(/^www\./, "")} empty="Mostly direct visits so far." />
        <RankList title="Countries" rows={t.countries} label={(r) => countryName(r.key)} empty="No visits yet." />
      </div>
      <div className="border-t border-line px-4 py-3 text-sm">
        {t.events === null ? (
          <p className="text-ink-2">Searches, add-to-cart and wishlist counts are recorded but need a Vercel Pro plan to read.</p>
        ) : t.events.length === 0 ? (
          <p className="text-ink-2">No searches or add-to-cart actions yet.</p>
        ) : (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {t.events.map((e) => (
              <li key={e.name}>
                <span className="text-ink-2">{eventName[e.name] ?? e.name}</span> <span className="tabular font-semibold">{e.count}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
