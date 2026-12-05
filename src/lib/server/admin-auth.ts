import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export type AdminUser = { id: string; email: string; name: string };

/**
 * Admin access = a signed-in Neon Auth user whose role is "admin". The role
 * is granted on the server (SQL or the Neon Auth admin API), never by a
 * sign-up form, so creating an account never grants access by itself.
 */
type SessionUser = { id: string; email: string; name: string; role?: string | null; banned?: boolean | null };

async function sessionUser(): Promise<SessionUser | undefined> {
  // Read the request cookies first: this marks the render as per-request,
  // so prerendering stops here instead of inside the auth client.
  await cookies();
  const { data: session } = await auth.getSession();
  return session?.user as SessionUser | undefined;
}

const asAdmin = (user: SessionUser | undefined): AdminUser | null =>
  user && user.role === "admin" && !user.banned ? { id: user.id, email: user.email, name: user.name } : null;

export async function getAdmin(): Promise<AdminUser | null> {
  return asAdmin(await sessionUser());
}

/** For admin pages: signed out → sign-in page; signed in without the role → "no access". */
export async function requireAdminPage(): Promise<AdminUser> {
  const user = await sessionUser();
  if (!user) redirect("/admin/sign-in");
  const admin = asAdmin(user);
  if (!admin) redirect("/admin/sign-in?error=forbidden");
  return admin;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) throw new Error("Not authorised");
  return admin;
}
