"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect } from "react";
import { saveRegion } from "@/app/admin/(panel)/actions";
import { btnSecondary, inputCls } from "./ui";

type Region = { name: string; city: string; days: number; fee: number };

export function RegionEditor({ region }: { region: Region }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveRegion, undefined);
  useEffect(() => {
    if (state?.ok) router.refresh();
  }, [state, router]);
  const id = (f: string) => `${region.name}-${f}`;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid items-end gap-3 px-4 py-3 sm:grid-cols-[140px_1fr_110px_150px_auto]"
      noValidate
    >
      <input type="hidden" name="name" value={region.name} />
      <p className="text-sm font-bold sm:pb-2">{region.name}</p>
      <div className="space-y-1">
        <label htmlFor={id("city")} className="block text-xs font-semibold text-ink-2">Main city</label>
        <input id={id("city")} name="city" defaultValue={region.city} className={inputCls} />
      </div>
      <div className="space-y-1">
        <label htmlFor={id("days")} className="block text-xs font-semibold text-ink-2">Working days</label>
        <input id={id("days")} name="days" type="number" inputMode="numeric" min={0} max={60} defaultValue={region.days} className={`${inputCls} tabular`} />
      </div>
      <div className="space-y-1">
        <label htmlFor={id("fee")} className="block text-xs font-semibold text-ink-2">Fee (FCFA)</label>
        <input id={id("fee")} name="fee" type="number" inputMode="numeric" min={0} step={100} defaultValue={region.fee} className={`${inputCls} tabular`} />
      </div>
      <div className="flex items-center gap-2">
        <button disabled={pending} className={btnSecondary}>
          {pending ? "Saving…" : "Save"}
        </button>
        {state?.ok && !pending && <span role="status" className="text-sm font-semibold text-green">Saved</span>}
      </div>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red sm:col-span-5">
          {state.error}
        </p>
      )}
    </form>
  );
}
