import type { Metadata } from "next";

import { AdminDeviceExclusionNote } from "@/components/admin/AdminDeviceExclusionNote";
import { AdminPageIntro } from "@/components/admin/AdminPageIntro";
import { AdminPanel } from "@/components/admin/AdminPanel";
import { FeedbackStoreSetup } from "@/components/admin/feedback/FeedbackStoreSetup";
import { Container } from "@/components/primitives";
import { getPortfolioAnalyticsSummary } from "@/lib/analytics/server";
import { requireAdmin } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Visitors",
  robots: {
    index: false,
    follow: false,
  },
};

const UTC_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Formats an ISO date or Postgres `generate_series` timestamp (`YYYY-MM-DD...`)
 * into a short UTC calendar label (e.g., `"Dec 22"`).
 */
function formatUtcDay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate.trim());
  if (!match) {
    return isoDate;
  }
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = UTC_MONTH_NAMES[monthIdx];
  if (!month || !Number.isInteger(day) || day < 1 || day > 31) {
    return isoDate;
  }
  return `${month} ${day}`;
}

export default async function AdminAnalyticsPage() {
  await requireAdmin("/admin/analytics");
  const result = await getPortfolioAnalyticsSummary();

  if (result.status === "not_configured") {
    return (
      <section className="py-12 sm:py-16">
        <Container>
          <AdminPageIntro
            title="Visitors"
            description="You are signed in. Connect Supabase to track and inspect private portfolio visitor counts."
          />
          <AdminDeviceExclusionNote />
          <FeedbackStoreSetup />
        </Container>
      </section>
    );
  }

  if (result.status === "migration_missing") {
    return (
      <section className="py-12 sm:py-16">
        <Container>
          <AdminPageIntro
            title="Visitors"
            description="You are signed in. Run the analytics SQL migration before recording or viewing visitor counts."
          />
          <AdminDeviceExclusionNote />
          <AdminPanel role="alert" className="mt-8">
            Run{" "}
            <code className="font-mono text-[13px] text-foreground">
              supabase/migrations/20261206_portfolio_analytics.sql
            </code>{" "}
            in your Supabase SQL Editor, then refresh this page.
          </AdminPanel>
        </Container>
      </section>
    );
  }

  const { summary } = result;
  const maxDailyVisitors = Math.max(
    1,
    ...summary.dailySeries.map((day) => day.uniqueVisitors),
  );

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <AdminPageIntro
          title="Visitors"
          description="Private production analytics on ravidubey.in. Counts deduplicate by salted visitor hash with bots, previews, and your excluded browsers filtered out."
        />

        <AdminDeviceExclusionNote />

        <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="col-span-2 rounded-2xl border border-border bg-surface p-4 sm:col-span-1 sm:p-5">
            <dt className="text-xs font-medium text-muted">
              Unique visitors (all-time)
            </dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-foreground">
              {summary.totalUniqueVisitors.toLocaleString()}
            </dd>
            <dd className="mt-1.5 text-xs text-muted tabular-nums">
              {summary.returningVisitors.toLocaleString()} returning (&gt;30m gap)
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">Today (UTC)</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-foreground">
              {summary.todayUniqueVisitors.toLocaleString()}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">Last 7 days</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-foreground">
              {summary.last7DaysUniqueVisitors.toLocaleString()}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">Last 30 days</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-foreground">
              {summary.last30DaysUniqueVisitors.toLocaleString()}
            </dd>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <dt className="text-xs font-medium text-muted">Total page views</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-foreground">
              {summary.totalPageViews.toLocaleString()}
            </dd>
          </div>
        </dl>

        <section className="mt-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
              Last 14 days
            </h2>
            <p className="text-xs text-muted">Daily unique visitors (UTC)</p>
          </div>

          <ul className="mt-4 space-y-2.5">
            {summary.dailySeries.map((day) => {
              const barPercent =
                day.uniqueVisitors === 0
                  ? 0
                  : Math.max(4, Math.round((day.uniqueVisitors / maxDailyVisitors) * 100));

              return (
                <li
                  key={day.date}
                  className="grid grid-cols-[4.5rem_1fr_auto] items-center gap-3 text-xs"
                >
                  <span className="font-mono text-muted tabular-nums">
                    {formatUtcDay(day.date)}
                  </span>
                  <div className="h-2.5 overflow-hidden rounded-full bg-background">
                    <div
                      className="h-full rounded-full bg-foreground/80"
                      style={{ width: `${barPercent}%` }}
                    />
                  </div>
                  <span className="font-mono text-right text-muted tabular-nums">
                    <span className="font-medium text-foreground">
                      {day.uniqueVisitors}
                    </span>{" "}
                    {day.uniqueVisitors === 1 ? "visitor" : "visitors"} · {day.views}{" "}
                    {day.views === 1 ? "view" : "views"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
              Top pages
            </h2>
            {summary.topPages.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No production visits recorded yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border/70">
                {summary.topPages.map((row) => (
                  <li
                    key={row.path}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <code className="truncate font-mono text-xs text-foreground">
                      {row.path}
                    </code>
                    <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                      {row.views.toLocaleString()}{" "}
                      {row.views === 1 ? "view" : "views"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">
              Top referrers
            </h2>
            {summary.topReferrers.length === 0 ? (
              <p className="mt-4 text-sm text-muted">
                No referrers recorded yet.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-border/70">
                {summary.topReferrers.map((row) => (
                  <li
                    key={row.referrer}
                    className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  >
                    <span className="truncate font-mono text-xs text-foreground">
                      {row.referrer}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted tabular-nums">
                      {row.visits.toLocaleString()}{" "}
                      {row.visits === 1 ? "visit" : "visits"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </Container>
    </section>
  );
}