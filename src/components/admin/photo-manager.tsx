"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { imgUrl } from "@/lib/catalog";
import { SortableItem, SortableList } from "./sortable";

export type Photo = { src: string; alt: string };

/** Shrinks a photo in the browser before upload: faster on mobile data, and under the 4.5 MB request limit. */
async function downscale(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.88));
  } catch {
    return file; // let the server try (it re-encodes everything anyway)
  }
}

export function PhotoManager({ value, onChange, productName }: { value: Photo[]; onChange: (v: Photo[]) => void; productName: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  // Uploads finish one by one; keep the latest list so none overwrite each other.
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  async function upload(files: FileList | File[] | null) {
    const list = [...(files ?? [])].filter((f) => /^image\/(jpeg|png|webp)$/.test(f.type)).slice(0, 12 - value.length);
    if (!list.length) {
      if (files && [...files].length) setError("Only JPG, PNG or WebP photos can be added.");
      return;
    }
    setError(null);
    setBusy(list.length);
    for (const file of list) {
      try {
        const body = new FormData();
        body.append("file", await downscale(file), "photo.jpg");
        const res = await fetch("/api/admin/uploads", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "Upload failed.");
        onChange([...latest.current, { src: json.key, alt: productName }]);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (input.current) input.current.value = "";
  }

  const items = value.map((p) => ({ ...p, id: p.src }));

  return (
    <div
      className={`space-y-3 rounded-md transition-colors ${over ? "bg-green-tint/50 outline-2 outline-dashed outline-green" : ""}`}
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes("Files")) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false);
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        setOver(false);
        upload(e.dataTransfer.files);
      }}
    >
      {value.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line bg-white px-4 py-10 text-center hover:border-green disabled:opacity-60"
        >
          <ImagePlus className="size-8 text-muted" aria-hidden />
          <span className="text-sm font-semibold text-ink">{busy > 0 ? `Uploading ${busy}…` : "Add photos"}</span>
          <span className="text-xs text-muted">Click to choose, or drag photos here from your computer</span>
        </button>
      ) : (
        <SortableList
          items={items}
          layout="grid"
          label={(p) => `photo ${items.indexOf(p) + 1}`}
          onReorder={(next) => onChange(next.map(({ src, alt }) => ({ src, alt })))}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
          render={(p, i) => (
            <SortableItem key={p.id} id={p.id} className="overflow-hidden rounded-md border border-line bg-white">
              {(handle) => (
                <>
                  <div {...handle} ref={handle.ref} aria-label={`Photo ${i + 1}. Drag to reorder`} className="relative aspect-square cursor-grab touch-none bg-surface active:cursor-grabbing">
                    <Image src={imgUrl(p.src, 300)} alt="" fill sizes="200px" className="pointer-events-none object-contain p-1" />
                    {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-white">Main photo</span>}
                  </div>
                  <div className="flex items-center justify-between border-t border-line px-1 py-1">
                    {i > 0 ? (
                      <IconBtn label="Make main photo" onClick={() => onChange([value[i], ...value.filter((_, j) => j !== i)])}>
                        <Star className="size-4" />
                      </IconBtn>
                    ) : (
                      <span className="px-2 text-[11px] text-muted">Shown first</span>
                    )}
                    <IconBtn label={`Remove photo ${i + 1}`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                      <Trash2 className="size-4 text-red" />
                    </IconBtn>
                  </div>
                </>
              )}
            </SortableItem>
          )}
        />
      )}
      {value.length > 0 && value.length < 12 && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-line px-3 text-sm font-semibold text-ink-2 hover:border-green hover:text-green disabled:opacity-60"
        >
          <ImagePlus className="size-4" aria-hidden />
          {busy > 0 ? `Uploading ${busy}…` : "Add more photos"}
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      <p className="text-xs text-muted">
        Up to 12 photos (JPG, PNG or WebP). Drag photos to change their order; the first is shown in listings. Photos on a white background look best.
      </p>
      {error && (
        <p role="alert" className="text-sm font-semibold text-red">
          {error}
        </p>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-8 place-items-center rounded text-ink-2 hover:bg-surface">
      {children}
    </button>
  );
}
