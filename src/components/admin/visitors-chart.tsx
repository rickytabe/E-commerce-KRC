"use client";

import { useState } from "react";
import { fmtDay } from "./chart-utils";

export type Bar = { date: string; value: number; tip: string };

/**
 * One column per day with a solid hairline grid, a three-tick axis and a
 * tooltip on hover or keyboard focus (arrow keys move between days). Tick
 * labels and tooltip text arrive already formatted, so the same chart shows
 * visitors or money. A hidden table carries every value for screen readers.
 */
export function DailyBars({ bars, ticks, tickLabels, label, unit, height = "h-40" }: { bars: Bar[]; ticks: number[]; tickLabels: string[]; label: string; unit: string; height?: "h-40" | "fill" }) {
  const [active, setActive] = useState<number | null>(null);
  const top = ticks[ticks.length - 1] || 1;
  const a = active != null ? bars[active] : null;
  // "fill" grows with its card (at least h-40); otherwise a fixed height.
  const fill = height === "fill";
  const box = fill ? "flex-1 min-h-40" : height;

  return (
    <figure className={`min-w-0 ${fill ? "flex flex-1 flex-col" : ""}`}>
      <div className={`flex gap-2 ${fill ? "flex-1" : ""}`}>
        {/* Axis labels, aligned to the gridlines. */}
        <div className={`tabular relative ${fill ? "mb-[22px]" : height} w-12 shrink-0 text-right text-xs text-muted`} aria-hidden>
          {ticks.map((t, i) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / top) * 100}%` }}>
              {tickLabels[i]}
            </span>
          ))}
        </div>
        <div className="relative flex min-w-0 flex-1 flex-col">
          {/* Gridlines share the plot box with the bars, so they line up with the axis labels. */}
          <div className={`relative ${box}`}>
            {ticks.map((t) => (
              <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-line" style={{ top: `${100 - (t / top) * 100}%` }} aria-hidden />
            ))}
            <div
              className="relative flex h-full items-end gap-[2px] rounded-sm outline-offset-4"
              role="group"
              aria-label={`${label}. Use the left and right arrow keys to read each day.`}
              tabIndex={0}
              onMouseLeave={() => setActive(null)}
              onBlur={() => setActive(null)}
              onFocus={() => setActive((v) => v ?? bars.length - 1)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
                e.preventDefault();
                setActive((v) => {
                  const cur = v ?? bars.length - 1;
                  if (e.key === "Home") return 0;
                  if (e.key === "End") return bars.length - 1;
                  return Math.min(bars.length - 1, Math.max(0, cur + (e.key === "ArrowLeft" ? -1 : 1)));
                });
              }}
            >
              {bars.map((d, i) => (
                <div
                  key={d.date}
                  className="flex h-full flex-1 items-end justify-center"
                  onMouseEnter={() => setActive(i)}
                  onPointerDown={(e) => e.pointerType !== "mouse" && setActive(i)}
                >
                  <div
                    className={`w-full max-w-6 rounded-t-[4px] transition-colors duration-150 ${d.value ? (active === i ? "bg-green-hover" : active == null ? "bg-green" : "bg-green/45") : ""}`}
                    style={{ height: d.value ? `max(3px, ${(d.value / top) * 100}%)` : 0 }}
                  />
                </div>
              ))}
            </div>
          </div>
          {a && active != null && (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-y-[calc(100%+6px)] whitespace-nowrap rounded-md border border-line bg-white px-2.5 py-1.5 text-xs shadow-[0_8px_24px_-8px_rgb(17_19_24/0.25)]"
              style={{
                left: `${((active + 0.5) / bars.length) * 100}%`,
                transform: `translateX(${active < bars.length * 0.15 ? "-10%" : active > bars.length * 0.85 ? "-90%" : "-50%"})`,
              }}
              aria-live="polite"
            >
              <p className="font-semibold">{active === bars.length - 1 ? "Today" : fmtDay(a.date)}</p>
              <p className="text-ink-2">{a.tip}</p>
            </div>
          )}
          <figcaption className="mt-1.5 flex justify-between text-xs text-muted">
            <span>{bars[0] && fmtDay(bars[0].date)}</span>
            <span>Today</span>
          </figcaption>
        </div>
      </div>
      {/* Tables ignore sr-only's 1px height, so the wrapper does the hiding. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th>Day</th>
              <th>{unit}</th>
            </tr>
          </thead>
          <tbody>
            {bars.map((d) => (
              <tr key={d.date}>
                <td>{fmtDay(d.date)}</td>
                <td>{d.tip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
