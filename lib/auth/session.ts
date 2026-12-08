import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { env } from "../env";
import { ROLES, type Role } from "./roles";

export const SESSION_COOKIE = "slotsync_session";
const SESSION_SECONDS = 60 * 60 * 24 * 7; // 7 days

const secret = new TextEncoder().encode(env.JWT_SECRET);

export type SessionPayload = { userId: string; role: Role };

export async function signSession({ userId, role }: SessionPayload) {
  return new SignJWT({ role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifySession(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });
    const role = payload.role;
    if (!payload.sub || typeof role !== "string") return null;
    if (!ROLES.includes(role as Role)) return null;
    return { userId: payload.sub, role: role as Role };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}
