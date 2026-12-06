create table if not exists public.portfolio_visitors (
  visitor_hash text primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  visit_count integer not null default 1,
  first_referrer text not null default 'direct'
);

create table if not exists public.portfolio_daily_visits (
  visited_date date not null,
  visitor_hash text not null,
  views integer not null default 1,
  primary key (visited_date, visitor_hash)
);

create index if not exists portfolio_daily_visits_date_idx
  on public.portfolio_daily_visits (visited_date desc);

create table if not exists public.portfolio_page_stats (
  path text primary key,
  views bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_referrer_stats (
  referrer text primary key,
  visits bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.portfolio_visitors enable row level security;
alter table public.portfolio_daily_visits enable row level security;
alter table public.portfolio_page_stats enable row level security;
alter table public.portfolio_referrer_stats enable row level security;

-- Server-only analytics tables accessed via Next.js service-role key; no public policies.

create or replace function public.record_portfolio_visit(
  p_visitor_hash text,
  p_path text,
  p_referrer text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_today date := (v_now at time zone 'UTC')::date;
  v_is_new_session boolean := false;
  v_prev_seen timestamptz;
begin
  select pv.last_seen_at into v_prev_seen
  from public.portfolio_visitors pv
  where pv.visitor_hash = p_visitor_hash;

  if v_prev_seen is null or v_prev_seen < (v_now - interval '30 minutes') then
    v_is_new_session := true;
  end if;

  insert into public.portfolio_visitors as pv (
    visitor_hash,
    first_seen_at,
    last_seen_at,
    visit_count,
    first_referrer
  )
  values (
    p_visitor_hash,
    v_now,
    v_now,
    1,
    p_referrer
  )
  on conflict (visitor_hash) do update
  set
    visit_count = case
      when pv.last_seen_at < (v_now - interval '30 minutes') then pv.visit_count + 1
      else pv.visit_count
    end,
    last_seen_at = v_now;

  insert into public.portfolio_daily_visits as dv (
    visited_date,
    visitor_hash,
    views
  )
  values (
    v_today,
    p_visitor_hash,
    1
  )
  on conflict (visited_date, visitor_hash) do update
  set views = dv.views + 1;

  insert into public.portfolio_page_stats as ps (
    path,
    views,
    updated_at
  )
  values (
    p_path,
    1,
    v_now
  )
  on conflict (path) do update
  set
    views = ps.views + 1,
    updated_at = v_now;

  if v_is_new_session then
    insert into public.portfolio_referrer_stats as rs (
      referrer,
      visits,
      updated_at
    )
    values (
      p_referrer,
      1,
      v_now
    )
    on conflict (referrer) do update
    set
      visits = rs.visits + 1,
      updated_at = v_now;
  end if;
end;
$$;

create or replace function public.get_portfolio_analytics_summary()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today date := (clock_timestamp() at time zone 'UTC')::date;
  v_result jsonb;
begin
  select jsonb_build_object(
    'totalUniqueVisitors', (select count(*)::int from public.portfolio_visitors),
    'returningVisitors', (select count(*)::int from public.portfolio_visitors where visit_count > 1),
    'todayUniqueVisitors', (
      select count(*)::int
      from public.portfolio_daily_visits
      where visited_date = v_today
    ),
    'last7DaysUniqueVisitors', (
      select count(distinct visitor_hash)::int
      from public.portfolio_daily_visits
      where visited_date >= (v_today - 6)
    ),
    'last30DaysUniqueVisitors', (
      select count(distinct visitor_hash)::int
      from public.portfolio_daily_visits
      where visited_date >= (v_today - 29)
    ),
    'totalPageViews', coalesce((select sum(views)::bigint from public.portfolio_page_stats), 0),
    'topPages', coalesce((
      select jsonb_agg(jsonb_build_object('path', t.path, 'views', t.views) order by t.views desc, t.path asc)
      from (
        select path, views
        from public.portfolio_page_stats
        order by views desc, path asc
        limit 10
      ) t
    ), '[]'::jsonb),
    'topReferrers', coalesce((
      select jsonb_agg(jsonb_build_object('referrer', r.referrer, 'visits', r.visits) order by r.visits desc, r.referrer asc)
      from (
        select referrer, visits
        from public.portfolio_referrer_stats
        order by visits desc, referrer asc
        limit 10
      ) r
    ), '[]'::jsonb),
    'dailySeries', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'date', d.day::text,
          'uniqueVisitors', coalesce(agg.uniques, 0),
          'views', coalesce(agg.views, 0)
        )
        order by d.day asc
      )
      from generate_series(v_today - 13, v_today, interval '1 day') as d(day)
      left join (
        select
          visited_date,
          count(*)::int as uniques,
          sum(views)::int as views
        from public.portfolio_daily_visits
        where visited_date >= (v_today - 13)
        group by visited_date
      ) agg on agg.visited_date = d.day::date
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

revoke all on function public.record_portfolio_visit(text, text, text) from public;
grant execute on function public.record_portfolio_visit(text, text, text) to service_role;

revoke all on function public.get_portfolio_analytics_summary() from public;
grant execute on function public.get_portfolio_analytics_summary() to service_role;
