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
    const bmp = await createImageBitmap(file, {
      imageOrientation: "from-image",
    });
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

type Pending = {
  id: string;
  preview: string;
  name: string;
  progress: number;
  phase: "waiting" | "uploading" | "finishing";
};

/** fetch() can't report upload progress, so this uses XHR. Resolves with the parsed JSON body. */
function sendWithProgress(body: FormData, onProgress: (pct: number) => void) {
  return new Promise<{ ok: boolean; json: { key?: string; error?: string } }>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/uploads");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.upload.onload = () => onProgress(100);
    xhr.onload = () =>
      resolve({
        ok: xhr.status >= 200 && xhr.status < 300,
        json: xhr.response ?? {},
      });
    xhr.onerror = () => reject(new Error("Network problem. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload took too long. Try again."));
    xhr.timeout = 120_000;
    xhr.send(body);
  });
}

export function PhotoManager({ value, onChange, productName }: { value: Photo[]; onChange: (v: Photo[]) => void; productName: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending[]>([]);
  const busy = pending.length;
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
    // Show every chosen photo straight away, from the file itself, while they upload one by one.
    const queue: Pending[] = list.map((f) => ({
      id: crypto.randomUUID(),
      preview: URL.createObjectURL(f),
      name: f.name,
      progress: 0,
      phase: "waiting",
    }));
    setPending((p) => [...p, ...queue]);
    const patch = (id: string, next: Partial<Pending>) => setPending((p) => p.map((x) => (x.id === id ? { ...x, ...next } : x)));
    const done = (id: string) =>
      setPending((p) => {
        const gone = p.find((x) => x.id === id);
        if (gone) URL.revokeObjectURL(gone.preview);
        return p.filter((x) => x.id !== id);
      });

    for (const [i, file] of list.entries()) {
      const item = queue[i];
      try {
        patch(item.id, { phase: "uploading" });
        const body = new FormData();
        body.append("file", await downscale(file), "photo.jpg");
        const { ok, json } = await sendWithProgress(body, (pct) =>
          patch(item.id, {
            progress: pct,
            phase: pct >= 100 ? "finishing" : "uploading",
          }),
        );
        if (!ok || !json.key) throw new Error(json.error ?? "Upload failed.");
        onChange([...latest.current, { src: json.key, alt: productName }]);
      } catch (e) {
        setError(`${file.name}: ${(e as Error).message}`);
      } finally {
        done(item.id);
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
      {value.length === 0 && pending.length === 0 ? (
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
          after={pending.map((p) => (
            <UploadTile key={p.id} item={p} />
          ))}
          render={(p, i) => (
            <SortableItem key={p.id} id={p.id} className="overflow-hidden rounded-md border border-line bg-white">
              {(handle) => (
                <>
                  <div
                    {...handle}
                    ref={handle.ref}
                    aria-label={`Photo ${i + 1}. Drag to reorder`}
                    className="relative aspect-square cursor-grab touch-none bg-surface active:cursor-grabbing"
                  >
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
      {(value.length > 0 || pending.length > 0) && value.length + pending.length < 12 && (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy > 0}
          className="press inline-flex h-9 items-center gap-1.5 rounded-md border border-dashed border-line px-3 text-sm font-semibold text-ink-2 hover:border-green hover:text-green disabled:opacity-60"
        >
          <ImagePlus className="size-4" aria-hidden />
          {busy > 0 ? `Uploading ${busy} ${busy === 1 ? "photo" : "photos"}…` : "Add more photos"}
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

/** A photo still on its way: the local preview, dimmed, with a progress ring and percentage. */
function UploadTile({ item }: { item: Pending }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const label = item.phase === "waiting" ? "Waiting" : item.phase === "finishing" ? "Finishing…" : `${item.progress}%`;
  return (
    <li className="overflow-hidden rounded-md border border-line bg-white" aria-label={`Uploading ${item.name}: ${label}`}>
      <div className="relative aspect-square bg-surface">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob: preview, not optimisable */}
        <img src={item.preview} alt="" className="absolute inset-0 size-full object-contain p-1 opacity-50" />
        <div className="absolute inset-0 grid place-items-center bg-white/40">
          {item.phase !== "waiting" && (
            <div
              className="relative grid size-16 place-items-center"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={item.progress}
              aria-label={`Uploading ${item.name}`}
            >
              <svg
                viewBox="0 0 52 52"
                className={`absolute inset-0 size-full -rotate-90 ${item.phase === "finishing" ? "animate-spin [animation-duration:1.2s]" : ""}`}
                aria-hidden
              >
                <circle cx="26" cy="26" r={r} fill="rgb(255 255 255 / 0.85)" stroke="var(--color-line)" strokeWidth="4" />
                <circle
                  cx="26"
                  cy="26"
                  r={r}
                  fill="none"
                  stroke="var(--color-green)"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={item.phase === "finishing" ? c * 0.75 : c * (1 - item.progress / 100)}
                  className="transition-[stroke-dashoffset] duration-200 ease-out"
                />
              </svg>
              <span className="tabular relative text-[13px] font-bold text-ink">{item.phase === "uploading" ? `${item.progress}%` : ""}</span>
            </div>
          )}
        </div>
      </div>
      <div className="flex h-10 items-center border-t border-line px-2 text-[11px] font-semibold text-ink-2">
        <span className="truncate">{item.phase === "waiting" ? "Waiting to upload" : item.phase === "finishing" ? "Saving photo…" : "Uploading…"}</span>
      </div>
    </li>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-8 place-items-center rounded text-ink-2 hover:bg-surface">
      {children}
    </button>
  );
}
