"use client";

import { useState, useTransition } from "react";
import { deleteProduct } from "@/app/admin/(panel)/actions";
import { btnDanger } from "./ui";

export function DeleteProduct({ id, name, orderCount }: { id: string; name: string; orderCount: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (orderCount > 0) {
    return <p className="text-sm text-muted">In {orderCount} order{orderCount === 1 ? "" : "s"}, so it can be hidden but not deleted.</p>;
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        disabled={pending}
        className={btnDanger}
        onClick={() => {
          if (!confirm(`Delete "${name}" permanently? This can't be undone. To keep it for later, hide it instead.`)) return;
          start(async () => {
            const res = await deleteProduct(id);
            if (res?.error) setError(res.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete product"}
      </button>
      {error && <p className="text-sm text-red">{error}</p>}
    </div>
  );
}
