import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

/**
 * Neon Object Storage (S3-compatible, branch-aware).
 *
 * Locally, `neon deploy` writes the standard AWS_* variables to .env.local.
 * On Vercel the same values live under NEON_STORAGE_* instead, because the
 * Vercel runtime can set its own AWS_* credentials, which would override ours.
 *
 * `uploads` is private (declared in neon.ts): url() returns a presigned GET.
 * Store object keys in Postgres, not bytes or URLs, and presign on read.
 */
const env = process.env;

const s3 = {
  endpoint: env.NEON_STORAGE_ENDPOINT ?? env.AWS_ENDPOINT_URL_S3,
  region: env.NEON_STORAGE_REGION ?? env.AWS_REGION,
  accessKeyId: env.NEON_STORAGE_ACCESS_KEY_ID ?? env.AWS_ACCESS_KEY_ID,
  secretAccessKey: env.NEON_STORAGE_SECRET_ACCESS_KEY ?? env.AWS_SECRET_ACCESS_KEY,
};

/**
 * Public product photos. Store the object key in product_images.src
 * (e.g. "p/<product-id>/<uuid>.jpg"; write each version to a new key, never
 * overwrite) and imgUrl() turns it into a public URL.
 */
export const productPhotos = new Files({
  adapter: neon({ bucket: "products", ...s3, publicBaseUrl: env.NEXT_PUBLIC_PRODUCT_IMAGES_URL }),
});

export const uploads = new Files({
  adapter: neon({ bucket: "uploads", ...s3 }),
});
