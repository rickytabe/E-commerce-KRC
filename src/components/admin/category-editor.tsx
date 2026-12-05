"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { deleteCategory, saveCategory } from "@/app/admin/(panel)/actions";
import { imgUrl } from "@/lib/catalog";
import { btnDanger, btnPrimary, btnSecondary, inputCls } from "./ui";

type Cat = {
  id: string;
  name: string;
  image: string;
  position: number;
  productCount: number;
};

/** One category: a row of fields that saves on its own. Pass no `cat` for the "add" row. */
export function CategoryEditor({
  cat,
  nextPosition = 0,
  canDelete = false,
}: {
  cat?: Cat;
  nextPosition?: number;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveCategory, undefined);
  const [image, setImage] = useState(cat?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const isNew = !cat;

  useEffect(() => {
    if (!state?.ok) return;
    if (isNew) {
      formRef.current?.reset();
      setImage("");
    }
    router.refresh();
  }, [state, isNew, router]);

  async function upload(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      setImage(json.key);
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const error = state?.error ?? uploadError ?? deleteError;
  const fieldId = (f: string) => `${cat?.id ?? "new"}-${f}`;

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="grid gap-3 px-4 py-4 sm:grid-cols-[64px_1fr] sm:items-start"
      noValidate
    >
      <div className="relative size-16 overflow-hidden rounded-md border border-line bg-surface">
        {image && (
          <Image
            src={imgUrl(image, 128)}
            alt=""
            fill
            sizes="64px"
            className="object-cover"
          />
        )}
      </div>
      <div className="space-y-3">
        <input type="hidden" name="original" value={cat?.id ?? ""} />
        <input type="hidden" name="image" value={image} />
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_88px]">
          <div className="space-y-1">
            <label
              htmlFor={fieldId("name")}
              className="block text-xs font-semibold text-ink-2"
            >
              Name
            </label>
            <input
              id={fieldId("name")}
              name="name"
              defaultValue={cat?.name}
              required
              className={inputCls}
              placeholder="e.g. Smartwatches"
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor={fieldId("id")}
              className="block text-xs font-semibold text-ink-2"
            >
              Code (in the web address)
            </label>
            <input
              id={fieldId("id")}
              name="id"
              defaultValue={cat?.id}
              className={`${inputCls} font-mono`}
              placeholder={isNew ? "made from the name" : undefined}
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor={fieldId("position")}
              className="block text-xs font-semibold text-ink-2"
            >
              Order
            </label>
            <input
              id={fieldId("position")}
              name="position"
              type="number"
              inputMode="numeric"
              defaultValue={cat?.position ?? nextPosition}
              className={`${inputCls} tabular`}
            />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={`${btnSecondary} cursor-pointer`}>
            {uploading ? "Uploading…" : image ? "Change photo" : "Upload photo"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) upload(f);
                e.target.value = "";
              }}
            />
          </label>
          <button disabled={pending || uploading} className={btnPrimary}>
            {pending ? "Saving…" : isNew ? "Add category" : "Save"}
          </button>
          {cat && (
            <>
              <span className="text-xs text-muted">
                {cat.productCount} product{cat.productCount === 1 ? "" : "s"}
              </span>
              {canDelete && (
                <button
                  type="button"
                  disabled={deleting}
                  className={`${btnDanger} ml-auto`}
                  onClick={() => {
                    if (cat.productCount > 0) {
                      setDeleteError(
                        `Move or delete its ${cat.productCount} product${cat.productCount === 1 ? "" : "s"} first.`,
                      );
                      return;
                    }
                    if (!confirm(`Delete the category "${cat.name}"?`)) return;
                    startDelete(async () => {
                      const res = await deleteCategory(cat.id);
                      if (res?.error) setDeleteError(res.error);
                      else router.refresh();
                    });
                  }}
                >
                  Delete
                </button>
              )}
            </>
          )}
          {state?.ok && !isNew && !pending && (
            <span role="status" className="text-sm font-semibold text-green">
              Saved
            </span>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-red">
            {error}
          </p>
        )}
      </div>
    </form>
  );
}
