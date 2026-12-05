/* Shared by server pages and the client chart (a "use client" module's
   functions can't be called from the server, so these live apart). */

const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
export const fmtDay = (iso: string) => dayFmt.format(new Date(`${iso.slice(0, 10)}T00:00:00Z`));

/** Three axis ticks (0, step, 2×step) whose top clears `max` with a clean step. */
export function niceTicks(max: number) {
  if (max <= 0) return [0, 1, 2];
  const raw = max / 2;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  return [0, step, step * 2];
}

/** 1 200 → "1.2K", 3 500 000 → "3.5M": short numbers for an axis. */
export function compact(n: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}
