import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const cookie = req.cookies.get("arc_session");
  const { pathname } = req.nextUrl;
  const isPublic = pathname === "/" || pathname.startsWith("/login");

  if (!isPublic && !cookie) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|favicon|images|_static).*)"],
};
