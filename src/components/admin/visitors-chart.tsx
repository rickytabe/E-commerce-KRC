"use client";

import { useState } from "react";

type Day = { date: string; visitors: number; pageviews: number };

const dayFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fmtDay = (iso: string) => dayFmt.format(new Date(iso));

/** Daily visitors, one bar per day, with a hover/focus tooltip. */
export function VisitorsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const a = active != null ? days[active] : null;

  return (
    <figure className="space-y-2">
      <div className="relative">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2"
          aria-hidden
        >
          <span className="tabular text-[11px] text-muted">{max}</span>
          <span className="h-px flex-1 border-t border-dashed border-line" />
        </div>
        <div
          className="flex h-36 items-end gap-[2px] border-b border-line pt-4"
          onMouseLeave={() => setActive(null)}
          role="img"
          aria-label={`Daily visitors over the last ${days.length} days, peaking at ${max}.`}
        >
          {days.map((d, i) => (
            <div
              key={d.date}
              className="relative flex h-full flex-1 items-end"
              onMouseEnter={() => setActive(i)}
            >
              <div
                className={`w-full rounded-t-[4px] ${d.visitors ? (active === i ? "bg-green-hover" : "bg-green") : "bg-line"}`}
                style={{
                  height: d.visitors
                    ? `${Math.max(4, (d.visitors / max) * 100)}%`
                    : "2px",
                }}
              />
            </div>
          ))}
        </div>
        {a && active != null && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full rounded-md border border-line bg-white px-2.5 py-1.5 text-xs shadow-[0_8px_24px_-8px_rgb(17_19_24/0.25)]"
            style={{ left: `${((active + 0.5) / days.length) * 100}%` }}
          >
            <p className="font-semibold">{fmtDay(a.date)}</p>
            <p className="tabular text-ink-2">
              {a.visitors} visitor{a.visitors === 1 ? "" : "s"} · {a.pageviews}{" "}
              page view{a.pageviews === 1 ? "" : "s"}
            </p>
          </div>
        )}
      </div>
      <figcaption className="flex justify-between text-[11px] text-muted">
        <span>{days[0] && fmtDay(days[0].date)}</span>
        <span>Today</span>
      </figcaption>
      {/* Tables ignore sr-only's 1px height, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>Daily visitors</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>Visitors</th>
              <th>Page views</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d) => (
              <tr key={d.date}>
                <td>{fmtDay(d.date)}</td>
                <td>{d.visitors}</td>
                <td>{d.pageviews}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
