import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = process.env.SESSION_COOKIE || "rp_session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/auth/app") || pathname.startsWith("/auth/api")) {
    const token = req.cookies.get(COOKIE)?.value;
    if (!token) {
      const url = req.nextUrl.clone();
      url.pathname = "/auth";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    try {
      const secret = process.env.AUTH_SECRET;
      if (!secret) throw new Error("no secret");
      await jwtVerify(token, new TextEncoder().encode(secret));
    } catch {
      const url = req.nextUrl.clone();
      url.pathname = "/auth";
      return NextResponse.redirect(url);
    }
  }

  if (pathname === "/auth" || pathname === "/auth/") {
    const token = req.cookies.get(COOKIE)?.value;
    if (token) {
      try {
        const secret = process.env.AUTH_SECRET;
        if (secret) {
          await jwtVerify(token, new TextEncoder().encode(secret));
          const url = req.nextUrl.clone();
          url.pathname = "/auth/app";
          return NextResponse.redirect(url);
        }
      } catch {
        /* stay on login */
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/auth", "/auth/", "/auth/app/:path*", "/auth/api/:path*"],
};
