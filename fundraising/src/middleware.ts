import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

// First line of defence for /admin (edge). Every page/action ALSO re-checks against the DB (see lib/auth.ts).
const COOKIE = process.env.NODE_ENV === "production" ? "__Host-admin_session" : "admin_session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const token = req.cookies.get(COOKIE)?.value;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (token && secret && secret.length >= 32) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
      return NextResponse.next();
    } catch { /* fall through */ }
  }
  const url = req.nextUrl.clone();
  url.pathname = "/admin/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = { matcher: ["/admin/:path*"] };
