create table if not exists public.assistant_rate_limits (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null,
  updated_at timestamptz not null default now()
);

create index if not exists assistant_rate_limits_reset_at_idx
  on public.assistant_rate_limits (reset_at);

alter table public.assistant_rate_limits enable row level security;

-- Server-only table accessed via Next.js service-role key; no public policies.

create or replace function public.consume_assistant_rate_limit(
  p_key text,
  p_max integer,
  p_window_ms integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_next_reset timestamptz := v_now + (p_window_ms * interval '1 millisecond');
  v_count integer;
  v_reset_at timestamptz;
begin
  insert into public.assistant_rate_limits as rl (key, count, reset_at, updated_at)
  values (p_key, 1, v_next_reset, v_now)
  on conflict (key) do update
  set
    count = case
      when rl.reset_at <= v_now then 1
      else rl.count + 1
    end,
    reset_at = case
      when rl.reset_at <= v_now then v_next_reset
      else rl.reset_at
    end,
    updated_at = v_now
  returning rl.count, rl.reset_at into v_count, v_reset_at;

  return query
  select
    (v_count <= p_max) as allowed,
    greatest(0, p_max - v_count) as remaining,
    v_reset_at as reset_at;
end;
$$;

revoke all on function public.consume_assistant_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_assistant_rate_limit(text, integer, integer) to service_role;
