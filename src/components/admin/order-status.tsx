"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setOrderStatus } from "@/app/admin/(panel)/actions";
import { btnPrimary, inputCls, orderStatusLabel } from "./ui";

export function OrderStatusControl({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      <label htmlFor="status" className="block text-sm font-semibold">
        Update status
      </label>
      <div className="flex gap-2">
        <select id="status" value={value} onChange={(e) => setValue(e.target.value)} className={inputCls}>
          {Object.entries(orderStatusLabel).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending || value === status}
          className={btnPrimary}
          onClick={() =>
            start(async () => {
              const res = await setOrderStatus(id, value);
              setMsg(res?.error ?? "Status updated.");
              router.refresh();
            })
          }
        >
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
      {msg && (
        <p role="status" className="text-sm text-ink-2">
          {msg}
        </p>
      )}
    </div>
  );
}
