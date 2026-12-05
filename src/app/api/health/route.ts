import { generateText } from "ai";
import { aiModel, listGatewayModels } from "@/lib/server/ai";
import { pool } from "@/lib/server/db";
import { productPhotos, uploads } from "@/lib/server/storage";

/**
 * End-to-end check of every Neon service. Writes and deletes a test object,
 * so it is closed unless the caller sends `x-health-token: $HEALTH_TOKEN`.
 * Returns 404 when HEALTH_TOKEN is unset or the header doesn't match.
 */
export async function GET(request: Request) {
  const token = process.env.HEALTH_TOKEN;
  if (!token || request.headers.get("x-health-token") !== token) {
    return new Response("Not found", { status: 404 });
  }

  const [postgres, storage, aiGateway] = await Promise.all([
    check(checkPostgres),
    check(checkStorage),
    check(checkAiGateway),
  ]);
  const ok = postgres.ok && storage.ok && aiGateway.ok;
  return Response.json({ ok, postgres, storage, aiGateway }, { status: ok ? 200 : 503 });
}

async function check(fn: () => Promise<Record<string, unknown>>) {
  const started = performance.now();
  try {
    const detail = await fn();
    return { ok: true, ms: Math.round(performance.now() - started), ...detail };
  } catch (e) {
    return { ok: false, ms: Math.round(performance.now() - started), error: (e as Error).message };
  }
}

async function checkPostgres() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query<{ db: string; version: string }>(
      "select current_database() as db, split_part(version(), ' ', 2) as version",
    );
    // Write round trip that leaves nothing behind.
    await client.query("begin");
    await client.query("create temp table krc_health (v text) on commit drop");
    const ins = await client.query<{ v: string }>("insert into krc_health values ('ok') returning v");
    await client.query("rollback");
    const cat = await client.query<{ products: number; categories: number }>(
      "select (select count(*) from products where active)::int as products, (select count(*) from categories)::int as categories",
    );
    return { database: rows[0].db, postgres: rows[0].version, writeRoundTrip: ins.rows[0].v, catalog: cat.rows[0] };
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function checkStorage() {
  const key = `health/${crypto.randomUUID()}.txt`;
  const body = `krc health ${new Date().toISOString()}`;
  await uploads.upload(key, body, { contentType: "text/plain" });
  try {
    const read = await (await uploads.download(key)).text();
    const signed = await uploads.url(key, { expiresIn: 60 });
    const viaUrl = await (await fetch(signed)).text();
    // Public bucket: written with credentials, read anonymously by URL.
    await productPhotos.upload(key, body, { contentType: "text/plain" });
    try {
      const publicUrl = await productPhotos.url(key);
      const publicRead = (await (await fetch(publicUrl, { cache: "no-store" })).text()) === body;
      return { uploads: { upload: true, download: read === body, presignedGet: viaUrl === body }, products: { publicRead } };
    } finally {
      await productPhotos.delete(key);
    }
  } finally {
    await uploads.delete(key);
  }
}

async function checkAiGateway() {
  const models = await listGatewayModels();
  const enabled = models.filter((m) => m.enabled);
  const result: Record<string, unknown> = {
    catalog: models.length,
    enabled: enabled.length,
    reason: enabled.length ? undefined : models[0]?.unavailable_reason,
  };
  if (!enabled.length) throw new Error(`No models enabled (${result.reason}); ${models.length} in catalog`);
  const id = enabled.find((m) => m.id === "claude-haiku-4-5")?.id ?? enabled[0].id;
  const { text } = await generateText({ model: aiModel(id), prompt: "Reply with the single word: ok" });
  return { ...result, model: id, reply: text.trim().slice(0, 40) };
}
