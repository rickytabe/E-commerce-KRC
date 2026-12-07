"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { postOrderUpdate, setOrderStatus } from "@/app/admin/(panel)/actions";
import { buildTimeline, TRACK_FLOW as FLOW, type TrackEvent } from "@/lib/order-tracking";
import { safely, useConfirm, useToast } from "./feedback";
import { btnDanger, btnPrimary, btnSecondary, fmtDate, inputCls, orderStatusLabel } from "./ui";

const NEXT_LABEL: Record<string, string> = {
  pending_payment: "Mark as paid",
  paid: "Mark as packed",
  packed: "Mark as shipped",
  shipped: "Mark as delivered",
};
const STEP_LABEL: Record<string, string> = {
  pending_payment: "Placed",
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
};

/**
 * The next sensible step is one big button; cancelling and refunding are kept
 * apart (and ask first). Fixing a mistake is possible under "Change status".
 */
export function OrderStatusControl({
  id,
  reference,
  status,
  canRefund,
  createdAt,
  paidAt,
  updatedAt,
  events,
}: {
  id: string;
  reference: string;
  status: string;
  canRefund: boolean;
  createdAt: string;
  paidAt: string | null;
  updatedAt: string;
  events: TrackEvent[];
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [manual, setManual] = useState(status);
  const [note, setNote] = useState("");
  const timeline = buildTimeline({ status, createdAt, paidAt, updatedAt, events });

  const go = (to: string, undo = true) =>
    start(async () => {
      const from = status;
      const res = await safely(() => setOrderStatus(id, to, undo ? note : undefined));
      if (res?.error) return toast(res.error, { tone: "error" });
      if (undo) setNote("");
      router.refresh();
      toast(`Order ${reference}: ${orderStatusLabel[to].toLowerCase()}.`, undo ? { action: { label: "Undo", run: () => go(from, false) } } : undefined);
    });

  const post = () =>
    start(async () => {
      const res = await safely(() => postOrderUpdate(id, note));
      if (res?.error) return toast(res.error, { tone: "error" });
      setNote("");
      router.refresh();
      toast("Update posted. The customer sees it on their order page.");
    });

  const at = FLOW.indexOf(status as (typeof FLOW)[number]);
  const stopped = status === "cancelled" || status === "refunded";
  const next = NEXT_LABEL[status];
  const flowNext = at >= 0 ? FLOW[at + 1] : undefined;

  return (
    <div className="space-y-4">
      <ol className="space-y-0">
        {FLOW.map((s, i) => {
          const step = timeline.steps[i];
          const done = step.done;
          const current = step.current;
          const when = step.at;
          return (
            <li key={s} className="relative flex gap-3 pb-4 last:pb-0">
              {i < FLOW.length - 1 && <span aria-hidden className={`absolute left-[11px] top-6 h-[calc(100%-24px)] w-0.5 ${done && i < at ? "bg-green" : "bg-line"}`} />}
              <span
                aria-hidden
                className={`relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 ${done ? "border-green bg-green text-white" : "border-line bg-white"}`}
              >
                {done && <Check className="size-3.5" strokeWidth={3} />}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className={`text-sm ${current ? "font-bold" : done ? "font-semibold" : "text-muted"}`}>
                  {STEP_LABEL[s]}
                  <span className="sr-only">{done ? " (done)" : " (not yet)"}</span>
                </p>
                {done && when && <p className="text-xs text-muted">{fmtDate(when)}</p>}
              </div>
            </li>
          );
        })}
      </ol>

      {stopped && (
        <p className={`rounded-md px-3 py-2 text-sm font-semibold ${status === "refunded" ? "bg-red-tint text-red" : "bg-surface text-ink-2"}`}>
          {status === "refunded" ? "Refunded" : "Cancelled"} on {fmtDate(timeline.stoppedAt ?? updatedAt)}.
        </p>
      )}

      {!stopped && (
        <div className="space-y-2">
          <label htmlFor="track-note" className="block text-sm font-semibold">
            Update for the customer <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            id="track-note"
            rows={2}
            maxLength={280}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Left Guangzhou by air · Arrived at our Douala warehouse · Driver will call before 2 pm"
            className={`${inputCls} h-auto py-2`}
          />
          <p className="text-xs text-muted">Shown on the customer&apos;s tracking page. Sent with the next step, or on its own with Post update.</p>
          {note.trim().length >= 3 && (
            <button type="button" disabled={pending} onClick={post} className={`${btnSecondary} w-full`}>
              Post update only
            </button>
          )}
        </div>
      )}

      {next && flowNext && (
        <button type="button" disabled={pending} onClick={() => go(flowNext)} className={`${btnPrimary} w-full`}>
          {pending ? "Saving…" : next}
        </button>
      )}

      <div className="flex flex-wrap gap-2">
        {!stopped && status !== "delivered" && (
          <button
            type="button"
            disabled={pending}
            className={`${btnDanger} h-9 flex-1 whitespace-nowrap`}
            onClick={async () => {
              if (await confirm({ title: `Cancel order ${reference}?`, body: "The customer's order will be marked as cancelled. If they already paid, refund them separately.", confirm: "Cancel order", cancel: "Keep order", danger: true }))
                go("cancelled");
            }}
          >
            Cancel order
          </button>
        )}
        {canRefund && at >= 1 && (
          <button
            type="button"
            disabled={pending}
            className={`${btnSecondary} h-9 flex-1 whitespace-nowrap`}
            onClick={async () => {
              if (await confirm({ title: `Mark order ${reference} as refunded?`, body: "Do this after the money has been sent back to the customer. The dashboard doesn't send the refund itself.", confirm: "Mark as refunded", danger: true }))
                go("refunded");
            }}
          >
            Mark as refunded
          </button>
        )}
      </div>

      {timeline.updates.length > 0 && (
        <div>
          <p className="mb-1.5 text-sm font-semibold">Updates sent</p>
          <ul className="space-y-2">
            {timeline.updates.map((u) => (
              <li key={u.id} className="rounded-md bg-surface px-3 py-2 text-sm">
                <p className="text-ink">{u.note}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {fmtDate(u.createdAt)}
                  {u.status && ` · ${orderStatusLabel[u.status]}`}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <details className="group rounded-md border border-line">
        <summary className="cursor-pointer list-none px-3 py-2 text-sm font-semibold text-ink-2 hover:text-ink">
          Change status by hand <span className="text-xs font-normal text-muted">(to fix a mistake)</span>
        </summary>
        <div className="flex gap-2 border-t border-line p-3">
          <select aria-label="Status" value={manual} onChange={(e) => setManual(e.target.value)} className={inputCls}>
            {Object.entries(orderStatusLabel).map(([v, l]) => (
              <option key={v} value={v} disabled={v === "refunded" && !canRefund && status !== "refunded"}>
                {l}
              </option>
            ))}
          </select>
          <button type="button" disabled={pending || manual === status} className={btnSecondary} onClick={() => go(manual)}>
            Save
          </button>
        </div>
      </details>
    </div>
  );
}
