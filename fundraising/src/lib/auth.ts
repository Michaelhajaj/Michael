import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SignJWT, jwtVerify } from "jose";
import { one } from "./db";
import { can, type Permission, type Role } from "./permissions";

export const SESSION_COOKIE = process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session";
const SESSION_HOURS = 8;
export const MAX_FAILED = 5;
export const LOCK_MINUTES = 15;
// Real bcrypt hash computed once, used to equalise timing when the e-mail doesn't exist.
let dummy: string | undefined;
export const dummyHash = () => (dummy ??= bcrypt.hashSync("not-a-real-password", 12));

function secretKey() {
  const s = process.env.ADMIN_SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("ADMIN_SESSION_SECRET must be set (>= 32 chars)");
  return new TextEncoder().encode(s);
}

export const hashPassword = (p: string) => bcrypt.hash(p, 12);
export const checkPassword = (p: string, hash: string) => bcrypt.compare(p, hash);

export async function startSession(adminId: string, tokenVersion: number) {
  const jwt = await new SignJWT({ tv: tokenVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());
  (await cookies()).set(SESSION_COOKIE, jwt, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: SESSION_HOURS * 3600,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

export type Admin = { id: string; email: string; role: Role };

/** Authoritative check on every request: valid signature AND user still active AND token version unchanged. */
export const currentAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const row = await one<{ id: string; email: string; role: Role; active: boolean; token_version: number }>(
      "select id, email, role, active, token_version from admin_users where id = $1", [payload.sub],
    );
    if (!row || !row.active || row.token_version !== payload.tv) return null;
    return { id: row.id, email: row.email, role: row.role };
  } catch {
    return null;
  }
});

/** Use at the top of every admin page / server action / route. Redirects anonymous users, throws on missing permission. */
export async function requireAdmin(perm: Permission = "view"): Promise<Admin> {
  const a = await currentAdmin();
  if (!a) redirect("/admin/login");
  if (!can(a.role, perm)) throw new Error("forbidden");
  return a;
}
