import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const protectedPaths = ["/plan", "/profil", "/admin"];
  if (!protectedPaths.some((path) => request.nextUrl.pathname === path || request.nextUrl.pathname.startsWith(`${path}/`))) {
    return NextResponse.next();
  }
  if (!request.cookies.has("__session")) {
    const login = new URL("/connexion", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}
