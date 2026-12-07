/** Order tracking timeline, shared by the customer's order page and the admin order page. */

export const TRACK_FLOW = ["pending_payment", "paid", "packed", "shipped", "delivered"] as const;
export type TrackStatus = (typeof TRACK_FLOW)[number];

export type TrackEvent = { id: number; status: string | null; note: string | null; createdAt: string };

export type TrackStep = { status: TrackStatus; at: string | null; done: boolean; current: boolean };

/**
 * One step per stage of the flow, each with the time it was reached. Times come from the
 * tracking history; orders from before the history existed fall back to the order's own dates.
 */
export function buildTimeline(o: { status: string; createdAt: string; paidAt: string | null; updatedAt: string; events: TrackEvent[] }) {
  const stopped = o.status === "cancelled" || o.status === "refunded";
  const at = TRACK_FLOW.indexOf(o.status as TrackStatus);
  // The furthest stage reached before a cancellation/refund, from the history.
  const reached = stopped
    ? Math.max(0, ...o.events.map((e) => TRACK_FLOW.indexOf(e.status as TrackStatus)), o.paidAt ? 1 : 0)
    : at;

  const steps: TrackStep[] = TRACK_FLOW.map((s, i) => {
    // Latest time this stage was entered (a status set twice by mistake shows the last time).
    const hit = [...o.events].reverse().find((e) => e.status === s)?.createdAt;
    const fallback = s === "pending_payment" ? o.createdAt : s === "paid" ? o.paidAt : i === at ? o.updatedAt : null;
    const done = i <= reached;
    return { status: s, at: done ? (hit ?? fallback) : null, done, current: !stopped && i === at };
  });

  const stoppedAt = stopped ? ([...o.events].reverse().find((e) => e.status === o.status)?.createdAt ?? o.updatedAt) : null;
  /** Updates written for the customer, newest first. */
  const updates = o.events.filter((e) => e.note).reverse();
  return { steps, stopped, stoppedAt, updates };
}
