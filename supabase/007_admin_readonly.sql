-- Plane Admin: secure read-only admin access.
-- Run this file in Supabase SQL Editor AFTER the existing 001..006 scripts.
-- This migration does not alter game rounds, bets, player balances, or game RPCs.

create table if not exists public.pg_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.pg_admin_activity (
  id bigint generated always as identity primary key,
  admin_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (action in ('dashboard_opened','rounds_exported')),
  created_at timestamptz not null default now()
);

alter table public.pg_admins enable row level security;
alter table public.pg_admin_activity enable row level security;
revoke all on public.pg_admins, public.pg_admin_activity from anon, authenticated;

create or replace function public.pg_is_admin()
returns boolean
language sql stable security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1 from public.pg_admins a where a.user_id = auth.uid()
  );
$$;

create or replace function public.pg_admin_overview()
returns json
language plpgsql stable security definer
set search_path = public, auth, pg_catalog
as $$
begin
  if auth.uid() is null or not public.pg_is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;
  return json_build_object(
    'users_count', (select count(*) from auth.users),
    'rounds_count', (select count(*) from public.pg_rounds),
    'crashed_count', (select count(*) from public.pg_rounds where status = 'crashed'),
    'bets_count', (select count(*) from public.pg_bets)
  );
end;
$$;

create or replace function public.pg_admin_rounds(p_limit integer default 100)
returns table (
  id bigint, status text, started_at timestamptz, crashed_at timestamptz, crash_point numeric
)
language plpgsql stable security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null or not public.pg_is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;
  return query
    select r.id, r.status, r.started_at, r.crashed_at, r.crash_point
    from public.pg_rounds r
    order by r.id desc
    limit greatest(1, least(coalesce(p_limit,100),100));
end;
$$;

create or replace function public.pg_admin_log(p_action text)
returns void
language plpgsql security definer
set search_path = public, pg_catalog
as $$
begin
  if auth.uid() is null or not public.pg_is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;
  if p_action not in ('dashboard_opened','rounds_exported') then
    raise exception 'INVALID_ACTION';
  end if;
  insert into public.pg_admin_activity(admin_id, action)
  values (auth.uid(), p_action);
end;
$$;

create or replace function public.pg_admin_activity(p_limit integer default 100)
returns table (admin_label text, action text, created_at timestamptz)
language plpgsql stable security definer
set search_path = public, auth, pg_catalog
as $$
begin
  if auth.uid() is null or not public.pg_is_admin() then
    raise exception 'ADMIN_ONLY';
  end if;
  return query
    select coalesce(u.email, left(a.admin_id::text,8))::text, a.action, a.created_at
    from public.pg_admin_activity a
    left join auth.users u on u.id = a.admin_id
    order by a.id desc
    limit greatest(1, least(coalesce(p_limit,100),100));
end;
$$;

revoke all on function public.pg_is_admin() from public;
revoke all on function public.pg_admin_overview() from public;
revoke all on function public.pg_admin_rounds(integer) from public;
revoke all on function public.pg_admin_log(text) from public;
revoke all on function public.pg_admin_activity(integer) from public;

grant execute on function public.pg_is_admin() to authenticated;
grant execute on function public.pg_admin_overview() to authenticated;
grant execute on function public.pg_admin_rounds(integer) to authenticated;
grant execute on function public.pg_admin_log(text) to authenticated;
grant execute on function public.pg_admin_activity(integer) to authenticated;

-- After creating/signing up the intended admin account, add its auth user UUID manually:
-- insert into public.pg_admins(user_id)
-- select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
-- on conflict do nothing;
--
-- Verify:
-- select * from public.pg_admins;
