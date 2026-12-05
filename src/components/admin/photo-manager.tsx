"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { imgUrl } from "@/lib/catalog";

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

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files].slice(0, 12 - value.length);
    setBusy(list.length);
    const added: Photo[] = [];
    for (const file of list) {
      try {
        const body = new FormData();
        body.append("file", await downscale(file), "photo.jpg");
        const res = await fetch("/api/admin/uploads", { method: "POST", body });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.error ?? "Upload failed.");
        added.push({ src: json.key, alt: productName });
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (added.length) onChange([...value, ...added]);
    if (input.current) input.current.value = "";
  }

  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {value.map((p, i) => (
          <li key={`${p.src}-${i}`} className="overflow-hidden rounded-md border border-line bg-white">
            <div className="relative aspect-square bg-surface">
              <Image src={imgUrl(p.src, 300)} alt={p.alt} fill sizes="200px" className="object-contain p-1" />
              {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-ink px-1.5 py-0.5 text-[11px] font-semibold text-white">Main photo</span>}
            </div>
            <div className="flex items-center justify-between border-t border-line px-1 py-1">
              <div className="flex">
                <IconBtn label="Move left" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowLeft className="size-4" />
                </IconBtn>
                <IconBtn label="Move right" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                  <ArrowRight className="size-4" />
                </IconBtn>
                {i > 0 && (
                  <IconBtn label="Make main photo" onClick={() => onChange([p, ...value.filter((_, j) => j !== i)])}>
                    <Star className="size-4" />
                  </IconBtn>
                )}
              </div>
              <IconBtn label="Remove photo" onClick={() => onChange(value.filter((_, j) => j !== i))}>
                <Trash2 className="size-4 text-red" />
              </IconBtn>
            </div>
          </li>
        ))}
        {value.length < 12 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy > 0}
              className="flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-line bg-white text-sm font-semibold text-ink-2 hover:border-green hover:text-green disabled:opacity-60"
            >
              <ImagePlus className="size-6" aria-hidden />
              {busy > 0 ? `Uploading ${busy}…` : "Add photos"}
            </button>
          </li>
        )}
      </ul>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
      <p className="text-xs text-muted">JPG, PNG or WebP. Up to 12 photos; the first one shows in listings and link previews. Photos on a white background look best.</p>
      {error && (
        <p role="alert" className="text-sm text-red">
          {error}
        </p>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="grid size-8 place-items-center rounded text-ink-2 hover:bg-surface disabled:opacity-30">
      {children}
    </button>
  );
}
