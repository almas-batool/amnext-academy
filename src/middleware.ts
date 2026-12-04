// ─────────────────────────────────────────────────────────────
//  src/middleware.ts
//  Global middleware — RBAC guards + security headers.
//  Runs on every matched request at the Edge.
// ─────────────────────────────────────────────────────────────
import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { token }   = req.nextauth;
    const { pathname } = req.nextUrl;

    // ── RBAC ──────────────────────────────────────────────────
    if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
      if (!token) {
        const login = new URL("/admin/login", req.url);
        login.searchParams.set("callbackUrl", pathname);
        return NextResponse.redirect(login);
      }
      if (token.role !== "ADMIN") {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }

    if (
      pathname.startsWith("/instructor") &&
      token?.role !== "ADMIN" &&
      token?.role !== "INSTRUCTOR"
    ) {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    // ── Security headers ──────────────────────────────────────
    const res = NextResponse.next();
    res.headers.set("X-Frame-Options",           "DENY");
    res.headers.set("X-Content-Type-Options",    "nosniff");
    res.headers.set("Referrer-Policy",           "strict-origin-when-cross-origin");
    res.headers.set("Permissions-Policy",        "camera=(), microphone=(), geolocation=()");
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
    return res;
  },
  {
    callbacks: {
      // Allow unauthenticated access to public routes
      authorized: ({ token, req }) => {
        const { pathname } = req.nextUrl;
        const publicPaths  = [
          "/",
          "/pricing",
          "/login",
          "/admin/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          "/verify-email",
          "/verify",
          "/terms",
          "/privacy",
          "/refunds",
          "/course-payment",
        ];
        const isPublic = publicPaths.some(
          (p) => pathname === p || pathname.startsWith(p + "/")
        );
        // Let the middleware handler redirect unauthenticated /admin/* to /admin/login
        if (pathname.startsWith("/admin") && pathname !== "/admin/login" && !token) {
          return true;
        }
        const isPublicAsset =
          (req.method === "GET" || req.method === "HEAD") &&
          (pathname === "/amnext-logo.png" || pathname.startsWith("/images/"));
        const isPublicCoursePage = pathname === "/courses" || pathname.startsWith("/courses/");
        const isPublicTrainingPage = pathname === "/training" || pathname.startsWith("/training/");
        const isPublicPreview = /^\/certifications\/[^/]+\/learn$/.test(pathname);
        const isPublicChapterPreviewApi =
          req.method === "GET" && /^\/api\/certifications\/[^/]+\/chapters$/.test(pathname);
        const isPublicPricingPlans = req.method === "GET" && pathname === "/api/pricing/plans";
        if (
          isPublic ||
          isPublicAsset ||
          isPublicCoursePage ||
          isPublicTrainingPage ||
          isPublicPreview ||
          isPublicChapterPreviewApi ||
          isPublicPricingPlans
        ) return true;
        return !!token;
      },
    },
  }
);

export const config = {
  matcher: [
    /*
     * Match all paths except:
     * - _next/static / _next/image (Next.js assets)
     * - favicon.ico
     * - API routes under /api/auth (NextAuth internals)
     * - /api/certificates/:certId (public verification)
     * - Stripe webhook endpoints (verified by their Stripe signatures)
     */
    "/((?!_next/static|_next/image|favicon.ico|api/auth|api/certificates|api/payments/webhook|api/payments/stripe/webhook).*)",
  ],
};
