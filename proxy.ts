import { NextResponse } from "next/server";

import { auth } from "@/auth";
import {
  ANALYTICS_IGNORE_COOKIE,
  ANALYTICS_IGNORE_COOKIE_MAX_AGE,
} from "@/lib/analytics/constants";
import { isAllowlisted } from "@/lib/auth/allowlist";
import { AUTH_RATE_LIMIT_MAX, AUTH_RATE_LIMIT_WINDOW_MS } from "@/lib/auth/limits";
import { consumeRateLimit, getRequestIp } from "@/lib/contact/rate-limit";

export const proxy = auth((request) => {
  const { pathname } = request.nextUrl;
  const allowed = isAllowlisted(request.auth?.user?.email);

  if (pathname.startsWith("/api/auth")) {
    const ip = getRequestIp(request);
    const withinLimit = consumeRateLimit(`auth:${ip}`, Date.now(), {
      max: AUTH_RATE_LIMIT_MAX,
      windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
    });

    if (!withinLimit) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please try again later." },
        { status: 429 },
      );
    }
  }

  if (pathname === "/admin/login") {
    if (allowed) {
      const response = NextResponse.redirect(
        new URL("/admin/feedback", request.nextUrl),
      );
      response.cookies.set(ANALYTICS_IGNORE_COOKIE, "1", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: ANALYTICS_IGNORE_COOKIE_MAX_AGE,
      });
      return response;
    }

    return;
  }

  if (pathname.startsWith("/admin") && !allowed) {
    const login = new URL("/admin/login", request.nextUrl);
    login.searchParams.set("callbackUrl", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(login);
  }

  if (pathname.startsWith("/admin") && allowed) {
    const response = NextResponse.next();
    response.cookies.set(ANALYTICS_IGNORE_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ANALYTICS_IGNORE_COOKIE_MAX_AGE,
    });
    return response;
  }
});

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/auth/:path*"],
};

export default proxy;
