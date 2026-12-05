"use client";

import { useState, useTransition } from "react";
import { deleteProduct } from "@/app/admin/(panel)/actions";
import { safely, useConfirm } from "./feedback";
import { btnDanger } from "./ui";

export function DeleteProduct({ id, name, orderCount }: { id: string; name: string; orderCount: number }) {
  const confirm = useConfirm();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  if (orderCount > 0) {
    return (
      <p className="text-sm text-ink-2">
        This product is in {orderCount} order{orderCount === 1 ? "" : "s"}, so it can&apos;t be deleted. Turn off <span className="font-semibold">Show in the shop</span> above to hide it instead.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink-2">Deleting removes the product and its photos for good. To keep it for later, hide it instead.</p>
      <button
        type="button"
        disabled={pending}
        className={btnDanger}
        onClick={async () => {
          const ok = await confirm({
            title: `Delete “${name}”?`,
            body: "It will be removed from the shop and the dashboard. This can't be undone.",
            confirm: "Delete product",
            danger: true,
          });
          if (!ok) return;
          start(async () => {
            const res = await safely(() => deleteProduct(id));
            if (res?.error) setError(res.error);
          });
        }}
      >
        {pending ? "Deleting…" : "Delete product"}
      </button>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red">
          {error}
        </p>
      )}
    </div>
  );
}
