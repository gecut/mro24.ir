import { type NextRequest, NextResponse } from "next/server";

import { hasSessionCookie, loginRedirect } from "@/shared/lib";

/**
 * Sends a visitor without a session cookie to the login page with a 307 before any rendering.
 * It checks presence only and makes no network call: `requireSession()` in the route handles a revoked session.
 *
 * Only for a page that the browser opens itself. The router of Next.js keeps the redirect of an address for as long as the tab
 * lives, and `router.refresh()` does not clear it: a guest who only pointed at the dashboard link would be sent to the sign-in
 * again after signing in. The router gets the frame of the route instead, and the redirect of the route inside it is not kept.
 */
export function proxy(request: NextRequest) {
  if (hasSessionCookie(request.cookies.getAll())) return NextResponse.next();
  if (request.headers.get("sec-fetch-dest") === "empty") return NextResponse.next();
  const { pathname, search } = request.nextUrl;

  return NextResponse.redirect(new URL(loginRedirect(`${pathname}${search}`), request.url));
}

export const config = {
  matcher: ["/profile/:path*", "/checkout"],
};
