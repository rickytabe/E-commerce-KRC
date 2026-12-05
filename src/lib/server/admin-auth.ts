import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { staff } from "@/db/schema";
import { auth } from "@/lib/auth/server";
import { db } from "./db";

export type StaffLevel = "super" | "admin";
export type AdminUser = { id: string; email: string; name: string; level: StaffLevel };

type SessionUser = { id: string; email: string; name: string; banned?: boolean | null };

/**
 * Dashboard access = a signed-in Neon Auth account with a row in `staff`
 * (see src/db/schema.ts). Accounts are only created by super admins, so an
 * account made any other way (e.g. a future shop customer) never gets in.
 */
async function sessionUser(): Promise<SessionUser | undefined> {
  // Read the request cookies first: this marks the render as per-request,
  // so prerendering stops here instead of inside the auth client.
  await cookies();
  const { data: session } = await auth.getSession();
  return session?.user as SessionUser | undefined;
}

async function asStaff(user: SessionUser | undefined): Promise<AdminUser | null> {
  if (!user || user.banned) return null;
  const [row] = await db.select({ level: staff.level }).from(staff).where(eq(staff.userId, user.id));
  return row ? { id: user.id, email: user.email, name: user.name, level: row.level } : null;
}

export async function getAdmin(): Promise<AdminUser | null> {
  return asStaff(await sessionUser());
}

/** For admin pages: signed out → sign-in page; signed in but not staff → "no access". */
export async function requireAdminPage(): Promise<AdminUser> {
  const user = await sessionUser();
  if (!user) redirect("/admin/sign-in");
  const admin = await asStaff(user);
  if (!admin) redirect("/admin/sign-in?error=forbidden");
  return admin;
}

/** For super-admin-only pages: other staff go back to the overview. */
export async function requireSuperPage(): Promise<AdminUser> {
  const admin = await requireAdminPage();
  if (admin.level !== "super") redirect("/admin?error=super-only");
  return admin;
}

/** For server actions and route handlers: throws instead of redirecting. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) throw new Error("Not authorised");
  return admin;
}

export async function requireSuper(): Promise<AdminUser> {
  const admin = await requireAdmin();
  if (admin.level !== "super") throw new Error("Only a super admin can do this");
  return admin;
}
