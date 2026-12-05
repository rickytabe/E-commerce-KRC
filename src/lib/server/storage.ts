import "server-only";
import { Files } from "files-sdk";
import { neon } from "files-sdk/neon";

/**
 * Neon Object Storage (S3-compatible, branch-aware). The adapter reads
 * AWS_ENDPOINT_URL_S3, AWS_REGION, AWS_ACCESS_KEY_ID and
 * AWS_SECRET_ACCESS_KEY from the environment, written by `neon deploy`.
 *
 * `uploads` is private (declared in neon.ts): url() returns a presigned GET.
 * Store object keys in Postgres, not bytes or URLs, and presign on read.
 */
export const uploads = new Files({ adapter: neon({ bucket: "uploads" }) });
