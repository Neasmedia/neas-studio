import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const PUBLIC = ["/login", "/api/login", "/api/files/", "/api/callback/"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname.startsWith(p))) return NextResponse.next();
  // API key access for scripts/agents: header "Authorization: Bearer <STUDIO_API_KEY>", only for /api routes
  const key = process.env.STUDIO_API_KEY;
  if (key && key.length >= 24 && pathname.startsWith("/api/") && req.headers.get("authorization") === `Bearer ${key}`) return NextResponse.next();
  const token = req.cookies.get("neas_session")?.value;
  try {
    if (!token) throw 0;
    await jwtVerify(token, new TextEncoder().encode(process.env.SESSION_SECRET || "dev-secret-change-me"));
    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
    return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(pathname)}`, req.url));
  }
}

export const config = { matcher: ["/((?!_next|favicon.ico).*)"] };
