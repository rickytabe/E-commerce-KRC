"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ChevronRight, ImagePlus, Pencil, Plus } from "lucide-react";
import { deleteCategory, reorderCategories, saveCategory } from "@/app/admin/(panel)/actions";
import { imgUrl } from "@/lib/catalog";
import { Modal, safely, useConfirm, useToast } from "./feedback";
import { DragHandle, SortableItem, SortableList } from "./sortable";
import { btnDanger, btnPrimary, btnSecondary, Card, Field, inputCls } from "./ui";

export type Cat = { id: string; name: string; image: string; position: number; productCount: number };

/** Categories as a list: drag to change the shop order, click one to edit it. */
export function CategoriesManager({ cats, canDelete }: { cats: Cat[]; canDelete: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [items, setItems] = useState(cats);
  const [editing, setEditing] = useState<Cat | "new" | null>(null);
  const [, start] = useTransition();
  const [lastCats, setLastCats] = useState(cats);
  if (lastCats !== cats) {
    setLastCats(cats);
    setItems(cats);
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-2">Drag the handles to change the order categories appear in on the homepage and in the shop menu.</p>
        <button type="button" className={btnPrimary} onClick={() => setEditing("new")}>
          <Plus className="size-4" aria-hidden /> Add category
        </button>
      </div>
      <Card>
        {items.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted">No categories yet. Add the first one.</p>
        ) : (
          <SortableList
            items={items}
            as="ol"
            label={(c) => c.name}
            className="divide-y divide-line"
            onReorder={(next) => {
              const before = items;
              setItems(next);
              start(async () => {
                const res = await safely(() => reorderCategories(next.map((c) => c.id)));
                if (res?.error) {
                  setItems(before);
                  toast(res.error, { tone: "error" });
                } else {
                  toast("New order saved. The shop shows it now.");
                  router.refresh();
                }
              });
            }}
            render={(c, i) => (
              <SortableItem key={c.id} id={c.id} className="bg-white">
                {(handle) => (
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <DragHandle {...handle} label={`Move ${c.name}`} />
                    <span className="tabular w-5 text-right text-sm text-muted">{i + 1}</span>
                    <button type="button" onClick={() => setEditing(c)} className="flex min-w-0 flex-1 items-center gap-3 rounded-md text-left">
                      <span className="relative size-12 shrink-0 overflow-hidden rounded-md border border-line bg-surface">
                        {c.image && <Image src={imgUrl(c.image, 96)} alt="" fill sizes="48px" className="object-cover" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold hover:text-blue">{c.name}</span>
                        <span className="block text-xs text-muted">
                          {c.productCount} product{c.productCount === 1 ? "" : "s"}
                        </span>
                      </span>
                    </button>
                    <Link href={`/admin/products?category=${c.id}`} className="hidden h-8 items-center gap-0.5 rounded px-2 text-sm font-semibold text-blue hover:bg-blue-tint sm:inline-flex">
                      Products <ChevronRight className="size-4" aria-hidden />
                    </Link>
                    <button type="button" onClick={() => setEditing(c)} className={`${btnSecondary} h-8 px-3`}>
                      <Pencil className="size-3.5" aria-hidden /> Edit
                    </button>
                  </div>
                )}
              </SortableItem>
            )}
          />
        )}
      </Card>
      {editing && <CategoryDialog cat={editing === "new" ? undefined : editing} canDelete={canDelete} onClose={() => setEditing(null)} />}
    </>
  );
}

function CategoryDialog({ cat, canDelete, onClose }: { cat?: Cat; canDelete: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const [name, setName] = useState(cat?.name ?? "");
  const [image, setImage] = useState(cat?.image ?? "");
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; image?: string; form?: string }>({});
  const [pending, start] = useTransition();
  const dirty = name !== (cat?.name ?? "") || image !== (cat?.image ?? "");

  const close = async () => {
    if (dirty && !(await confirm({ title: "Discard your changes?", body: "What you changed in this category hasn't been saved.", confirm: "Discard", cancel: "Keep editing", danger: true }))) return;
    onClose();
  };

  async function upload(file: File) {
    setUploading(true);
    setErrors((e) => ({ ...e, image: undefined }));
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/admin/uploads", { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Upload failed.");
      setImage(json.key);
    } catch (e) {
      setErrors((x) => ({ ...x, image: e instanceof Error ? e.message : "Upload failed." }));
    } finally {
      setUploading(false);
    }
  }

  const save = () => {
    const found: typeof errors = {};
    if (!name.trim()) found.name = "Give the category a name.";
    if (!image) found.image = "Add a photo for the category.";
    setErrors(found);
    if (Object.keys(found).length) return;
    start(async () => {
      const fd = new FormData();
      fd.set("original", cat?.id ?? "");
      fd.set("name", name.trim());
      fd.set("image", image);
      const res = await safely(() => saveCategory(undefined, fd));
      if (res?.error) {
        setErrors("fields" in res && res.fields ? { name: res.fields.name, image: res.fields.image } : { form: res.error });
        return;
      }
      toast(cat ? `“${name.trim()}” saved.` : `“${name.trim()}” added at the end of the list.`);
      router.refresh();
      onClose();
    });
  };

  const remove = async () => {
    if (!cat) return;
    const ok = await confirm({ title: `Delete “${cat.name}”?`, body: "It will disappear from the homepage and shop menu. This can't be undone.", confirm: "Delete category", danger: true });
    if (!ok) return;
    start(async () => {
      const res = await safely(() => deleteCategory(cat.id));
      if (res?.error) return setErrors({ form: res.error });
      toast(`“${cat.name}” deleted.`);
      router.refresh();
      onClose();
    });
  };

  return (
    <Modal title={cat ? `Edit ${cat.name}` : "Add a category"} onClose={close}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
        noValidate
        className="space-y-4 px-5 pb-5"
      >
        <Field label="Name" htmlFor="cat-name" required error={errors.name} hint="As shown in the shop, e.g. Smartwatches.">
          <input
            id="cat-name"
            value={name}
            data-autofocus
            maxLength={60}
            onChange={(e) => {
              setName(e.target.value);
              setErrors((x) => ({ ...x, name: undefined }));
            }}
            aria-invalid={Boolean(errors.name)}
            className={inputCls + (errors.name ? " border-red" : "")}
          />
        </Field>
        <Field label="Photo" required error={errors.image} hint="Square photos look best. Shown on the homepage.">
          <div className="flex items-center gap-4">
            <span className={`relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg border bg-surface ${errors.image ? "border-red" : "border-line"}`}>
              {image ? <Image src={imgUrl(image, 160)} alt="" fill sizes="80px" className="object-cover" /> : <ImagePlus className="size-6 text-muted" aria-hidden />}
            </span>
            <label className={`${btnSecondary} cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue`}>
              {uploading ? "Uploading…" : image ? "Change photo" : "Choose a photo"}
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
          </div>
        </Field>

        {errors.form && (
          <p role="alert" className="text-sm font-semibold text-red">
            {errors.form}
          </p>
        )}

        {cat && canDelete && (
          <div className="rounded-md border border-line bg-surface/60 p-3">
            {cat.productCount > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-2">
                  To delete this category, first move its {cat.productCount} product{cat.productCount === 1 ? "" : "s"} to another category.
                </p>
                <Link href={`/admin/products?category=${cat.id}`} className="text-sm font-semibold text-blue hover:underline">
                  See {cat.productCount === 1 ? "it" : `its ${cat.productCount} products`}
                </Link>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-2">This category has no products, so it can be deleted.</p>
                <button type="button" disabled={pending} onClick={remove} className={`${btnDanger} h-9`}>
                  Delete category
                </button>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btnSecondary} onClick={close}>
            Cancel
          </button>
          <button type="submit" disabled={pending || uploading || (Boolean(cat) && !dirty)} className={btnPrimary}>
            {pending ? "Saving…" : cat ? "Save" : "Add category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
