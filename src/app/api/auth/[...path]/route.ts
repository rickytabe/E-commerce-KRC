import { auth } from "@/lib/auth/server";

const handler = auth.handler();

/**
 * Browser-facing Neon Auth endpoints. Public sign-up is closed (staff
 * accounts are created by super admins on the Team page, server-side), and
 * the account-management API is only ever called from our server actions,
 * which talk to Neon Auth directly, so neither is exposed here.
 */
const BLOCKED = /^(sign-up|admin)(\/|$)/;

type Ctx = { params: Promise<{ path: string[] }> };

function guard(fn: (req: Request, ctx: Ctx) => Promise<Response>) {
  return async (req: Request, ctx: Ctx) => {
    const { path } = await ctx.params;
    if (BLOCKED.test(path.join("/"))) return Response.json({ error: "Not available" }, { status: 403 });
    return fn(req, { params: Promise.resolve({ path }) });
  };
}

export const GET = guard(handler.GET);
export const POST = guard(handler.POST);
export const PUT = guard(handler.PUT);
export const DELETE = guard(handler.DELETE);
export const PATCH = guard(handler.PATCH);
