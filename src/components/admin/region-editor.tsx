"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveRegions } from "@/app/admin/(panel)/actions";
import { MoneyInput } from "./controls";
import { safely, useToast, useUnsavedGuard } from "./feedback";
import { btnPrimary, btnSecondary, Card, inputCls } from "./ui";

type Region = { name: string; city: string; days: number; fee: number };

const dayLabel = (d: number) => (d === 0 ? "Same day" : d === 1 ? "1 working day" : `${d} working days`);

/** Every region on one page; change what you need, then one Save for all of them. */
export function RegionsEditor({ regions }: { regions: Region[] }) {
  const router = useRouter();
  const toast = useToast();
  const [rows, setRows] = useState(regions);
  const [bad, setBad] = useState<{ name: string; field: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [lastRegions, setLastRegions] = useState(regions);
  if (lastRegions !== regions) {
    setLastRegions(regions);
    setRows(regions);
  }

  const changed = rows.filter((r, i) => r.city !== regions[i]?.city || r.days !== regions[i]?.days || r.fee !== regions[i]?.fee);
  useUnsavedGuard(changed.length > 0 && !pending);
  const set = (i: number, patch: Partial<Region>) => {
    setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    setBad(null);
    setError(null);
  };

  const save = () =>
    start(async () => {
      const res = await safely(() => saveRegions(rows.map((r) => ({ ...r, city: r.city.trim() }))));
      if (res?.error) {
        setError(res.error);
        const [name, field] = Object.entries(("fields" in res && res.fields) || {})[0] ?? [];
        if (name) setBad({ name, field });
        return;
      }
      toast(`Saved ${changed.length} region${changed.length === 1 ? "" : "s"}. Checkout uses the new fees now.`);
      router.refresh();
    });

  return (
    <>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-line">
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-muted">
                <th className="px-4 py-2.5">Region</th>
                <th className="px-2 py-2.5">Main city</th>
                <th className="px-2 py-2.5">Delivery time</th>
                <th className="px-4 py-2.5 pl-2">Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r, i) => {
                const edited = changed.includes(r);
                const isBad = (f: string) => bad?.name === r.name && bad.field === f;
                return (
                  <tr key={r.name} className={edited ? "bg-green-tint/30" : ""}>
                    <th scope="row" className="px-4 py-2.5 text-left text-sm font-bold">
                      {r.name}
                      {edited && <span className="ml-2 text-xs font-semibold text-green">Changed</span>}
                    </th>
                    <td className="px-2 py-2.5">
                      <input aria-label={`Main city in ${r.name}`} value={r.city} onChange={(e) => set(i, { city: e.target.value })} className={`${inputCls}${isBad("city") ? " border-red" : ""}`} />
                    </td>
                    <td className="px-2 py-2.5">
                      <select aria-label={`Delivery time to ${r.name}`} value={r.days} onChange={(e) => set(i, { days: Number(e.target.value) })} className={inputCls}>
                        {[...new Set([0, 1, 2, 3, 4, 5, 6, 7, 10, 14, r.days])].sort((a, b) => a - b).map((d) => (
                          <option key={d} value={d}>
                            {dayLabel(d)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="w-48 px-4 py-2.5 pl-2">
                      <MoneyInput id={`fee-${i}`} value={String(r.fee)} onChange={(d) => set(i, { fee: Number(d) || 0 })} invalid={isBad("fee")} />
                      {r.fee === 0 && <p className="mt-0.5 text-xs font-semibold text-green">Free delivery</p>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <div className="sticky bottom-0 z-20 -mx-4 mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <span className={`mr-auto text-sm ${error ? "font-semibold text-red" : "text-muted"}`} role={error ? "alert" : undefined} aria-live="polite">
          {error ?? (changed.length ? `${changed.length} region${changed.length === 1 ? "" : "s"} changed, not saved yet` : "No unsaved changes")}
        </span>
        {changed.length > 0 && (
          <button type="button" className={btnSecondary} disabled={pending} onClick={() => setRows(regions)}>
            Undo changes
          </button>
        )}
        <button type="button" className={btnPrimary} disabled={pending || !changed.length} onClick={save}>
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </>
  );
}
