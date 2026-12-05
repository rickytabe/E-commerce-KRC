import sharp from "sharp";
import { getAdmin } from "@/lib/server/admin-auth";
import { productPhotos } from "@/lib/server/storage";

const MAX_BYTES = 4 * 1024 * 1024; // the browser downsizes first; this is a backstop under Vercel's 4.5 MB limit

/**
 * Admin photo upload → public "products" bucket. Re-encodes every image
 * (strips EXIF/GPS, fixes rotation, caps at 1600 px, JPEG) and stores it
 * under a new random key, so a cached URL never shows a stale photo.
 * Returns { key, url }: save `key` in product_images.src.
 */
export async function POST(request: Request) {
  const admin = await getAdmin();
  if (!admin) return Response.json({ error: "Not authorised" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_BYTES) return Response.json({ error: "That photo is over 4 MB. Try a smaller one." }, { status: 413 });

  let jpeg: Buffer;
  try {
    jpeg = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#ffffff" })
      .jpeg({ quality: 85, mozjpeg: true })
      .toBuffer();
  } catch {
    return Response.json({ error: "That file isn't a photo we can read (use JPG, PNG or WebP)." }, { status: 415 });
  }

  const key = `p/${new Date().getUTCFullYear()}/${crypto.randomUUID()}.jpg`;
  await productPhotos.upload(key, jpeg, { contentType: "image/jpeg", cacheControl: "public, max-age=31536000, immutable" });
  return Response.json({ key, url: await productPhotos.url(key) });
}
