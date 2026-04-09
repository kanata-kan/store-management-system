/**
 * Next.js Edge Middleware
 *
 * Lightweight authentication gate that runs BEFORE server rendering.
 * Checks for session_token cookie existence only (no JWT verification).
 *
 * Full JWT + role verification still happens in layout.js (Server Component).
 * This middleware catches the obvious cases early:
 * - No cookie at all → redirect to /login immediately
 * - Prevents expensive server rendering for unauthenticated users
 *
 * ⚠️ This does NOT replace layout.js auth checks.
 *    Layout still verifies JWT validity, user existence, and role.
 */

import { NextResponse } from "next/server";

export function middleware(request) {
  const { pathname } = request.nextUrl;

  // Skip auth check in development mode if SKIP_AUTH is enabled
  if (process.env.SKIP_AUTH === "true") {
    return NextResponse.next();
  }

  const sessionToken = request.cookies.get("session_token")?.value;

  // ── Protected routes: /dashboard/** and /cashier/** ──────────────
  // If no session cookie exists, redirect to login immediately.
  // This avoids running the full Server Component rendering pipeline
  // (layout.js auth → page.js data fetching) for clearly unauthenticated users.
  if (!sessionToken) {
    const loginUrl = new URL("/login", request.url);
    // Preserve the original URL so login can redirect back after auth
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Cookie exists → let the request through.
  // Full JWT verification + role check happens in layout.js (Server Component).
  return NextResponse.next();
}

// ── Route Matcher ────────────────────────────────────────────────────
// Only run middleware on protected routes.
// Excludes API routes, static files, and Next.js internals.
export const config = {
  matcher: ["/dashboard/:path*", "/cashier/:path*"],
};
