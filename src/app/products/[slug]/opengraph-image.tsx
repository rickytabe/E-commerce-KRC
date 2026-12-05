import sharp from "sharp";
import { imgUrl } from "@/lib/catalog";
import { getCatalog, getProductBySlug } from "@/lib/server/catalog";

/**
 * Link preview (WhatsApp, Facebook, X, iMessage…) for every product: its main
 * image, whole and centred on white, so the square crop WhatsApp uses for
 * small previews still shows the product. Encoded as JPEG to stay well under
 * WhatsApp's ~600 KB preview limit (a PNG photo is ~1 MB). Title, price and
 * description come from the page's metadata.
 */
export const size = { width: 1200, height: 630 };
export const contentType = "image/jpeg";
export const alt = "Product photo";

export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ slug: p.slug }));
}

const PAD = 24;
const white = { r: 255, g: 255, b: 255, alpha: 1 };

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return new Response(Buffer.from(await render(slug)), { headers: { "Content-Type": contentType } });
}

/** Cached per slug, so every product's preview is prerendered at build time. */
async function render(slug: string): Promise<Uint8Array> {
  "use cache";
  const product = await getProductBySlug(slug);
  const canvas = sharp({ create: { width: size.width, height: size.height, channels: 3, background: white } });

  if (!product) return new Uint8Array(await canvas.jpeg().toBuffer());

  const w = size.width - PAD * 2;
  const h = size.height - PAD * 2;
  const res = await fetch(imgUrl(product.images[0].src, w, h, 90, "max"));
  if (!res.ok) throw new Error(`Product image fetch failed: ${res.status}`);
  const photo = await sharp(Buffer.from(await res.arrayBuffer()))
    .resize(w, h, { fit: "contain", background: white })
    .flatten({ background: white })
    .toBuffer();

  const out = await canvas.composite([{ input: photo, gravity: "center" }]).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Uint8Array(out);
}
