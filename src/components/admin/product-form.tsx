"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { saveProduct, type FormState } from "@/app/admin/(panel)/actions";
import { btnPrimary, btnSecondary, Card, Field, inputCls, textareaCls } from "./ui";
import { PhotoManager, type Photo } from "./photo-manager";

export type ProductFormValues = {
  id?: string;
  name: string;
  slug: string;
  brand: string;
  categoryId: string;
  condition: "new" | "refurbished";
  grade: string;
  price: string;
  was: string;
  stock: string;
  warrantyMonths: string;
  position: string;
  description: string;
  highlights: string;
  specs: string;
  colors: string;
  options: string;
  tiers: string;
  dealEndsAt: string;
  bestseller: boolean;
  active: boolean;
  images: Photo[];
};

export function ProductForm({ initial, categories }: { initial: ProductFormValues; categories: { id: string; name: string }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  const [images, setImages] = useState<Photo[]>(initial.images);
  const [name, setName] = useState(initial.name);
  const alertRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (state?.error) alertRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [state]);
  const err = (f: string) => state?.fields?.[f];
  const errCls = (f: string) => (err(f) ? " border-red" : "");

  return (
    <form
      // Submitted via onSubmit (not action=) so React doesn't reset the fields when validation fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5"
      noValidate
    >
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="images" value={JSON.stringify(images)} />

      {state?.error && (
        <p ref={alertRef} role="alert" className="rounded-md bg-[#fbe9e7] px-3 py-2 text-sm font-semibold text-red">
          {state.error}
        </p>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <Card title="Basics">
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Product name" htmlFor="name" className="sm:col-span-2">
                <input id="name" name="name" value={name} onChange={(e) => setName(e.target.value)} required className={inputCls + errCls("name")} />
              </Field>
              <Field label="Brand" htmlFor="brand">
                <input id="brand" name="brand" defaultValue={initial.brand} required className={inputCls + errCls("brand")} />
              </Field>
              <Field label="Category" htmlFor="categoryId">
                <select id="categoryId" name="categoryId" defaultValue={initial.categoryId} required className={inputCls + errCls("categoryId")}>
                  <option value="">Choose…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Condition" htmlFor="condition">
                <select id="condition" name="condition" defaultValue={initial.condition} className={inputCls}>
                  <option value="new">New</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </Field>
              <Field label="Grade" htmlFor="grade" hint="Refurbished only, e.g. Grade A.">
                <input id="grade" name="grade" defaultValue={initial.grade} className={inputCls} />
              </Field>
              <Field label="Description" htmlFor="description" className="sm:col-span-2">
                <textarea id="description" name="description" rows={4} defaultValue={initial.description} className={textareaCls} />
              </Field>
              <Field label="Key points" htmlFor="highlights" hint="One per line. Shown as bullets near the price." className="sm:col-span-2">
                <textarea id="highlights" name="highlights" rows={4} defaultValue={initial.highlights} placeholder={"6.1\" OLED display\n5G\nBattery health 85% or more"} className={textareaCls} />
              </Field>
            </div>
          </Card>

          <Card title="Photos">
            <div className="p-4">
              <PhotoManager value={images} onChange={setImages} productName={name} />
            </div>
          </Card>

          <Card title="Specifications and variants">
            <div className="grid gap-4 p-4">
              <Field label="Specifications" htmlFor="specs" hint={`One per line: "Name: value".`}>
                <textarea id="specs" name="specs" rows={6} defaultValue={initial.specs} placeholder={"Display: 6.1\" Super Retina XDR\nChip: A14 Bionic\nCamera: Dual 12 MP"} className={textareaCls + errCls("specs")} />
                {err("specs") && <p className="text-xs text-red">{err("specs")}</p>}
              </Field>
              <Field label="Colours" htmlFor="colors" hint={`One per line: "Name #hex". Leave empty if there's one colour.`}>
                <textarea id="colors" name="colors" rows={3} defaultValue={initial.colors} placeholder={"Black #1d1f24\nBlue #2f5d8a"} className={textareaCls + errCls("colors")} />
                {err("colors") && <p className="text-xs text-red">{err("colors")}</p>}
              </Field>
              <Field label="Options" htmlFor="options" hint={`One group per line: "Group: Value, Value +extra price".`}>
                <textarea id="options" name="options" rows={3} defaultValue={initial.options} placeholder="Storage: 64 GB, 128 GB +20000, 256 GB +45000" className={textareaCls + errCls("options")} />
                {err("options") && <p className="text-xs text-red">{err("options")}</p>}
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Visibility">
            <div className="space-y-3 p-4">
              <label className="flex items-start gap-3">
                <input type="checkbox" name="active" defaultChecked={initial.active} className="mt-0.5 size-4 accent-green" />
                <span className="text-sm">
                  <span className="font-semibold">Show in the shop</span>
                  <span className="block text-xs text-muted">Hidden products keep their orders and can be shown again.</span>
                </span>
              </label>
              <label className="flex items-start gap-3">
                <input type="checkbox" name="bestseller" defaultChecked={initial.bestseller} className="mt-0.5 size-4 accent-green" />
                <span className="text-sm">
                  <span className="font-semibold">Best seller</span>
                  <span className="block text-xs text-muted">Appears in the Best sellers row on the home page.</span>
                </span>
              </label>
              <Field label="Display order" htmlFor="position" hint="Lower numbers show first in lists.">
                <input id="position" name="position" inputMode="numeric" defaultValue={initial.position} className={inputCls} />
              </Field>
              <Field label="Web address" htmlFor="slug" hint="Leave empty to make one from the name.">
                <div className="flex items-center rounded-md border border-line bg-surface pl-3 text-sm text-muted focus-within:border-green">
                  /products/
                  <input id="slug" name="slug" defaultValue={initial.slug} className={`h-10 min-w-0 flex-1 rounded-r-md bg-white px-2 text-ink focus:outline-none${err("slug") ? " text-red" : ""}`} />
                </div>
                {err("slug") && <p className="text-xs text-red">{err("slug")}</p>}
              </Field>
            </div>
          </Card>

          <Card title="Price and stock">
            <div className="grid grid-cols-2 gap-4 p-4">
              <Field label="Price (FCFA)" htmlFor="price" className="col-span-2">
                <input id="price" name="price" inputMode="numeric" defaultValue={initial.price} required className={`tabular ${inputCls}${errCls("price")}`} />
              </Field>
              <Field label="Old price" htmlFor="was" hint="Shows a discount.">
                <input id="was" name="was" inputMode="numeric" defaultValue={initial.was} className={`tabular ${inputCls}${errCls("was")}`} />
              </Field>
              <Field label="In stock" htmlFor="stock">
                <input id="stock" name="stock" inputMode="numeric" defaultValue={initial.stock} required className={`tabular ${inputCls}${errCls("stock")}`} />
              </Field>
              <Field label="Warranty (months)" htmlFor="warrantyMonths">
                <input id="warrantyMonths" name="warrantyMonths" inputMode="numeric" defaultValue={initial.warrantyMonths} className={`tabular ${inputCls}`} />
              </Field>
              <Field label="Deal ends" htmlFor="dealEndsAt" hint="Cameroon time. Adds it to Flash deals.">
                <input id="dealEndsAt" name="dealEndsAt" type="datetime-local" defaultValue={initial.dealEndsAt} className={inputCls} />
              </Field>
              <Field label="Wholesale prices" htmlFor="tiers" hint={`One per line: "min units = unit price".`} className="col-span-2">
                <textarea id="tiers" name="tiers" rows={3} defaultValue={initial.tiers} placeholder={"5 = 238000\n10 = 230000"} className={`tabular ${textareaCls}${errCls("tiers")}`} />
                {err("tiers") && <p className="text-xs text-red">{err("tiers")}</p>}
              </Field>
            </div>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <Link href="/admin/products" className={btnSecondary}>
          Cancel
        </Link>
        <button type="submit" disabled={pending} className={btnPrimary}>
          {pending ? "Saving…" : initial.id ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
