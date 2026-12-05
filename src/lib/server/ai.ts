import "server-only";
import { neon } from "@neon/ai-sdk-provider";

/**
 * Neon AI Gateway, through the AI SDK. The provider reads
 * NEON_AI_GATEWAY_BASE_URL and NEON_AI_GATEWAY_TOKEN from the environment.
 * Model ids come from GET {base}/v1/models (only `enabled: true` ones work).
 */
export const aiModel = (id = "claude-haiku-4-5") => neon(id);

/** Lists the branch's model catalog; proves the gateway credential works. */
export async function listGatewayModels() {
  const res = await fetch(`${process.env.NEON_AI_GATEWAY_BASE_URL}/v1/models`, {
    headers: { Authorization: `Bearer ${process.env.NEON_AI_GATEWAY_TOKEN}` },
  });
  if (!res.ok) throw new Error(`AI Gateway /v1/models returned ${res.status}`);
  const body = (await res.json()) as {
    data: { id: string; enabled: boolean; unavailable_reason?: string }[];
  };
  return body.data;
}
