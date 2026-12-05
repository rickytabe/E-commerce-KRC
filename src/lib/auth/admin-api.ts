import "server-only";
import { auth } from "./server";

/**
 * Typed view of Neon Auth's account-management API (Better Auth admin
 * plugin). @neon/auth ships these at runtime but types `auth.admin` as
 * unknown. Calls run with the signed-in super admin's session cookies.
 */
type Result<T = unknown> = Promise<{ data: T | null; error: { message?: string; status?: number } | null }>;
type Role = "admin" | "user";

type AdminApi = {
  createUser(body: { email: string; password: string; name: string; role: Role }): Result<{ user: { id: string } }>;
  setRole(body: { userId: string; role: Role }): Result;
  banUser(body: { userId: string; banReason?: string }): Result;
  unbanUser(body: { userId: string }): Result;
  setUserPassword(body: { userId: string; newPassword: string }): Result;
  revokeUserSessions(body: { userId: string }): Result;
  removeUser(body: { userId: string }): Result;
};

export const authAdmin = (auth as unknown as { admin: AdminApi }).admin;
