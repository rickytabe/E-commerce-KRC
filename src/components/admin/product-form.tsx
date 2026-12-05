"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useMemo, useRef, useState } from "react";
import { saveProduct, type FormState } from "@/app/admin/(panel)/actions";
import type { ProductFormHints } from "@/lib/server/admin-data";
import { Combobox, MoneyInput, NumberStepper, Segmented, Toggle } from "./controls";
import { useUnsavedGuard } from "./feedback";
import { PhotoManager, type Photo } from "./photo-manager";
import { ColorsEditor, DealPicker, OptionsEditor, PointsEditor, Section, SpecsEditor, TiersEditor, type Color, type Option, type Tier } from "./product-form-parts";
import { btnPrimary, btnSecondary, Card, Field, inputCls, textareaCls } from "./ui";

export type ProductFormValues = {
  id?: string;
  slug?: string;
  name: string;
  brand: string;
  categoryId: string;
  condition: "new" | "refurbished";
  grade: string;
  price: string;
  was: string;
  cost: string;
  stock: string;
  warrantyMonths: string;
  description: string;
  highlights: string[];
  specs: [string, string][];
  colors: Color[];
  options: Option[];
  tiers: Tier[];
  dealEndsAt: string;
  bestseller: boolean;
  active: boolean;
  images: Photo[];
};

const GRADES = ["Like new", "Grade A", "Grade B", "Grade C"];
const WARRANTIES = [
  { v: "0", l: "No warranty" },
  { v: "3", l: "3 months" },
  { v: "6", l: "6 months" },
  { v: "12", l: "12 months (1 year)" },
  { v: "24", l: "24 months (2 years)" },
];

const slugPreview = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

type Errors = Partial<Record<string, string>>;

export function ProductForm({
  initial,
  categories,
  hints,
}: {
  initial: ProductFormValues;
  categories: { id: string; name: string }[];
  hints: ProductFormHints;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, undefined);
  const [v, setV] = useState(initial);
  const [points, setPoints] = useState(() => initial.highlights.map((text) => ({ id: crypto.randomUUID(), text })));
  const [errors, setErrors] = useState<Errors>({});
  const [errorTick, setErrorTick] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const startJson = useMemo(() => JSON.stringify({ ...initial }), [initial]);
  const dirty = JSON.stringify({ ...v, highlights: points.map((p) => p.text) }) !== startJson;
  useUnsavedGuard(dirty && !pending);

  const set = <K extends keyof ProductFormValues>(k: K, val: ProductFormValues[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  // Server-side problems land under the field they belong to.
  const [lastState, setLastState] = useState(state);
  if (lastState !== state) {
    setLastState(state);
    if (state?.error) {
      setErrors(state.fields ?? { _form: state.error });
      setErrorTick((t) => t + 1);
    }
  }

  // Jump to the first problem on the page.
  useEffect(() => {
    if (!errorTick) return;
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[data-error="true"], [role="alert"]');
      first?.scrollIntoView({ behavior: "smooth", block: "center" });
      first?.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
    });
  }, [errorTick]);

  const price = Number(v.price) || 0;
  const was = Number(v.was) || 0;
  const discount = price && was > price ? Math.round((1 - price / was) * 100) : null;
  const cost = v.cost === "" ? null : Number(v.cost);
  const margin = price && cost != null ? price - cost : null;
  const allSpecNames = hints.specNames;
  const catSpecNames = hints.specsByCategory[v.categoryId] ?? allSpecNames;

  function check(): Errors {
    const e: Errors = {};
    if (!v.name.trim()) e.name = "Give the product a name.";
    if (!v.brand.trim()) e.brand = "Choose or add the brand.";
    if (!v.categoryId) e.categoryId = "Choose a category.";
    if (!price) e.price = "Enter the selling price.";
    if (v.was && was <= price) e.was = "The old price must be higher than the selling price, or left empty.";
    if (v.stock === "") e.stock = "Enter how many are in stock (0 if none).";
    if (v.specs.some(([a, b]) => (a.trim() && !b.trim()) || (!a.trim() && b.trim()))) e.specs = "Each specification needs both a name and a value.";
    if (v.options.some((o) => (o.name.trim() || o.values.some((x) => x.label.trim())) && !o.name.trim())) e.options = "Choose a type (e.g. Storage) for each option.";
    if (v.options.some((o) => o.name.trim() && !o.values.some((x) => x.label.trim()))) e.options = "Add at least one choice to each option, e.g. 128 GB.";
    if (v.tiers.some((t) => (t.minQty || t.price) && (t.minQty < 2 || !t.price || t.price >= price))) e.tiers = "Each wholesale price needs 2 or more units and a price below the selling price.";
    return e;
  }

  const err = (f: string) => errors[f];
  const described = (f: string) => (errors[f] ? `${f}-error` : undefined);

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        const found = check();
        if (Object.keys(found).length) {
          setErrors(found);
          setErrorTick((t) => t + 1);
          return;
        }
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-5"
      noValidate
    >
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <input type="hidden" name="images" value={JSON.stringify(v.images)} />
      <input type="hidden" name="specs" value={JSON.stringify(v.specs.map(([a, b]) => [a.trim(), b.trim()]))} />
      <input type="hidden" name="colors" value={JSON.stringify(v.colors.map((c) => ({ name: c.name.trim(), hex: c.hex })))} />
      <input type="hidden" name="options" value={JSON.stringify(v.options)} />
      <input type="hidden" name="tiers" value={JSON.stringify(v.tiers)} />
      <input type="hidden" name="highlights" value={JSON.stringify(points.map((p) => p.text.trim()).filter(Boolean))} />
      <input type="hidden" name="brand" value={v.brand.trim()} />
      <input type="hidden" name="dealEndsAt" value={v.dealEndsAt} />

      {errors._form && (
        <p role="alert" className="rounded-md bg-red-tint px-3 py-2 text-sm font-semibold text-red">
          {errors._form}
        </p>
      )}

      <p className="text-sm text-ink-2">
        Fields marked <span className="font-semibold text-red">*</span> are needed. Everything else is optional and can be added later.
      </p>

      <div className="grid gap-5 xl:grid-cols-[1fr_320px] xl:items-start">
        <div className="space-y-5">
          <Card title="Photos">
            <div className="p-4">
              <PhotoManager value={v.images} onChange={(imgs) => set("images", imgs)} productName={v.name} />
            </div>
          </Card>

          <Card title="About the product">
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Product name" htmlFor="name" required error={err("name")} className="sm:col-span-2" hint="As customers will see it, e.g. iPhone 13 Pro 128 GB.">
                <input id="name" name="name" value={v.name} onChange={(e) => set("name", e.target.value)} aria-invalid={Boolean(err("name"))} aria-describedby={described("name")} maxLength={160} className={inputCls + (err("name") ? " border-red" : "")} />
              </Field>
              <Field label="Brand" htmlFor="brand" required error={err("brand")} hint="Pick one, or type a new brand.">
                <Combobox id="brand" value={v.brand} onChange={(b) => set("brand", b)} options={hints.brands} placeholder="e.g. Samsung" addLabel="Add new brand" invalid={Boolean(err("brand"))} describedBy={described("brand")} />
              </Field>
              <Field label="Category" htmlFor="categoryId" required error={err("categoryId")}>
                <select id="categoryId" name="categoryId" value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} aria-invalid={Boolean(err("categoryId"))} className={inputCls + (err("categoryId") ? " border-red" : "")}>
                  <option value="">Choose a category…</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Condition">
                <div>
                  <Segmented
                    name="condition"
                    label="Condition"
                    value={v.condition}
                    onChange={(c) => set("condition", c)}
                    options={[
                      { value: "new", label: "New" },
                      { value: "refurbished", label: "Refurbished" },
                    ]}
                  />
                </div>
              </Field>
              {v.condition === "refurbished" && (
                <Field label="Grade" htmlFor="grade" hint="How it looks: Like new has no marks, Grade C has visible wear.">
                  <select id="grade" name="grade" value={v.grade} onChange={(e) => set("grade", e.target.value)} className={inputCls}>
                    <option value="">Not graded</option>
                    {[...new Set([...GRADES, ...(v.grade && !GRADES.includes(v.grade) ? [v.grade] : [])])].map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </Field>
              )}
            </div>
          </Card>

          <Card title="Price and stock">
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <Field label="Selling price" htmlFor="price" required error={err("price")}>
                <MoneyInput id="price" name="price" value={v.price} onChange={(d) => set("price", d)} invalid={Boolean(err("price"))} placeholder="e.g. 248 000" describedBy={described("price")} />
              </Field>
              <Field
                label="Old price"
                htmlFor="was"
                optional
                error={err("was")}
                hint={discount ? <span className="font-semibold text-green">Shows as {discount}% off in the shop.</span> : "Fill in to show a discount."}
              >
                <MoneyInput id="was" name="was" value={v.was} onChange={(d) => set("was", d)} invalid={Boolean(err("was")) || Boolean(v.was && was <= price)} placeholder="Price before the discount" describedBy={described("was")} />
                {v.was && price > 0 && was <= price && !err("was") && <p className="text-xs font-semibold text-red">The old price should be higher than the selling price.</p>}
              </Field>
              <Field
                label="Cost price"
                htmlFor="cost"
                optional
                error={err("cost")}
                hint={
                  margin == null ? (
                    "What you paid for one. Staff only, never shown in the shop. Used to work out profit."
                  ) : margin > 0 ? (
                    <span className="font-semibold text-green">
                      Profit {margin.toLocaleString("fr-FR")} FCFA each ({Math.round((margin / price) * 100)}% of the selling price).
                    </span>
                  ) : (
                    <span className="font-semibold text-red">The cost price is {margin === 0 ? "the same as" : "higher than"} the selling price: no profit on this product.</span>
                  )
                }
              >
                <MoneyInput id="cost" name="cost" value={v.cost} onChange={(d) => set("cost", d)} invalid={Boolean(err("cost"))} placeholder="What you paid for one" describedBy={described("cost")} />
              </Field>
              <Field label="In stock" htmlFor="stock" required error={err("stock")} hint={v.stock === "0" ? "Shows as sold out in the shop." : undefined}>
                <div>
                  <NumberStepper id="stock" value={v.stock} onChange={(s) => set("stock", s)} invalid={Boolean(err("stock"))} label="in stock" describedBy={described("stock")} />
                  <input type="hidden" name="stock" value={v.stock} />
                </div>
              </Field>
              <Field label="Warranty" htmlFor="warrantyMonths">
                <select id="warrantyMonths" name="warrantyMonths" value={v.warrantyMonths} onChange={(e) => set("warrantyMonths", e.target.value)} className={inputCls}>
                  {[...WARRANTIES, ...(WARRANTIES.some((w) => w.v === v.warrantyMonths) ? [] : [{ v: v.warrantyMonths, l: `${v.warrantyMonths} months` }])].map((w) => (
                    <option key={w.v} value={w.v}>
                      {w.l}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          </Card>

          <Section title="Description and key points" summary={v.description || points.length ? "Added" : "Text for the product page"} defaultOpen={Boolean(v.description || points.length)} forceOpen={Boolean(err("highlights"))}>
            <div className="space-y-4">
              <Field label="Description" htmlFor="description">
                <textarea id="description" name="description" rows={4} value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="A few sentences about the product." className={textareaCls} />
              </Field>
              <Field label="Key points" error={err("highlights")} hint="Short points shown as bullets next to the selling price. Press Enter to add the next one.">
                <PointsEditor value={points} onChange={setPoints} />
              </Field>
            </div>
          </Section>

          <Section title="Specifications" summary={v.specs.length ? `${v.specs.length} added` : "Screen, battery, memory…"} defaultOpen={v.specs.length > 0} forceOpen={Boolean(err("specs"))}>
            <Field label="Specifications" hideLabel error={err("specs")}>
              <SpecsEditor value={v.specs} onChange={(s) => set("specs", s)} suggestions={catSpecNames} allNames={allSpecNames} />
            </Field>
          </Section>

          <Section title="Colours" summary={v.colors.length ? v.colors.map((c) => c.name).join(", ") : "If customers can choose a colour"} defaultOpen={v.colors.length > 0} forceOpen={Boolean(err("colors"))}>
            <Field label="Colours" hideLabel error={err("colors")}>
              <ColorsEditor value={v.colors} onChange={(c) => set("colors", c)} known={hints.colors} />
            </Field>
          </Section>

          <Section title="Options" summary={v.options.length ? v.options.map((o) => o.name).join(", ") : "Storage, size and other choices"} defaultOpen={v.options.length > 0} forceOpen={Boolean(err("options"))}>
            <Field label="Options" hideLabel error={err("options")}>
              <OptionsEditor value={v.options} onChange={(o) => set("options", o)} known={hints.optionValues} />
            </Field>
          </Section>

          <Section title="Wholesale prices" summary={v.tiers.length ? `${v.tiers.length} price${v.tiers.length === 1 ? "" : "s"}` : "Cheaper per unit in bulk"} defaultOpen={v.tiers.length > 0} forceOpen={Boolean(err("tiers"))}>
            <Field label="Wholesale prices" hideLabel error={err("tiers")}>
              <TiersEditor value={v.tiers} onChange={(t) => set("tiers", t)} price={price} />
            </Field>
          </Section>

          <Section title="Flash deal" summary={v.dealEndsAt ? "On" : "Time-limited offer on the home page"} defaultOpen={Boolean(v.dealEndsAt)}>
            <DealPicker value={v.dealEndsAt} onChange={(d) => set("dealEndsAt", d)} />
          </Section>
        </div>

        <div className="space-y-5 xl:sticky xl:top-6">
          <Card title="In the shop">
            <div className="space-y-4 p-4">
              <Toggle name="active" checked={v.active} onChange={(a) => set("active", a)} title="Show in the shop" description={v.active ? "Customers can see and buy it." : "Hidden. It keeps its orders and can be shown again."} />
              <Toggle name="bestseller" checked={v.bestseller} onChange={(b) => set("bestseller", b)} title="Best seller" description="Appears in the Best sellers row on the home page." />
              <div className="border-t border-line pt-3 text-xs text-muted">
                <span className="font-semibold text-ink-2">Web address</span>
                <p className="mt-0.5 break-all font-mono">/products/{v.slug ?? (slugPreview(v.name) || "…")}</p>
                <p className="mt-1">{v.slug ? "Stays the same when you rename the product, so shared links keep working." : "Made from the name when you save."}</p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="sticky bottom-0 z-20 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:-mx-8 lg:px-8">
        <span className="mr-auto text-sm text-muted" aria-live="polite">
          {pending ? "" : dirty ? "Unsaved changes" : v.id ? "All changes saved" : ""}
        </span>
        <Link href="/admin/products" className={btnSecondary}>
          Cancel
        </Link>
        <button type="submit" disabled={pending || (Boolean(v.id) && !dirty)} className={btnPrimary}>
          {pending ? "Saving…" : v.id ? "Save changes" : "Add product"}
        </button>
      </div>
    </form>
  );
}
