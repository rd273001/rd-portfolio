import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import {
  ANALYTICS_IGNORE_COOKIE,
  ANALYTICS_IGNORE_COOKIE_MAX_AGE,
} from "@/lib/analytics/constants";
import {
  hashVisitorIdentity,
  isBotUserAgent,
  isProductionAnalyticsHost,
  normalizeReferrerHost,
  normalizeTrackedPath,
  recordPortfolioVisit,
} from "@/lib/analytics/server";
import { getAdminSession } from "@/lib/auth/session";
import { consumeRateLimit, getRequestIp } from "@/lib/contact/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!isProductionAnalyticsHost(host)) {
    return NextResponse.json({ tracked: false, reason: "non_production" });
  }

  const userAgent = request.headers.get("user-agent");
  if (isBotUserAgent(userAgent)) {
    return NextResponse.json({ tracked: false, reason: "bot" });
  }

  const cookieStore = await cookies();
  if (cookieStore.get(ANALYTICS_IGNORE_COOKIE)?.value === "1") {
    return NextResponse.json({ tracked: false, reason: "owner_cookie" });
  }

  const adminSession = await getAdminSession();
  if (adminSession?.user?.email) {
    const res = NextResponse.json({ tracked: false, reason: "admin_session" });
    res.cookies.set(ANALYTICS_IGNORE_COOKIE, "1", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ANALYTICS_IGNORE_COOKIE_MAX_AGE,
    });
    return res;
  }

  const ip = getRequestIp(request);
  const withinBurst = consumeRateLimit(`analytics-visit:${ip}`, Date.now(), {
    max: 30,
    windowMs: 60 * 1000,
  });

  if (!withinBurst) {
    return NextResponse.json({ tracked: false, reason: "rate_limited" }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ tracked: false }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ tracked: false }, { status: 400 });
  }

  const path = normalizeTrackedPath(body.pathname);
  if (!path) {
    return NextResponse.json({ tracked: false, reason: "invalid_path" });
  }

  const referrer = normalizeReferrerHost(body.referrer);
  const visitorHash = hashVisitorIdentity(ip, userAgent ?? "");
  const tracked = await recordPortfolioVisit({
    visitorHash,
    path,
    referrer,
  });

  return NextResponse.json({ tracked });
}
