"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { setOrderStatus } from "@/app/admin/(panel)/actions";
import { safely, useConfirm, useToast } from "./feedback";
import { btnDanger, btnPrimary, btnSecondary, fmtDate, inputCls, orderStatusLabel } from "./ui";

const FLOW = ["pending_payment", "paid", "packed", "shipped", "delivered"] as const;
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
}: {
  id: string;
  reference: string;
  status: string;
  canRefund: boolean;
  createdAt: string;
  paidAt: string | null;
  updatedAt: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [manual, setManual] = useState(status);

  const go = (to: string, undo = true) =>
    start(async () => {
      const from = status;
      const res = await safely(() => setOrderStatus(id, to));
      if (res?.error) return toast(res.error, { tone: "error" });
      router.refresh();
      toast(`Order ${reference}: ${orderStatusLabel[to].toLowerCase()}.`, undo ? { action: { label: "Undo", run: () => go(from, false) } } : undefined);
    });

  const at = FLOW.indexOf(status as (typeof FLOW)[number]);
  const stopped = status === "cancelled" || status === "refunded";
  const next = NEXT_LABEL[status];
  const flowNext = at >= 0 ? FLOW[at + 1] : undefined;

  return (
    <div className="space-y-4">
      <ol className="space-y-0">
        {FLOW.map((s, i) => {
          const done = !stopped && i <= at;
          const current = !stopped && i === at;
          const when = s === "pending_payment" ? createdAt : s === "paid" ? paidAt : current ? updatedAt : null;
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
        <p className={`rounded-md px-3 py-2 text-sm font-semibold ${status === "refunded" ? "bg-[#fbe9e7] text-red" : "bg-surface text-ink-2"}`}>
          {status === "refunded" ? "Refunded" : "Cancelled"} on {fmtDate(updatedAt)}.
        </p>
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
