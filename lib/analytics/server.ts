import { createHash } from "node:crypto";

import { getSupabaseAdmin } from "@/lib/feedback/client";

export type AnalyticsSummary = {
  totalUniqueVisitors: number;
  returningVisitors: number;
  todayUniqueVisitors: number;
  last7DaysUniqueVisitors: number;
  last30DaysUniqueVisitors: number;
  totalPageViews: number;
  topPages: Array<{ path: string; views: number }>;
  topReferrers: Array<{ referrer: string; visits: number }>;
  dailySeries: Array<{ date: string; uniqueVisitors: number; views: number }>;
};

const BOT_USER_AGENT_PATTERN =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|linkedinbot|whatsapp|telegrambot|discordbot|slackbot|headless|lighthouse|pagespeed|vercel-screenshot|curl|wget|python-requests|go-http-client|axios|undici/i;

const PRODUCTION_HOSTS = new Set(["ravidubey.in", "www.ravidubey.in"]);

export function isProductionAnalyticsHost(hostHeader: string | null): boolean {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return false;
  }
  const host = (hostHeader ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
  return PRODUCTION_HOSTS.has(host);
}

export function isBotUserAgent(userAgent: string | null): boolean {
  const ua = userAgent?.trim() ?? "";
  if (!ua || ua.length < 12) {
    return true;
  }
  return BOT_USER_AGENT_PATTERN.test(ua);
}

export function normalizeTrackedPath(raw: unknown): string | null {
  if (typeof raw !== "string") {
    return null;
  }
  const trimmed = raw.trim().split("?")[0]?.split("#")[0] ?? "";
  if (!trimmed.startsWith("/") || trimmed.length > 120) {
    return null;
  }
  if (trimmed.startsWith("/admin") || trimmed.startsWith("/api")) {
    return null;
  }
  if (trimmed.length > 1 && trimmed.endsWith("/")) {
    return trimmed.slice(0, -1);
  }
  return trimmed;
}

export function normalizeReferrerHost(raw: unknown): string {
  if (typeof raw !== "string" || !raw.trim()) {
    return "direct";
  }

  try {
    const parsed = new URL(raw.trim());
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (
      !host ||
      host === "ravidubey.in" ||
      host === "localhost" ||
      host.endsWith(".vercel.app")
    ) {
      return "direct";
    }
    return host.slice(0, 80);
  } catch {
    return "direct";
  }
}

export function hashVisitorIdentity(ip: string, userAgent: string): string {
  const salt =
    process.env.VISITOR_HASH_SALT?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    "rd-portfolio-visitor-salt";

  return createHash("sha256")
    .update(`${salt}:${ip.trim()}:${userAgent.trim()}`)
    .digest("hex");
}

export async function recordPortfolioVisit(options: {
  visitorHash: string;
  path: string;
  referrer: string;
}): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return false;
  }

  const { error } = await supabase.rpc("record_portfolio_visit", {
    p_visitor_hash: options.visitorHash,
    p_path: options.path,
    p_referrer: options.referrer,
  });

  if (error) {
    console.warn("[analytics] record_portfolio_visit rpc failed:", error.message);
    return false;
  }

  return true;
}

export type AnalyticsSummaryResult =
  | { status: "ok"; summary: AnalyticsSummary }
  | { status: "not_configured" }
  | { status: "migration_missing"; message: string };

export async function getPortfolioAnalyticsSummary(): Promise<AnalyticsSummaryResult> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return { status: "not_configured" };
  }

  const { data, error } = await supabase.rpc("get_portfolio_analytics_summary");

  if (error) {
    return {
      status: "migration_missing",
      message: error.message,
    };
  }

  const raw = (data ?? {}) as Partial<AnalyticsSummary>;

  return {
    status: "ok",
    summary: {
      totalUniqueVisitors: Number(raw.totalUniqueVisitors ?? 0),
      returningVisitors: Number(raw.returningVisitors ?? 0),
      todayUniqueVisitors: Number(raw.todayUniqueVisitors ?? 0),
      last7DaysUniqueVisitors: Number(raw.last7DaysUniqueVisitors ?? 0),
      last30DaysUniqueVisitors: Number(raw.last30DaysUniqueVisitors ?? 0),
      totalPageViews: Number(raw.totalPageViews ?? 0),
      topPages: Array.isArray(raw.topPages)
        ? raw.topPages.map((row) => ({
            path: String(row.path ?? "/"),
            views: Number(row.views ?? 0),
          }))
        : [],
      topReferrers: Array.isArray(raw.topReferrers)
        ? raw.topReferrers.map((row) => ({
            referrer: String(row.referrer ?? "direct"),
            visits: Number(row.visits ?? 0),
          }))
        : [],
      dailySeries: Array.isArray(raw.dailySeries)
        ? raw.dailySeries.map((row) => ({
            date: String(row.date ?? ""),
            uniqueVisitors: Number(row.uniqueVisitors ?? 0),
            views: Number(row.views ?? 0),
          }))
        : [],
    },
  };
}
