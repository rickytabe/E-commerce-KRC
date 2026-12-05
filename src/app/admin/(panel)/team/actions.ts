"use server";

import { and, count, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { staff } from "@/db/schema";
import { authAdmin } from "@/lib/auth/admin-api";
import { requireSuper } from "@/lib/server/admin-auth";
import { db } from "@/lib/server/db";
import type { FormState } from "../actions";

/* Super admins hold Neon Auth role "admin" (needed to manage accounts);
   normal admins hold "user", so they can't reach the account API. */
const authRole = (level: "super" | "admin") => (level === "super" ? "admin" : "user");

const passwordRule = z.string().min(8, "The password needs at least 8 characters.").max(128, "Keep the password under 128 characters.");

const newStaff = z.object({
  name: z.string().trim().min(1, "Enter their name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: passwordRule,
  level: z.enum(["super", "admin"]),
});

function authMessage(error: { message?: string; status?: number } | null | undefined, fallback: string) {
  const msg = error?.message ?? "";
  if (/exist/i.test(msg)) return "An account with this email already exists.";
  if (/password/i.test(msg) && /short|long|length/i.test(msg)) return msg;
  return msg || fallback;
}

/** Keeps the shop from ending up with no super admin. */
async function otherSupers(userId: string) {
  const [{ n }] = await db.select({ n: count() }).from(staff).where(and(eq(staff.level, "super"), ne(staff.userId, userId)));
  return n;
}

export async function createStaff(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireSuper();
  const parsed = newStaff.safeParse(Object.fromEntries(form));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { error: issue.message, fields: { [String(issue.path[0])]: issue.message } };
  }
  const { name, email, password, level } = parsed.data;
  const { data, error } = await authAdmin.createUser({ name, email, password, role: authRole(level) });
  const userId = data?.user?.id;
  if (error || !userId) return { error: authMessage(error, "Couldn't create the account. Try again.") };
  await db.insert(staff).values({ userId, level, createdBy: me.id });
  return { ok: true };
}

export async function setStaffLevel(userId: string, level: "super" | "admin"): Promise<FormState> {
  const me = await requireSuper();
  if (userId === me.id) return { error: "You can't change your own level. Ask another super admin." };
  if (level === "admin" && (await otherSupers(userId)) === 0) return { error: "There must always be at least one super admin." };
  const { error } = await authAdmin.setRole({ userId, role: authRole(level) });
  if (error) return { error: authMessage(error, "Couldn't change the level. Try again.") };
  await db.update(staff).set({ level }).where(eq(staff.userId, userId));
  return { ok: true };
}

export async function setStaffDisabled(userId: string, disabled: boolean): Promise<FormState> {
  const me = await requireSuper();
  if (userId === me.id) return { error: "You can't disable your own account." };
  // Disabling also signs them out everywhere.
  const { error } = disabled
    ? await authAdmin.banUser({ userId, banReason: `Disabled by ${me.email}` })
    : await authAdmin.unbanUser({ userId });
  if (error) return { error: authMessage(error, "Couldn't update the account. Try again.") };
  return { ok: true };
}

export async function resetStaffPassword(userId: string, password: string): Promise<FormState> {
  await requireSuper();
  const parsed = passwordRule.safeParse(password);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { error } = await authAdmin.setUserPassword({ userId, newPassword: parsed.data });
  if (error) return { error: authMessage(error, "Couldn't set the password. Try again.") };
  await authAdmin.revokeUserSessions({ userId });
  return { ok: true };
}

export async function removeStaff(userId: string): Promise<FormState> {
  const me = await requireSuper();
  if (userId === me.id) return { error: "You can't remove your own account." };
  const [row] = await db.select({ level: staff.level }).from(staff).where(eq(staff.userId, userId));
  if (!row) return { error: "That person is no longer on the team." };
  if (row.level === "super" && (await otherSupers(userId)) === 0) return { error: "There must always be at least one super admin." };
  const { error } = await authAdmin.removeUser({ userId });
  if (error) return { error: authMessage(error, "Couldn't remove the account. Try again.") };
  await db.delete(staff).where(eq(staff.userId, userId));
  return { ok: true };
}
