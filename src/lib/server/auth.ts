import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";

const secret = () => new TextEncoder().encode(process.env.SESSION_SECRET || "dev-secret-change-me");
export const COOKIE = "neas_session";

export interface Session { uid: number; email: string; name: string; role: string }

export async function createSession(s: Session) {
  const token = await new SignJWT({ ...s }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("30d").sign(secret());
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function verifyToken(token?: string): Promise<Session | null> {
  if (!token) return null;
  try { return (await jwtVerify(token, secret())).payload as unknown as Session; } catch { return null; }
}

/** Session for requests that carry the API key (see STUDIO_API_KEY in .env.example). */
async function apiKeySession(): Promise<Session | null> {
  const key = process.env.STUDIO_API_KEY;
  if (!key || key.length < 24) return null;
  if ((await headers()).get("authorization") !== `Bearer ${key}`) return null;
  return { uid: Number(process.env.STUDIO_API_USER_ID) || 1, email: "api@neas.media", name: "API (Claude)", role: "member" };
}

export async function getSession() {
  return (await verifyToken((await cookies()).get(COOKIE)?.value)) ?? (await apiKeySession());
}

export async function requireSession() {
  const s = await getSession();
  if (!s) throw new Response("Unauthorized", { status: 401 });
  return s;
}
