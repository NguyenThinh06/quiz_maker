import { NextResponse } from "next/server";
import { auth } from "@/lib/auth/auth";
import { evaluateRouteAccess } from "@/lib/auth/access-control";

// Next.js Proxy runs in Node.js so auth and Prisma stay out of Edge bundles.
export default auth((req) => {
  const { nextUrl } = req;
  const user = req.auth?.user;

  const decision = evaluateRouteAccess(nextUrl.pathname, user);

  if (!decision.allow) {
    return NextResponse.redirect(new URL(decision.redirect, nextUrl));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, icons)
     * - api/health (health check)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/health).*)",
  ],
};
